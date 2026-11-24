// Homya — agenda da casa no celular (v131). Devolve um calendário .ics para assinar no Google Agenda ou no Calendário do iPhone
// (webcal://…/functions/v1/agenda?t=CÓDIGO). O código é secreto, um por pessoa e casa (tabela agenda_feeds, criado e trocado em
// Ajustes › Agenda no celular pela função do banco agenda_link). Entram os compromissos da casa e os "Só eu" de quem gerou o link,
// as tarefas abertas com horário (as da casa e as "Só eu" da pessoa) e a ida ao mercado marcada;
// quem saiu da casa perde o link. Sem login (o calendário do celular não manda): o código é a chave. verify_jwt = false.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const TZ = "America/Sao_Paulo";
const txt = (b: string, status: number) => new Response(b, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

// texto do .ics: barra, ponto e vírgula, vírgula e quebra de linha escapados (RFC 5545, 3.3.11)
const icsEsc = (s: unknown) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, (m) => "\\" + m);
// linhas de até 75 bytes, as seguintes começando com espaço (3.1); conta em bytes por causa dos acentos
function fold(line: string) {
  const enc = new TextEncoder(), out: string[] = [];
  let cur = "", n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}
const ymd = (d: string) => d.replace(/-/g, "");
const addDays = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
// dia e hora no fuso da casa → instante em UTC (duas voltas acertam a troca de horário de verão)
function zoned(day: string, hm: string, tz: string) {
  const [y, m, d] = day.split("-").map(Number), [H, M] = hm.slice(0, 5).split(":").map(Number), guess = Date.UTC(y, m - 1, d, H, M);
  let fmt: Intl.DateTimeFormat;
  try { fmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); }
  catch { fmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); }
  const off = (t: number) => { const p = fmt.formatToParts(new Date(t)), g = (k: string) => Number(p.find((x) => x.type === k)?.value);
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute")) - t; };
  let t = guess - off(guess); t = guess - off(t);
  return new Date(t);
}
// aviso: com horário, minutos antes; o dia todo, conta a partir das 9h (como o aviso do app)
const alarm = (alert: number, allDay: boolean, title: string) => {
  const trig = !allDay ? `-PT${alert}M` : alert === 0 ? "PT9H" : alert === 60 ? "PT8H" : `-PT${(alert - 540) / 60}H`;
  return ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:${trig}`, "END:VALARM"];
};

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "HEAD") return txt("método inválido", 405);
  const t = new URL(req.url).searchParams.get("t") ?? "";
  if (!/^[a-f0-9]{40,80}$/.test(t)) return txt("link inválido", 404);
  try {
    const { data: feed } = await sb.from("agenda_feeds").select("user_id, household_id").eq("token", t).maybeSingle();
    if (!feed) return txt("link inválido ou trocado: pegue o link novo em Ajustes › Agenda no celular", 404);
    const { data: mem } = await sb.from("members").select("user_id, display_name").eq("household_id", feed.household_id);
    if (!(mem ?? []).some((m) => m.user_id === feed.user_id)) return txt("você não mora mais nesta casa", 404);
    const { data: house } = await sb.from("households").select("name, tz").eq("id", feed.household_id).maybeSingle();
    const tz = house?.tz || TZ, today = new Date().toLocaleDateString("en-CA", { timeZone: tz });
    const { data: all, error } = await sb.from("events").select("*").eq("household_id", feed.household_id)
      .or(`private.eq.false,created_by.eq.${feed.user_id}`).order("on_day", { ascending: false }).limit(3000);
    if (error) throw error;
    const from = addDays(today, -400), evs = (all ?? []).filter((e) => e.yearly || e.on_day >= from).reverse(); // o que já passou há mais de um ano sai
    const names = new Map((mem ?? []).map((m) => [m.user_id, String(m.display_name ?? "").trim()]));
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Homya//Agenda da casa//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      `X-WR-CALNAME:${icsEsc(`Homya · ${house?.name || "Casa"}`)}`, `X-WR-TIMEZONE:${tz}`, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
    const stamp = utc(new Date());
    for (const e of evs ?? []) {
      const allDay = !e.at_time, last = e.end_day && e.end_day > e.on_day ? e.end_day : e.on_day;
      const who = (e.people ?? []).map((id: string) => names.get(id)).filter(Boolean);
      L.push("BEGIN:VEVENT", `UID:${e.id}@homya.app`, `DTSTAMP:${stamp}`, `LAST-MODIFIED:${utc(new Date(e.updated_at || e.created_at))}`, `SUMMARY:${icsEsc(e.title)}`);
      if (allDay) {
        L.push(`DTSTART;VALUE=DATE:${ymd(e.on_day)}`, `DTEND;VALUE=DATE:${ymd(addDays(last, 1))}`);
      } else {
        const start = zoned(e.on_day, e.at_time, tz);
        const end = e.end_time ? zoned(last, e.end_time, tz) : last > e.on_day ? zoned(addDays(last, 1), "00:00", tz) : new Date(start.getTime() + 3600e3);
        L.push(`DTSTART:${utc(start)}`, `DTEND:${utc(end > start ? end : new Date(start.getTime() + 3600e3))}`);
      }
      if (e.yearly) L.push(e.on_day.slice(5) === "02-29" ? "RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1" : "RRULE:FREQ=YEARLY");
      if (e.place) L.push(`LOCATION:${icsEsc(e.place)}`);
      if (who.length) L.push(`DESCRIPTION:${icsEsc(`Quem vai: ${who.join(", ")}`)}`);
      if (e.private) L.push("CLASS:PRIVATE");
      if (e.alert != null) L.push(...alarm(Number(e.alert), allDay, e.title));
      L.push("END:VEVENT");
    }
    // tarefas abertas com horário: a que se repete só existe como a próxima vez, e some do calendário quando é feita
    const { data: tks } = await sb.from("tasks").select("id, title, due_date, due_time, opts, private, assigned_to")
      .eq("household_id", feed.household_id).eq("status", "open").not("due_time", "is", null).gte("due_date", addDays(today, -7))
      .or(`private.eq.false,created_by.eq.${feed.user_id}`).limit(1000);
    for (const t of tks ?? []) {
      const o = t.opts ?? {}, start = zoned(t.due_date, t.due_time, tz), end = o.e ? zoned(t.due_date, o.e, tz) : new Date(start.getTime() + 1800e3);
      const who = t.assigned_to ? names.get(t.assigned_to) : "";
      L.push("BEGIN:VEVENT", `UID:t-${t.id}@homya.app`, `DTSTAMP:${stamp}`, `SUMMARY:${icsEsc(t.title)}`,
        `DTSTART:${utc(start)}`, `DTEND:${utc(end > start ? end : new Date(start.getTime() + 1800e3))}`, `DESCRIPTION:${icsEsc(who ? `Tarefa · ${who}` : "Tarefa da casa")}`);
      if (t.private) L.push("CLASS:PRIVATE");
      if (o.a != null) L.push(...alarm(Number(o.a), false, t.title));
      L.push("END:VEVENT");
    }
    // a próxima ida ao mercado (Compras › Dia do mercado)
    const { data: mk } = await sb.from("households").select("market_day, market_time, market_store").eq("id", feed.household_id).maybeSingle();
    if (mk?.market_day && mk.market_day >= addDays(today, -1)) {
      const title = mk.market_store ? `Mercado · ${mk.market_store}` : "Mercado";
      L.push("BEGIN:VEVENT", `UID:mercado-${feed.household_id}@homya.app`, `DTSTAMP:${stamp}`, `SUMMARY:${icsEsc(title)}`);
      if (mk.market_time) { const start = zoned(mk.market_day, mk.market_time, tz); L.push(`DTSTART:${utc(start)}`, `DTEND:${utc(new Date(start.getTime() + 3600e3))}`); }
      else L.push(`DTSTART;VALUE=DATE:${ymd(mk.market_day)}`, `DTEND;VALUE=DATE:${ymd(addDays(mk.market_day, 1))}`);
      L.push("END:VEVENT");
    }
    L.push("END:VCALENDAR");
    const body = L.map(fold).join("\r\n") + "\r\n";
    return new Response(req.method === "HEAD" ? null : body, { status: 200, headers: { "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="homya.ics"', "Cache-Control": "private, max-age=900" } });
  } catch (e) {
    console.error(e);
    return txt("não deu para montar a agenda agora; o calendário tenta de novo sozinho", 500);
  }
});
