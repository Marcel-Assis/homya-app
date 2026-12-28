// Homya — envio de notificações (Web Push no site e, desde a v156, o serviço da Expo no app instalado)
// Chamada pelos gatilhos do banco (item novo, compra finalizada, comunicado da casa, sugestão para o admin, tarefa concluída, tarefa atribuída, conta paga, aviso da equipe), pelo agendamento das 8h, pelos lembretes a cada 5 min
// (horários e resumos), às 18h (prazo de hoje, contas vencendo, meta perto), 19h (planejar a semana, primeiro dia) e 20h (sequência em risco), e pelo próprio app (teste). Segredos ficam no Vault e são lidos via push_config().
// Regras: cada pessoa escolhe os tipos que recebe, no máximo CAP_DAY avisos por dia (os diretos não contam) e silêncio das 22h às 7h para o que pode esperar.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as X from "./textos.ts";
import * as Mya from "./mya.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://homya.app";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });

type Cfg = { vapid_public: string; vapid_private: string; hook_secret: string };
let cfg: Cfg | null = null;
async function config(): Promise<Cfg> {
  if (cfg) return cfg;
  const { data, error } = await sb.rpc("push_config");
  if (error || !data?.vapid_private) throw new Error("configuração ausente: " + (error?.message ?? "vault"));
  cfg = data as Cfg;
  webpush.setVapidDetails(SITE, cfg.vapid_public, cfg.vapid_private);
  return cfg;
}

// datas no fuso de São Paulo (UTC-3, sem horário de verão)
const dayIn = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const addDays = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const weekStart = (s: string) => addDays(s, -((new Date(s + "T12:00:00Z").getUTCDay() + 6) % 7)); // segunda-feira
const utcStartOf = (s: string) => s + "T03:00:00Z";
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
// silêncio das 22h às 7h, no fuso da casa (households.tz, v98; vazio = São Paulo)
const TZ = "America/Sao_Paulo";
const quiet = (tz?: string | null) => { const h = Number(hmIn(new Date(), tz).slice(0, 2)); return h >= 22 || h < 7; };
const hmIn = (d = new Date(), tz?: string | null) => { try { return d.toLocaleTimeString("en-GB", { timeZone: tz || TZ, hour: "2-digit", minute: "2-digit", hour12: false }); } catch { return d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }); } }; // "19:30"

/** o aviso do navegador veio de um celular ou tablet (pelo navegador gravado em save_push_subscription) */
const celular = (ua?: string | null) => /iPhone|iPad|iPod|Android|Mobile/i.test(String(ua ?? ""));
// cat/acao (retenção 21/12/2026, print B, DEC-M-206): os botões do próprio aviso, só no app do celular (categorias em
// src/dados/regras/acaoDoAviso.ts); acao leva a casa e o que o botão marca (t: tarefa; b, mes, v: conta, mês e valor)
type Msg = { title: string; body: string; tag?: string; url?: string; renotify?: boolean; cat?: string; acao?: Record<string, string | number> };
async function sendTo(userIds: string[], msg: Msg, ttl = 60 * 60 * 12) {
  if (!userIds.length) return 0;
  const { data: subs } = await sb.from("push_subscriptions").select("*").in("user_id", userIds);
  const app = (subs ?? []).filter((s) => s.kind === "expo");
  // quem tem o app instalado no celular recebe só por ele (Gus 12/12/2026): no iPhone, o aviso do homya.app aberto pela tela de início
  // sempre leva a linha "from Homya" (a Apple não deixa tirar), e com os dois a pessoa recebia o mesmo aviso em dobro.
  // O navegador do computador continua recebendo.
  const comApp = new Set(app.map((s) => s.user_id as string));
  const web = (subs ?? []).filter((s) => s.kind !== "expo" && !(comApp.has(s.user_id) && celular(s.ua)));
  let sent = 0;
  await Promise.all(web.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: ttl });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint); // aparelho desativou
      else console.error("falha no envio", e?.statusCode, e?.body ?? e?.message);
    }
  }));
  if (app.length) sent += await sendApp(app.map((s) => s.endpoint as string), msg, ttl);
  return sent;
}
// o app instalado (Homya em Expo, v156): pelo serviço de avisos da Expo, que entrega pela Apple e pelo Google.
// O url vai junto em data (o app abre a aba e a casa dele); EXPO_ACCESS_TOKEN só se o "push seguro" for ligado no projeto da Expo.
const EXPO_PUSH = "https://exp.host/--/api/v2/push/send";
async function sendApp(tokens: string[], msg: Msg, ttl = 60 * 60 * 12) {
  const tk = Deno.env.get("EXPO_ACCESS_TOKEN");
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json", ...(tk ? { Authorization: `Bearer ${tk}` } : {}) };
  let sent = 0;
  for (let i = 0; i < tokens.length; i += 100) { // a Expo aceita até 100 por pedido
    const lote = tokens.slice(i, i + 100);
    try {
      const r = await fetch(EXPO_PUSH, { method: "POST", headers, body: JSON.stringify(lote.map((to) => ({
        to, title: msg.title, body: msg.body, data: { url: msg.url ?? "./", tag: msg.tag ?? null, ...(msg.acao ? { acao: msg.acao } : {}) }, sound: "default", ttl, channelId: "default",
        ...(msg.cat ? { categoryId: msg.cat } : {}),
      }))) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !Array.isArray(j?.data)) { console.error("falha no envio ao app", r.status, JSON.stringify(j?.errors ?? j)); continue; }
      await Promise.all(j.data.map(async (t: any, k: number) => {
        if (t?.status === "ok") sent++;
        else if (t?.details?.error === "DeviceNotRegistered") await sb.from("push_subscriptions").delete().eq("endpoint", lote[k]); // app apagado ou aviso desligado
        else console.error("falha no envio ao app", t?.details?.error ?? t?.message);
      }));
    } catch (e: any) { console.error("falha no envio ao app", e?.message ?? e); }
  }
  return sent;
}
// títulos fixos por tipo: nome da casa e apelidos são livres, então não servem de título
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const T = { today: "Tarefas de hoje", market: "Dia de mercado", week: "Resumo da semana", shop: "Lista de compras", done: "Tarefa concluída", goal: "Meta da casa", nudge: "Lembrete", assign: "Tarefa para você", vote: "Votação da casa", remind: "Lembrete de tarefa", test: "Notificações ligadas" };
const nameOf = (n?: string | null) => (n ?? "").replace(/\s+/g, " ").trim().slice(0, 20) || "Alguém da casa";
async function multiHouse(userIds: string[]) {
  const { data } = await sb.from("members").select("user_id").in("user_id", userIds);
  const n: Record<string, number> = {}; (data ?? []).forEach((r) => { n[r.user_id] = (n[r.user_id] ?? 0) + 1; });
  return new Set(Object.keys(n).filter((k) => n[k] > 1));
}
// quem desligou os avisos desta casa (members.notify, v98) e os assuntos desligados só nela (members.push_off, v99):
// uma consulta por casa a cada chamada
let MUTED = new Map<string, Set<string>>(), HOUSE_OFF = new Map<string, Map<string, string[]>>();
async function loadHouseOff(hid: string) {
  if (MUTED.has(hid)) return;
  const { data } = await sb.from("members").select("user_id, notify, push_off").eq("household_id", hid).or("notify.eq.false,push_off.neq.{}");
  MUTED.set(hid, new Set((data ?? []).filter((r) => r.notify === false).map((r) => r.user_id)));
  HOUSE_OFF.set(hid, new Map((data ?? []).map((r) => [r.user_id, r.push_off ?? []])));
}
async function mutedIn(hid?: string) {
  if (!hid) return new Set<string>();
  await loadHouseOff(hid); return MUTED.get(hid)!;
}
async function offIn(hid: string | undefined, uid: string) { if (!hid) return []; await loadHouseOff(hid); return HOUSE_OFF.get(hid)!.get(uid) ?? []; }
// tocar no aviso abre a casa dele (o app troca a casa do aparelho pelo ?casa=)
const withCasa = (url: string | undefined, hid?: string) => { if (!hid) return url; const u = url || "./"; return u + (u.includes("?") ? "&" : "?") + "casa=" + hid; };
// manda a mesma mensagem, acrescentando " · Nome da casa" para quem participa de mais de uma casa
async function sendHouse(userIds: string[], house: { name: string; id?: string }, msg: Msg) {
  const off = await mutedIn(house.id); userIds = userIds.filter((u) => !off.has(u));
  if (!userIds.length) return 0;
  const multi = await multiHouse(userIds), plain = userIds.filter((u) => !multi.has(u)), tagged = userIds.filter((u) => multi.has(u));
  let sent = await sendTo(plain, msg);
  if (tagged.length) sent += await sendTo(tagged, { ...msg, body: `${msg.body} · ${nameOf(house.name)}`, url: withCasa(msg.url, house.id) });
  return sent;
}

// ---------- quem pode receber o quê ----------
// tipos que a pessoa escolhe em Ajustes: tarefas, compras, contas, metas (push_off) e lembretes (nudges)
type Cat = "tarefas" | "compras" | "contas" | "metas" | "lembretes" | "resumo" | "mya" | "semana"; // "resumo": o resumo da manhã, que a pessoa liga (v141)
const CAP_DAY = 4; // avisos por pessoa por dia, sem contar os diretos (tarefa para você, horário marcado, mural)
const NUDGE_MAX = 3; // lembretes (os de "lembretes") por dia, nunca o mesmo duas vezes
const NUDGE = new Set(["nudge", "deadline", "streak", "goalclose", "rank", "plan", "first"]);
// v225 (DEC-M-125 a 128): o resumo da manhã e o fechar o dia vêm ligados (null = ligado), cada um na hora escolhida, e
// "o que a casa faz" (feed): 'meu' (padrão, só o que tem a ver com a pessoa), 'tudo' ou 'nada'
type Feed = "meu" | "tudo" | "nada";
type Pref = { nudges: boolean; off: string[]; cap: number; qf: number; qt: number; hide: string[]; morning: boolean; mAt: number | null; evening: boolean; eAt: number; feed: Feed };
let PREF = new Map<string, Pref>(); // zerado a cada chamada
async function prefOf(uid: string) {
  if (!PREF.has(uid)) {
    let { data, error } = await sb.from("user_state").select("nudges, push_off, push_cap, quiet_from, quiet_to, hide, morning, morning_at, evening, evening_at, house_feed").eq("user_id", uid).maybeSingle();
    if (error) ({ data } = await sb.from("user_state").select("nudges, push_off, push_cap, quiet_from, quiet_to, hide, morning").eq("user_id", uid).maybeSingle()); // antes da v225
    const v225 = !error;
    PREF.set(uid, { nudges: data?.nudges !== false, off: data?.push_off ?? [], cap: data?.push_cap ?? CAP_DAY, qf: data?.quiet_from ?? 22, qt: data?.quiet_to ?? 7,
      hide: data?.hide ?? [], morning: v225 ? data?.morning !== false : data?.morning === true, mAt: data?.morning_at ?? null,
      evening: v225 && data?.evening !== false, eAt: data?.evening_at ?? 21 * 60,
      feed: v225 && (data?.house_feed === "tudo" || data?.house_feed === "nada") ? data.house_feed : v225 ? "meu" : "tudo" });
  }
  return PREF.get(uid)!;
}
// o resumo da manhã e o fechar o dia saem na hora que a pessoa escolheu, mesmo dentro do silêncio dela (foi ela que marcou)
const CHOSEN = new Set(["morning", "evening"]);
// "O que você usa" (user_state.hide, v107): quem desligou "Pontos e ranking" não recebe meta, ranking, liga nem sequência; quem desligou
// Dinheiro não recebe conta; quem desligou Hábitos não recebe os lembretes dos hábitos (água, dieta, ciclo)
const GAME_KINDS = new Set(["week", "goal", "goalclose", "rank", "streak"]);
// placar fora de vista (DEC-M-034) e os restos dele saem (Gus 13/12/2026, pente fino de consistência, escolha B): desafio, meta, ranking e
// sequência não saem para ninguém, porque o app não mostra mais nada disso
const hidOff = (p: { hide: string[] }, cat: Cat, kind: string) =>
  GAME_KINDS.has(kind.replace(/[@#].*$/, "")) || (p.hide.includes("bills") && cat === "contas");
const gameOff = async (uid: string) => (await prefOf(uid)).hide.includes("game");
const goalsOff = async (uid: string) => (await prefOf(uid)).hide.includes("goals");
// silêncio próprio (v62): só aumenta o da casa (22h às 7h)
const quietFor = (p: { qf: number; qt: number }, tz?: string | null) => { const h = Number(hmIn(new Date(), tz).slice(0, 2)); return h >= p.qf || h < p.qt; };
// o limite do dia vale por casa (v98): o tipo guardado leva "#" e o começo do código da casa; o "Bom dia" da segunda casa também chega
const houseTag = (hid?: string) => hid ? "#" + hid.slice(0, 8) : "";
async function allowed(uid: string, cat: Cat, kind: string, day: string, house?: { id?: string; tz?: string | null }) {
  const p = await prefOf(uid), tag = houseTag(house?.id);
  if (cat === "lembretes" ? !p.nudges : p.off.includes(cat)) return false;
  if (hidOff(p, cat, kind)) return false; // parte desligada em "O que você usa"
  if ((await offIn(house?.id, uid)).includes(cat)) return false; // desligado só nesta casa (v99)
  if (!CHOSEN.has(kind) && quietFor(p, house?.tz)) return false;
  const { data } = await sb.from("push_log").select("kind").eq("user_id", uid).eq("day", day);
  const kinds = (data ?? []).map((r) => String(r.kind)).filter((k) => !k.startsWith("w:"))
    .filter((k) => !k.includes("#") || !tag || k.endsWith(tag)).map((k) => k.replace(/#.*$/, "")); // só os desta casa (e os antigos, sem casa) // lembretes de água não contam no limite do dia (a pessoa escolheu o ritmo)
  if (kinds.length >= p.cap || kinds.includes(kind)) return false;
  if (NUDGE.has(kind) && kinds.filter((k) => NUDGE.has(k)).length >= NUDGE_MAX) return false;
  return true;
}
async function logKind(uid: string, kind: string, day: string) { await sb.from("push_log").upsert({ user_id: uid, kind, day }, { onConflict: "user_id,kind,day" }); }
// envia para cada pessoa que aceita esse tipo e ainda não passou do limite; repeat = o tipo pode sair mais de uma vez no dia
async function sendGated(userIds: string[], house: { name: string; id?: string; tz?: string | null }, msg: Msg, cat: Cat, kind: string, repeat = false) {
  const day = dayIn(); let sent = 0;
  for (const u of userIds) {
    const k = repeat ? `${kind}@${Date.now().toString(36)}` : kind;
    if (!(await allowed(u, cat, k, day, house))) continue;
    const n = await sendHouse([u], house, msg);
    if (n) { await logKind(u, k + houseTag(house.id), day); sent += n; }
  }
  return sent;
}
// no silêncio, guarda para as 7h; fora dele, envia. Conta paga tem um tipo por conta e mês, para não repetir.
const repeats = (kind: string) => !kind.startsWith("billpaid");
async function sendOrHold(hid: string, userIds: string[], house: { name: string; tz?: string | null }, msg: Msg, cat: Cat | null, kind: string) {
  if (!userIds.length) return 0;
  if (quiet(house.tz)) { await sb.from("push_queue").insert({ household_id: hid, user_ids: userIds, msg, cat, kind }); return 0; }
  return cat ? await sendGated(userIds, house, msg, cat, kind, repeats(kind)) : await sendHouse(userIds, house, msg);
}
async function flushQueue() {
  const { data: rows } = await sb.from("push_queue").select("*").order("id").limit(200);
  let sent = 0;
  for (const r of rows ?? []) {
    const h = await houseOf(r.household_id);
    const fresh = Date.now() - Date.parse(r.created_at) < 24 * 3600 * 1000;
    if (h && quiet(h.tz) && fresh) continue; // ainda é noite nesta casa: espera
    // quem escolheu dormir até mais tarde (silêncio até 8h ou 9h) continua esperando, em vez de perder o aviso no sendGated
    const later: string[] = [];
    if (h && r.cat && fresh) for (const u of r.user_ids as string[]) if (quietFor(await prefOf(u), h.tz)) later.push(u);
    if (later.length && later.length === r.user_ids.length) continue;
    const { data: del } = await sb.from("push_queue").delete().eq("id", r.id).select("id");
    if (!del?.length) continue; // outra execução já enviou
    if (!fresh) continue;
    if (!h) continue;
    if (later.length) await sb.from("push_queue").insert({ household_id: r.household_id, user_ids: later, msg: r.msg, cat: r.cat, kind: r.kind, created_at: r.created_at });
    const now = (r.user_ids as string[]).filter((u) => !later.includes(u));
    sent += r.cat ? await sendGated(now, h, r.msg, r.cat, r.kind, repeats(r.kind)) : await sendHouse(now, h, r.msg);
  }
  return sent;
}

async function membersOf(hid: string) {
  const { data } = await sb.from("members").select("user_id, display_name, role").eq("household_id", hid);
  return data ?? [];
}
async function houseOf(hid: string) {
  const { data } = await sb.from("households").select("*").eq("id", hid).maybeSingle();
  if (data) TZS.set(hid, data.tz ?? null);
  return data;
}
// o fuso da casa (households.tz, v98; vazio = São Paulo), guardado por chamada: os lembretes dos hábitos olham a hora da casa
let TZS = new Map<string, string | null>();
async function tzOf(hid: string) {
  if (!TZS.has(hid)) { const { data } = await sb.from("households").select("tz").eq("id", hid).maybeSingle(); TZS.set(hid, data?.tz ?? null); }
  return TZS.get(hid) ?? null;
}
const dayTz = (tz?: string | null, d = new Date()) => { try { return d.toLocaleDateString("en-CA", { timeZone: tz || TZ }); } catch { return dayIn(d); } };
// meta da semana: a guardada pelo app (house_weeks, meta automática ou fixa); senão a fixa da casa
async function goalFor(h: any, ws: string) {
  const { data } = await sb.from("house_weeks").select("goal").eq("household_id", h.id).eq("ws", ws).maybeSingle();
  return data?.goal ?? h.week_goal ?? 150;
}
// tarefa pessoal ("só eu"): só quem criou vê e é avisado; os pontos dela não contam para a casa
// o Homya é só da casa (DEC-M-228): a tarefa Só eu e o remédio (opts.rem) saíram das telas, então também não viram aviso nem resumo
// (24/12/2026: antes, quem tinha uma tarefa Só eu guardada recebia o aviso de algo que o app já não mostrava)
const foraDoHomya = (t: any) => !!t?.private || !!t?.opts?.rem;
const seesTask = (t: any, uid: string, ids: string[]) => foraDoHomya(t) ? false : t.private ? t.created_by === uid : !t.assigned_to || t.assigned_to === uid || !ids.includes(t.assigned_to);
/* C7: pontos válidos, as mesmas regras de valid_points no banco (v72) e de validPts no app (js/house.js), para o aviso de
   "meta batida" dar o mesmo número que a tela. Por pessoa e dia: a mesma tarefa conta até 2 vezes, das conclusões rápidas
   (menos de 10 min entre criar e concluir; a Ida ao mercado não é rápida) só as 3 primeiras, e no máximo 60 pts.
   Devolve uma linha por pessoa e dia ({ user_id, points }), já somada. skip: conclusão que fica de fora (a que acabou de chegar). */
function validRows(rows: any[], skip?: string) {
  const seen: Record<string, number> = {}, quick: Record<string, number> = {}, day: Record<string, number> = {};
  for (const c of [...rows].filter((x) => x.id !== skip).sort((a, b) => String(a.completed_at).localeCompare(String(b.completed_at)))) {
    const d = c.user_id + "|" + dayIn(new Date(c.completed_at)), k = d + "|" + String(c.title ?? "").toLowerCase();
    if ((seen[k] = (seen[k] ?? 0) + 1) > 2) continue;
    const t0 = c.tasks?.created_at, slow = (!c.task_id && c.title === "Ida ao mercado") || (!!t0 && +new Date(c.completed_at) - +new Date(t0) >= 6e5);
    if (!slow && (quick[d] = (quick[d] ?? 0) + 1) > 3) continue;
    day[d] = (day[d] ?? 0) + (c.points ?? 0);
  }
  return Object.entries(day).map(([d, p]) => ({ user_id: d.split("|")[0], points: Math.min(60, p) }));
}
async function completionsBetween(hid: string, from: string, to: string) {
  const { data } = await sb.from("completions").select("id, user_id, points, title, task_id, completed_at, tasks(created_at)").eq("household_id", hid).eq("private", false).gte("completed_at", utcStartOf(from)).lt("completed_at", utcStartOf(to));
  return data ?? [];
}
const pointsBetween = async (hid: string, from: string, to: string) => validRows(await completionsBetween(hid, from, to));

// 8h: tarefas do dia (ou um lembrete, nunca os dois) e dia do mercado sem horário. O resumo da semana saiu da segunda: agora é
// domingo 19h e abre o Resumo (resumoDaSemana, DEC-M-247); o de pontos da segunda já não saía desde o placar fora de vista (DEC-M-034).
async function daily() {
  const today = dayIn();
  const { data: houses } = await sb.from("households").select("*");
  let sent = 0; const done = new Set<string>();
  for (const h of houses ?? []) {
    const mem = await membersOf(h.id); if (!mem.length) continue;
    const ids = mem.map((m) => m.user_id);
    const { count: nSubs } = await sb.from("push_subscriptions").select("endpoint", { count: "exact", head: true }).in("user_id", ids);
    if (!nSubs) continue;
    const { data: open0 } = await sb.from("tasks").select("title, due_date, assigned_to, private, created_by, opts").eq("household_id", h.id).eq("status", "open").lte("due_date", today).order("due_date");
    const open = (open0 ?? []).filter((t) => !t.opts?.b && !foraDoHomya(t)); // a mãe de tarefas dentro (v121) não tem dia próprio: não atrasa
    const ageDays = Math.floor((Date.parse(today) - Date.parse(dayIn(new Date(h.created_at)))) / 864e5);
    const { data: states } = await sb.from("user_state").select("user_id, last_seen").in("user_id", ids);
    const seen: Record<string, string | null> = {}; (states ?? []).forEach((r) => { seen[r.user_id] = r.last_seen; });
    for (const m of mem) {
      if (done.has(m.user_id)) continue; // quem está em mais de uma casa recebe um aviso das 8h só
      // só as tarefas da pessoa e as sem dono (ou de quem saiu da casa)
      const mine = (open ?? []).filter((t) => seesTask(t, m.user_id, ids));
      const late = mine.filter((t) => t.due_date < today), tod = mine.filter((t) => t.due_date === today);
      // lembrete: casa só com uma pessoa, não abriu o app, ou não concluiu nada (já cita as tarefas, então substitui o aviso do dia)
      let nudge: X.Texto | null = null, url = "./";
      if (mem.length === 1 && !h.lives_alone && [1, 3, 7].includes(ageDays)) { // quem mora sozinho não recebe convite
        nudge = { title: "Chame quem mora com você", body: "Sua casa ainda está só com você. Toque para mandar o convite." }; url = "./?acao=convidar";
      } else {
        const last = seen[m.user_id] ? dayIn(new Date(seen[m.user_id]!)) : null, away = last ? Math.floor((Date.parse(today) - Date.parse(last)) / 864e5) : ageDays;
        const openN = mine.length;
        if ([3, 7, 14].includes(away)) nudge = X.sumiu(away, openN);
        else if (openN && ageDays >= 3) {
          const { data: lastC } = await sb.from("completions").select("completed_at").eq("household_id", h.id).eq("user_id", m.user_id).order("completed_at", { ascending: false }).limit(1);
          const lastDay = lastC?.[0] ? dayIn(new Date(lastC[0].completed_at)) : null, idle = lastDay ? Math.floor((Date.parse(today) - Date.parse(lastDay)) / 864e5) : ageDays;
          if ([3, 7].includes(idle)) nudge = { title: "Uma rapidinha hoje?", body: `Faz alguns dias sem concluir tarefas. Uma rapidinha já ${(await gameOff(m.user_id)) ? "deixa a casa mais leve" : "conta para a meta da casa"}.` };
        }
      }
      let n = 0;
      if (nudge) n = await sendGated([m.user_id], h, { ...nudge, tag: `nudge-${h.id}`, url }, "lembretes", "nudge");
      if (!n && late.length + tod.length && !(await prefOf(m.user_id)).morning) { // quem ligou o resumo da manhã recebe as tarefas nele
        const parts: string[] = [];
        if (tod.length) parts.push(plural(tod.length, "tarefa para hoje", "tarefas para hoje"));
        if (late.length) parts.push(plural(late.length, "atrasada", "atrasadas"));
        n = await sendGated([m.user_id], h, { ...X.tarefasDoDia(m.display_name, [...late, ...tod].map((t) => t.title), late.length), tag: `daily-${h.id}`, url: "./" }, "tarefas", "today");
      }
      if (n) { done.add(m.user_id); sent += n; }
    }
    if (h.market_day === today && !h.market_time) { // com horário marcado, o aviso sai na hora (remind)
      const { count } = await sb.from("shopping_items").select("id", { count: "exact", head: true }).eq("household_id", h.id).eq("checked", false);
      sent += await sendGated(ids, h, { ...X.diaDeMercado(count ?? 0), tag: `market-${h.id}`, url: "./?aba=compras" }, "compras", "market");
    }
  }
  return { sent };
}

// item novo na lista: não avisa na hora (evita uma notificação por produto); o resumo sai em shopDigest()
async function onShop(_r: any) { return { sent: 0, deferred: "resumo" }; }

// a cada 5 min: junta os itens adicionados desde o último resumo e avisa uma vez só,
// depois de 3 min sem novos itens (a pessoa normalmente adiciona vários em sequência)
const QUIET_MS = 3 * 60 * 1000;
async function shopDigest() {
  let sent = 0;
  if (quiet()) return 0; // sai às 7h, com tudo o que entrou à noite
  const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
  const { data: fresh } = await sb.from("shopping_items").select("household_id").eq("checked", false).gte("created_at", since);
  for (const hid of [...new Set((fresh ?? []).map((x: any) => x.household_id as string))]) {
    const h = await houseOf(hid); if (!h) continue;
    const from = h.shop_digest_at ?? new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data: items } = await sb.from("shopping_items").select("title, added_by, created_at").eq("household_id", hid).eq("checked", false).gt("created_at", from).order("created_at");
    if (!items?.length) continue;
    const last = items[items.length - 1].created_at;
    if (Date.now() - Date.parse(last) < QUIET_MS) continue; // ainda adicionando
    // reserva o resumo (se outra execução já pegou, sai)
    let q = sb.from("households").update({ shop_digest_at: last }).eq("id", hid);
    q = h.shop_digest_at ? q.eq("shop_digest_at", h.shop_digest_at) : q.is("shop_digest_at", null);
    const { data: upd } = await q.select("id");
    if (!upd?.length) continue;
    const mem = await membersOf(hid), ids = new Set(mem.map((m) => m.user_id));
    const real = items.filter((i: any) => ids.has(i.added_by)); if (!real.length) continue;
    for (const m of mem) {
      if ((await prefOf(m.user_id)).feed !== "tudo") continue; // item novo na lista não é "seu" (v225): só quem escolheu ver tudo
      const theirs = real.filter((i: any) => i.added_by !== m.user_id); if (!theirs.length) continue;
      const by = [...new Set(theirs.map((i: any) => i.added_by))].map((u) => nameOf(mem.find((x) => x.user_id === u)?.display_name));
      const who = by.length === 1 ? by[0] : by.length === 2 ? `${by[0]} e ${by[1]}` : "A casa";
      sent += await sendGated([m.user_id], h, { ...X.itensNaLista(who, theirs.map((i: any) => i.title)), tag: `shop-${hid}`, url: "./?aba=compras" }, "compras", "shop", true);
    }
  }
  return sent;
}

// compra finalizada: avisa os outros moradores (passar item para o carrinho não avisa)
async function onPurchase(r: any) {
  const h = await houseOf(r?.household_id); if (!h) return { sent: 0 };
  const mem = await membersOf(h.id);
  if (!mem.some((m) => m.user_id === r.created_by)) return { sent: 0, ignored: "autor não é da casa" };
  const who = nameOf(mem.find((m) => m.user_id === r.created_by)?.display_name);
  const n = Number(r.item_count ?? 0), tot = Number(r.total ?? 0);
  // o que a casa faz (v225): quem pôs o item na lista lê "Léo comprou o leite"; com 'meu', quem não pôs nada não recebe
  const { data: its } = await sb.from("purchase_items").select("title, added_by").eq("purchase_id", r.id).limit(300);
  const base = { tag: `purchase-${h.id}`, url: "./?aba=compras" };
  let sent = 0;
  const geral: string[] = [];
  for (const m of mem) {
    if (m.user_id === r.created_by) continue;
    const f = (await prefOf(m.user_id)).feed; if (f === "nada") continue;
    const seus = (its ?? []).filter((i: any) => i.added_by === m.user_id).map((i: any) => String(i.title).trim().toLowerCase());
    if (seus.length) sent += await sendOrHold(h.id, [m.user_id], h, { ...X.comprouOSeu(who, seus), ...base }, "compras", "purchase");
    else if (f === "tudo") geral.push(m.user_id);
  }
  return { sent: sent + (await sendOrHold(h.id, geral, h, { ...X.compraFeita(who, n, String(r.store ?? ""), tot), ...base }, "compras", "purchase")) };
}

// comunicado da casa (mural): avisa os outros moradores, só dentro da casa
async function onPost(r: any) {
  const h = await houseOf(r?.household_id); if (!h) return { sent: 0 };
  const mem = await membersOf(h.id);
  if (!mem.some((m) => m.user_id === r.user_id)) return { sent: 0, ignored: "autor não é da casa" };
  const who = nameOf(mem.find((m) => m.user_id === r.user_id)?.display_name);
  return { sent: await sendOrHold(h.id, mem.filter((m) => m.user_id !== r.user_id).map((m) => m.user_id), h, { ...X.recado(who, String(r.body ?? "")), tag: `post-${r.id}`, url: "./?aba=placar&mural=1", renotify: true }, null, "post") };
}

// tarefa concluída: na hora só se bateu a meta da casa; o resto sai junto em doneDigest()
async function onDone(r: any) {
  if (r?.private) return { sent: 0, ignored: "tarefa pessoal" };
  const h = await houseOf(r.household_id); if (!h) return { sent: 0 };
  const mem = await membersOf(h.id);
  if (!mem.some((m) => m.user_id === r.user_id)) return { sent: 0, ignored: "autor não é da casa" };
  const ws = weekStart(dayIn()), rows = await completionsBetween(h.id, ws, addDays(ws, 7)), sum = (l: any[]) => l.reduce((s, c) => s + c.points, 0);
  const total = sum(validRows(rows)), before = sum(validRows(rows, r.id)), goal = await goalFor(h, ws);
  if (total >= goal && before < goal) { // esta conclusão fez a casa passar da meta (pontos válidos, como na tela)
    const prize = h.week_prize && (h.prize_mode ?? "goal") === "goal" ? ` Prêmio liberado: ${h.week_prize}!` : "";
    return { sent: await sendGated(mem.map((m) => m.user_id), h, { title: "A casa bateu a meta!", body: `${total} de ${goal} pontos nesta semana.${prize}`, tag: `goal-${h.id}`, renotify: true, url: "./?aba=placar" }, "metas", "goal") };
  }
  return { sent: 0, deferred: "resumo" };
}

// a cada 5 min: junta as conclusões desde o último resumo e avisa uma vez, 15 min depois da última
// (quem desligou "Avisar a casa quando eu concluir" fica de fora)
const DONE_QUIET_MS = 15 * 60 * 1000;
async function doneDigest() {
  if (quiet()) return 0;
  let sent = 0;
  const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
  const { data: fresh } = await sb.from("completions").select("household_id").eq("private", false).gte("completed_at", since);
  for (const hid of [...new Set((fresh ?? []).map((x: any) => x.household_id as string))]) {
    const h = await houseOf(hid); if (!h) continue;
    const from = h.done_digest_at ?? new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data: rows } = await sb.from("completions").select("title, user_id, points, completed_at, task_id").eq("household_id", hid).eq("private", false).gt("completed_at", from).lte("completed_at", new Date().toISOString()).order("completed_at");
    if (!rows?.length) continue;
    const last = rows[rows.length - 1].completed_at;
    if (Date.now() - Date.parse(last) < DONE_QUIET_MS) continue; // ainda concluindo
    let q = sb.from("households").update({ done_digest_at: last }).eq("id", hid);
    q = h.done_digest_at ? q.eq("done_digest_at", h.done_digest_at) : q.is("done_digest_at", null);
    const { data: upd } = await q.select("id");
    if (!upd?.length) continue;
    const mem = await membersOf(hid), ids = new Set(mem.map((m) => m.user_id));
    const authors = [...new Set(rows.map((c: any) => c.user_id as string))].filter((u) => ids.has(u));
    const { data: st } = await sb.from("user_state").select("user_id, notify_done").in("user_id", authors.length ? authors : ["00000000-0000-0000-0000-000000000000"]);
    const mute = new Set((st ?? []).filter((x: any) => x.notify_done === false).map((x: any) => x.user_id));
    const real = rows.filter((c: any) => ids.has(c.user_id) && !mute.has(c.user_id)); if (!real.length) continue;
    // o que a casa faz (v225): com 'meu', só a tarefa da pessoa (era a vez dela) ou que ela criou
    const tids = [...new Set(real.map((c: any) => c.task_id).filter(Boolean))];
    const { data: tks } = tids.length ? await sb.from("tasks").select("id, assigned_to, created_by").in("id", tids) : { data: [] as any[] };
    const tk = new Map((tks ?? []).map((t: any) => [t.id, t]));
    for (const m of mem) {
      const f = (await prefOf(m.user_id)).feed; if (f === "nada") continue;
      const dela = (c: any) => { const t = tk.get(c.task_id); return !!t && (t.assigned_to === m.user_id || t.created_by === m.user_id); };
      const theirs = real.filter((c: any) => c.user_id !== m.user_id && (f === "tudo" || dela(c))); if (!theirs.length) continue;
      const suaVez = theirs.length === 1 && tk.get(theirs[0].task_id)?.assigned_to === m.user_id;
      const by = [...new Set(theirs.map((c: any) => c.user_id))].map((u) => nameOf(mem.find((x) => x.user_id === u)?.display_name));
      const who = by.length === 1 ? by[0] : by.length === 2 ? `${by[0]} e ${by[1]}` : "A casa";
      const pts = theirs.reduce((s: number, c: any) => s + c.points, 0), pt = (await gameOff(m.user_id)) ? "" : ` (+${pts} pts)`;
      sent += await sendGated([m.user_id], h, { ...X.feitoPor(who, theirs.map((c: any) => c.title), pt, suaVez), tag: `done-${hid}`, url: "./" }, "tarefas", "done", true);
    }
  }
  return sent;
}

const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
function whenTxt(due: string) {
  const today = dayIn();
  if (due === today) return "para hoje";
  if (due === addDays(today, 1)) return "para amanhã";
  if (due < today) return "atrasada";
  const d = new Date(due + "T12:00:00Z");
  return `para ${WD[d.getUTCDay()]}, ${due.slice(8, 10)}/${due.slice(5, 7)}`;
}
// alguém atribuiu uma tarefa a outra pessoa da casa: avisa só quem recebeu
async function onAssign(r: any, actor: string | null) {
  const h = await houseOf(r.household_id); if (!h) return { sent: 0 };
  const mem = await membersOf(h.id);
  if (!actor || !mem.some((m) => m.user_id === actor)) return { sent: 0, ignored: "autor não é da casa" };
  if (!mem.some((m) => m.user_id === r.assigned_to) || r.assigned_to === actor) return { sent: 0, ignored: "destinatário inválido" };
  const who = nameOf(mem.find((m) => m.user_id === actor)?.display_name);
  return { sent: await sendHouse([r.assigned_to], h, { ...X.tarefaParaVoce(who, r.title, whenTxt(r.due_date)), tag: `assign-${r.id}`, url: "./?aba=tarefas" }) };
}

// votação nova (v57): avisa os outros responsáveis, que precisam responder
async function onVote(r: any) {
  if (!r || r.status !== "open") return { sent: 0 };
  const h = await houseOf(r.household_id); if (!h) return { sent: 0 };
  const { data } = await sb.from("members").select("user_id, display_name, role").eq("household_id", h.id);
  const mem = data ?? [], by = mem.find((m) => m.user_id === r.created_by);
  if (!by) return { sent: 0, ignored: "autor não é da casa" };
  let to = mem.filter((m) => m.role !== "dependent" && m.user_id !== r.created_by).map((m) => m.user_id);
  if (r.kind === "goal") { const keep: string[] = []; for (const u of to) if (!(await gameOff(u))) keep.push(u); to = keep; } // meta e prêmio: só quem usa os pontos
  if (!to.length) return { sent: 0 };
  const who = nameOf(by.display_name);
  let msg: X.Texto;
  if (r.kind === "task") {
    const { data: t } = await sb.from("tasks").select("title").eq("id", r.task_id).maybeSingle();
    if (!t) return { sent: 0 };
    msg = X.votacao(who, t.title, "");
  } else {
    const c = r.change ?? {}, parts: string[] = [];
    if (c.goal_mode === "auto") parts.push("meta automática"); else if (c.week_goal) parts.push(`meta de ${c.week_goal} pts`);
    if ("week_prize" in c) parts.push(c.week_prize ? `prêmio “${c.week_prize}”` : "sem prêmio");
    msg = X.votacao(who, null, parts.join(" e ") || "outra meta");
  }
  return { sent: await sendHouse(to, h, { ...msg, tag: `vote-${r.id}`, url: r.kind === "task" ? "./?aba=tarefas" : "./" }) };
}

// a cada 5 min: tarefas com horário e o horário do mercado (janela de 15 min para tolerar atrasos do agendador)
// Opt-in privado por plano; o banco faz claim atômico e limita por conta.
async function personalPlanRemind() {
  try {
    const {data,error}=await sb.rpc("personal_plan_claim_reminders");
    if(error){console.error("lembretes de planos indisponíveis",error.code);return 0;}
    let sent=0;
    for(const r of data??[]){
      // Nunca enviar nome, instruções, medidas, IDs de plano ou contexto de casa.
      sent+=await sendTo([r.owner_id],{title:r.reminder_kind==="checkin"?"Seu check-in":"Lembrete pessoal",body:r.reminder_kind==="checkin"?"Hora de conferir seu check-in.":"Você tem um lembrete pessoal.",url:"./?aba=hoje",tag:"homya-plano-pessoal"},600);
    }
    return sent;
  }catch{console.error("falha nos lembretes de planos");return 0;}
}
// ---------- o resumo da semana da casa, domingo 19h pela hora da casa (Gus 27/12/2026, DEC-M-247) ----------
// O essencial da página Resumo (tarefas da casa feitas e quem fez, contas pagas, idas ao mercado, de segunda a hoje); o toque abre o
// Resumo na parte da casa (aba=resumo, destinoDoAviso). Semana vazia não avisa. Chave própria: "Resumo da semana" (push_off "semana",
// v243). Vai a todos da casa: no Grátis o Resumo abre na prévia do Plus com os números da casa.
// a meia-noite de um dia no fuso da casa, em UTC (utcStartOf fixa a de São Paulo; Codex #545)
const utcStartTz = (day: string, tz?: string | null) => {
  try {
    const meio = new Date(day + "T12:00:00Z"), z = tz || TZ;
    const off = Date.parse(meio.toLocaleString("en-US", { timeZone: z })) - Date.parse(meio.toLocaleString("en-US", { timeZone: "UTC" }));
    return new Date(Date.parse(day + "T00:00:00Z") - off).toISOString();
  } catch { return utcStartOf(day); }
};
const domingo19 = (hm: string, dow: number) => dow === 0 && hm >= "19:00" && hm < "19:15"; // a janela de 15 min do agendamento de 5 em 5
async function resumoSemanal() {
  const { data: houses } = await sb.from("households").select("*");
  let sent = 0;
  for (const h of houses ?? []) {
    const hoje = dayTz(h.tz), dow = new Date(hoje + "T12:00:00Z").getUTCDay();
    if (!domingo19(hmIn(new Date(), h.tz), dow)) continue;
    const mem = await membersOf(h.id); if (!mem.length) continue;
    const ids = mem.map((m) => m.user_id);
    const { count: nSubs } = await sb.from("push_subscriptions").select("endpoint", { count: "exact", head: true }).in("user_id", ids);
    if (!nSubs) continue;
    const de = addDays(hoje, -6);
    const [{ data: feitas }, { data: abertas }, { data: pagas }, { count: idas }] = await Promise.all([
      sb.from("completions").select("user_id").eq("household_id", h.id).eq("private", false).gte("completed_at", utcStartTz(de, h.tz)).lt("completed_at", utcStartTz(addDays(hoje, 1), h.tz)),
      sb.from("tasks").select("title, opts").eq("household_id", h.id).eq("status", "open").eq("private", false).gte("due_date", de).lt("due_date", hoje),
      sb.from("bill_payments").select("bill_id, bills!inner(private)").eq("household_id", h.id).eq("paid", true).gte("paid_on", de).lte("paid_on", hoje).eq("bills.private", false),
      sb.from("purchases").select("id", { count: "exact", head: true }).eq("household_id", h.id).eq("private", false).gte("purchased_on", de).lte("purchased_on", hoje),
    ]);
    const daCasa = (feitas ?? []).filter((c: any) => ids.includes(c.user_id));
    const t = X.resumoDaSemana({
      tarefas: daCasa.length,
      por: mem.map((m) => ({ nome: nameOf(m.display_name), n: daCasa.filter((c: any) => c.user_id === m.user_id).length })),
      atrasadas: (abertas ?? []).filter((x: any) => !x.opts?.b && !foraDoHomya(x)).length,
      contas: (pagas ?? []).length,
      idas: idas ?? 0,
      sozinho: !!h.lives_alone || mem.length < 2,
    });
    if (!t) continue;
    sent += await sendGated(ids, h, { ...t, tag: `semana-${h.id}`, url: `./?aba=resumo&de=${de}`, renotify: true }, "semana", "semana");
  }
  return sent;
}
// o resumo da semana saiu para esta pessoa hoje (no Grátis, a ideia da Mya do domingo 19h não vai junto)
async function resumoSaiu(uid: string) {
  const { data } = await sb.from("push_log").select("kind").eq("user_id", uid).eq("day", dayIn()).like("kind", "semana%").limit(1);
  return !!data?.length;
}
// ---------- as ideias da Mya no celular (Gus 12/12/2026, DEC-M-108; as regras e os textos em mya.ts) ----------
// Plus: a ideia do horário (9h, sábado 10h, 18h, domingo 18h, 19h, domingo 19h), no máximo 1 por dia (o tipo "mya" no limite do dia)
// e a mesma ideia não volta por 7 dias (as do mês, no mês: o tipo "w:mya-<chave>", que não conta no limite).
// Grátis: domingo 19h, uma vez por semana, o que a Mya teria feito. Desliga em Notificações › Ideias da Mya (push_off "mya", v221).
// Plus como private.plus_de: o plano da pessoa, ou o Plus Casa de alguém de QUALQUER casa dela (Codex #461)
async function plusDaCasa(ids: string[]) {
  const { data: minhas } = await sb.from("members").select("user_id, household_id").in("user_id", ids);
  const casas = [...new Set((minhas ?? []).map((m: any) => m.household_id as string))];
  const { data: todos } = casas.length ? await sb.from("members").select("user_id, household_id").in("household_id", casas) : { data: [] };
  const gente = [...new Set([...ids, ...(todos ?? []).map((m: any) => m.user_id as string)])];
  const { data } = await sb.from("user_plans").select("user_id, tier, until, lifetime, casa").in("user_id", gente);
  const ativos = (data ?? []).filter((p: any) => ["plus", "max"].includes(p.tier) && (p.lifetime || !p.until || Date.parse(p.until) > Date.now()));
  const casasDe = (u: string) => new Set((minhas ?? []).filter((m: any) => m.user_id === u).map((m: any) => m.household_id as string));
  const cobre = (dono: string, u: string) => { const cs = casasDe(u); return (todos ?? []).some((m: any) => m.user_id === dono && cs.has(m.household_id)); };
  return new Set(ids.filter((u) => ativos.some((p: any) => p.user_id === u || (p.casa && cobre(p.user_id, u)))));
}
async function jaSaiu(uid: string, chave: string, desde: string) {
  const { data } = await sb.from("push_log").select("day").eq("user_id", uid).eq("kind", `w:mya-${chave}`).gte("day", desde).limit(1);
  return !!data?.length;
}
const urlDaMya = (i: Mya.IdeiaMya) => `./?aba=mya&pedido=${encodeURIComponent(i.pedido)}${i.de ? "&de=eu" : ""}`;
async function comprasDaCasa(hid: string, hoje: string) {
  const { data: ps } = await sb.from("purchases").select("id, purchased_on").eq("household_id", hid).eq("private", false).gte("purchased_on", addDays(hoje, -120)).limit(300);
  const dia = new Map((ps ?? []).map((p: any) => [p.id as string, String(p.purchased_on)]));
  const { data: its } = dia.size ? await sb.from("purchase_items").select("purchase_id, title, quantity, price").in("purchase_id", [...dia.keys()]).limit(5000) : { data: [] };
  return (its ?? []).map((i: any) => ({ purchase_id: i.purchase_id as string, title: String(i.title ?? ""), quantity: i.quantity as string | null, price: i.price == null ? null : Number(i.price), dia: dia.get(i.purchase_id) ?? "" }));
}
async function myaIdeias() {
  const { data: houses } = await sb.from("households").select("*");
  let sent = 0;
  for (const h of houses ?? []) {
    const hm = hmIn(new Date(), h.tz), hoje = dayTz(h.tz), dow = new Date(hoje + "T12:00:00Z").getUTCDay();
    const horario = Mya.horarioDaMya(hm, dow); if (!horario) continue;
    const mem = await membersOf(h.id); if (!mem.length) continue;
    const ids = mem.map((m) => m.user_id);
    const { count: nSubs } = await sb.from("push_subscriptions").select("endpoint", { count: "exact", head: true }).in("user_id", ids);
    if (!nSubs) continue;
    const plus = await plusDaCasa(ids);
    const gratis = horario === "19-dom" ? ids.filter((u) => !plus.has(u)) : [];
    const alvo = ids.filter((u) => plus.has(u) || gratis.includes(u));
    if (!alvo.length) continue;
    // só quem abriu o app nas últimas 3 semanas (quem sumiu já tem o lembrete de volta)
    const { data: st } = await sb.from("user_state").select("user_id, last_seen").in("user_id", alvo);
    const ativos = alvo.filter((u) => { const ls = (st ?? []).find((x: any) => x.user_id === u)?.last_seen; return ls && Date.now() - Date.parse(ls) < 21 * 864e5; });
    if (!ativos.length) continue;
    const { data: fin } = await sb.from("user_state").select("user_id, mya_fin").in("user_id", ativos); // antes da v221 sem a coluna: sem as de Finanças
    const [{ data: tarefas }, { data: feitas }, { data: lista }] = await Promise.all([
      sb.from("tasks").select("id, title, due_date, private, created_by, assigned_to, recurrence_days, opts").eq("household_id", h.id).eq("status", "open").lte("due_date", addDays(hoje, 1)),
      sb.from("completions").select("user_id, completed_at, private").eq("household_id", h.id).gte("completed_at", utcStartOf(addDays(hoje, -7))),
      sb.from("shopping_items").select("title").eq("household_id", h.id).eq("checked", false),
    ]);
    const compras = horario === "10-sab" || gratis.length ? { itens: (await comprasDaCasa(h.id, hoje)).filter((i) => i.dia >= addDays(hoje, -90)), naLista: (lista ?? []).map((i: any) => String(i.title)) } : undefined;
    for (const u of ativos) {
      const d: Mya.DadosMya = {
        hoje, eu: u, membros: mem, sozinho: !!h.lives_alone || mem.length < 2, tarefas: (tarefas ?? []).filter((t) => !foraDoHomya(t)) as Mya.TarefaMya[], feitas: (feitas ?? []) as Mya.FeitaMya[], compras,
        financas: ((f) => (f && f.casa === h.id ? f : null))(((fin ?? []).find((x: any) => x.user_id === u)?.mya_fin ?? null) as Mya.FinancasMya | null), // só o número desta casa
      };
      if (horario === "18" || horario === "18-dom") {
        const { data: hs } = await sb.from("goals").select("id, title, created_at").eq("household_id", h.id).eq("created_by", u).eq("kind", "habit").eq("status", "active");
        const { data: es } = hs?.length ? await sb.from("goal_entries").select("goal_id, on_day").in("goal_id", hs.map((x: any) => x.id)).gte("on_day", addDays(hoje, -30)) : { data: [] };
        d.habitos = (hs ?? []).map((x: any) => ({ id: x.id, title: x.title, created_at: String(x.created_at), ultimo: (es ?? []).filter((e: any) => e.goal_id === x.id).map((e: any) => String(e.on_day)).sort().at(-1) ?? null }));
      }
      if (!plus.has(u)) {
        const t = Mya.avisoDoGratis(d);
        if (t && !(await jaSaiu(u, `gratis-${hoje}`, addDays(hoje, -6))) && !(await resumoSaiu(u))) {
          const n = await sendGated([u], h, { ...t, tag: `mya-${h.id}`, url: "./?aba=plus" }, "mya", "mya");
          if (n) { await logKind(u, `w:mya-gratis-${hoje}`, dayIn()); sent += n; }
        }
        continue;
      }
      for (const i of Mya.ideiasDoHorario(horario, d)) {
        if (await jaSaiu(u, i.chave, addDays(hoje, i.mensal ? -40 : -7))) continue;
        const n = await sendGated([u], h, { title: i.title, body: i.body, tag: `mya-${h.id}`, url: urlDaMya(i) }, "mya", "mya");
        if (n) { await logKind(u, `w:mya-${i.chave}`, dayIn()); sent += n; }
        break; // uma por horário: se o limite do dia barrou, as outras também não saem
      }
    }
  }
  return sent;
}
// depois de uma compra (30 a 40 min, quando os preços já foram anotados): o item que mais subiu, para o Plus da casa
async function myaPrecos() {
  const ate = new Date(Date.now() - 30 * 60000).toISOString(), de = new Date(Date.now() - 40 * 60000).toISOString();
  const { data: ps } = await sb.from("purchases").select("id, household_id, purchased_on").eq("private", false).gt("priced_count", 0).gte("created_at", de).lt("created_at", ate).limit(100);
  let sent = 0;
  for (const p of ps ?? []) {
    const h = await houseOf(p.household_id); if (!h) continue;
    const mem = await membersOf(h.id), plus = await plusDaCasa(mem.map((m) => m.user_id)); if (!plus.size) continue;
    const todos = await comprasDaCasa(h.id, String(p.purchased_on));
    const agora = todos.filter((i) => i.purchase_id === p.id), antes = todos.filter((i) => i.purchase_id !== p.id && i.dia <= String(p.purchased_on));
    const i = Mya.precoQueSubiu(agora, antes, p.id); if (!i) continue;
    const hoje = dayTz(h.tz);
    for (const u of plus) {
      if (await jaSaiu(u, i.chave, addDays(hoje, -7))) continue;
      const n = await sendGated([u], h, { title: i.title, body: i.body, tag: `mya-${h.id}`, url: urlDaMya(i) }, "mya", "mya");
      if (n) { await logKind(u, `w:mya-${i.chave}`, dayIn()); sent += n; }
    }
  }
  return sent;
}

async function remind() {
  const today = dayIn(), now = hmIn(), [h, m] = now.split(":").map(Number), start = Math.max(0, h * 60 + m - 15);
  const from = `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`;
  const inWin = (t: string | null) => !!t && t.slice(0, 5) <= now && t.slice(0, 5) >= from;
  let sent = 0;
  // v116: "Avisar" (opts.a) e "Segundo aviso" (opts.a2) em minutos antes do horário (até 7 dias); sem opts.a, avisa na hora
  const nowMin = h * 60 + m, mins = (s: string) => { const [a, b] = String(s).slice(0, 5).split(":").map(Number); return a * 60 + b; };
  const until = (t: any) => Math.round((Date.parse(t.due_date + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 864e5) * 1440 + mins(t.due_time) - nowMin;
  const fires = (t: any, a: unknown) => { const x = Number(a ?? 0), u = until(t); return Number.isFinite(x) && u <= x && u >= x - 15; };
  const { data: tasks } = await sb.from("tasks").select("id, household_id, title, due_date, due_time, assigned_to, private, created_by, opts, reminded_at, reminded2_at").eq("status", "open")
    .gte("due_date", today).lte("due_date", addDays(today, 7)).not("due_time", "is", null).or("reminded_at.is.null,reminded2_at.is.null");
  const due = (tasks ?? []).filter((t) => !foraDoHomya(t)).flatMap((t) => [...(!t.reminded_at && fires(t, t.opts?.a) ? [{ ...t, _k: "reminded_at" }] : []),
    ...(!t.reminded2_at && t.opts?.a2 != null && fires(t, t.opts.a2) ? [{ ...t, _k: "reminded2_at" }] : [])]);
  // o porquê do hábito ligado à tarefa (goals.cfg.why) vai junto, só para quem criou o objetivo: uma consulta, e só quando há aviso
  const whys = new Map<string, string>();
  if (due.length) {
    const { data: hg } = await sb.from("goals").select("household_id, created_by, task_title, cfg").eq("kind", "habit").eq("status", "active").in("task_title", [...new Set(due.map((t) => t.title))]);
    for (const g of hg ?? []) if (g.cfg?.why) whys.set(`${g.household_id}|${g.created_by}|${String(g.task_title).toLowerCase()}`, String(g.cfg.why));
  }
  for (const t of due) {
    const { data: upd } = await sb.from("tasks").update({ [t._k]: new Date().toISOString() }).eq("id", t.id).is(t._k, null).select("id");
    if (!upd?.length) continue; // outra execução já avisou
    const house = await houseOf(t.household_id); if (!house) continue;
    const mem = await membersOf(t.household_id);
    const to = t.private ? (mem.some((x) => x.user_id === t.created_by) ? [t.created_by] : []) : t.assigned_to && mem.some((x) => x.user_id === t.assigned_to) ? [t.assigned_to] : mem.map((x) => x.user_id);
    if (!to.length) continue;
    const why = to.length === 1 ? whys.get(`${t.household_id}|${to[0]}|${String(t.title).toLowerCase()}`) : null;
    sent += await sendHouse(to, house, { ...X.horarioDaTarefa(t.title, t.due_date === today ? "" : t.due_date === addDays(today, 1) ? "amanhã" : `${t.due_date.slice(8, 10)}/${t.due_date.slice(5, 7)}`, String(t.due_time), until(t), why), tag: `remind-${t.id}-${t._k}`, url: "./" });
  }
  const { data: houses } = await sb.from("households").select("*").eq("market_day", today).not("market_time", "is", null);
  for (const hh of (houses ?? []).filter((x) => inWin(x.market_time) && x.market_reminded_on !== today)) {
    await sb.from("households").update({ market_reminded_on: today }).eq("id", hh.id);
    const mem = await membersOf(hh.id);
    const { count } = await sb.from("shopping_items").select("id", { count: "exact", head: true }).eq("household_id", hh.id).eq("checked", false);
    sent += await sendGated(mem.map((x) => x.user_id), hh, { ...X.diaDeMercado(count ?? 0, true), tag: `market-${hh.id}`, url: "./?aba=compras" }, "compras", "market");
  }
  sent += await noteRemind();
  sent += await eventRemind();
  if (now >= "09:00" && now < "21:00") sent += await noteDueRemind(); // documento vencendo: de dia, uma vez por limite
  sent += await morningDigest();
  sent += await eveningClose();
  // água, dieta, ciclo e planos pessoais saíram: o Homya é só da casa (Gus, 22/12/2026, DEC-M-228); as funções ficam para o Nivo
  sent += await resumoSemanal(); // antes das ideias da Mya: no Grátis, a do domingo 19h só vai sem o resumo
  sent += await myaIdeias();
  sent += await myaPrecos();
  sent += await flushQueue();
  sent += await shopDigest();
  const { data: anuncios } = await sb.from("announcements").select("*").eq("audience", "all").is("sent", null).not("send_at", "is", null).lte("send_at", new Date().toISOString());
  for (const a of anuncios ?? []) sent += (await onAnnounce(a)).sent;
  sent += await doneDigest();
  return { sent };
}

// ---------- resumo da manhã (v141; v225, DEC-M-125): ligado por padrão (Seu perfil › Avisos desliga), um por dia, na hora escolhida
// (morning_at) ou meia hora depois do fim do silêncio (7h30 no padrão), no fuso da casa, pelo sendGated (limite, casa desligada).
// "2 tarefas, a luz vence amanhã, faltam leite e café no mercado, Dentista às 15h"; sem nada para o dia, não manda. Abre o Hoje. ----------
async function morningDigest() {
  const { data: st, error } = await sb.from("user_state").select("user_id").or("morning.is.null,morning.eq.true").limit(5000);
  if (error) return 0;
  let sent = 0;
  for (const { user_id: u } of st ?? []) {
    const p = await prefOf(u);
    if (!p.morning) continue;
    const { data: ms } = await sb.from("members").select("household_id").eq("user_id", u);
    for (const { household_id: hid } of ms ?? []) {
      const tz = await tzOf(hid), nm = toMin(hmIn(new Date(), tz)), at = p.mAt ?? p.qt * 60 + 30;
      if (nm < at || nm >= at + 15) continue; // janela de 15 min (o agendamento roda a cada 5)
      const h = await houseOf(hid); if (!h) continue;
      const today = dayTz(tz), mem = await membersOf(hid), ids = mem.map((m) => m.user_id);
      const { data: open0 } = await sb.from("tasks").select("id, title, due_date, assigned_to, private, created_by, opts").eq("household_id", hid).eq("status", "open").lte("due_date", today).order("due_date");
      const tasks = (open0 ?? []).filter((t) => !t.opts?.b && seesTask(t, u, ids)), late = tasks.filter((t) => t.due_date < today).length;
      const parts: string[] = [];
      // a primeira tarefa vai pelo nome, para o botão "Feito" do aviso saber qual é (retenção, print B); as de antes primeiro
      const t1 = tasks[0] as any;
      if (tasks.length) parts.push(`${X.limpo(String(t1.title)).slice(0, 40)}${tasks.length > 1 ? ` e mais ${plural(tasks.length - 1, "tarefa", "tarefas")}` : ""}${late ? ` (${late} de antes)` : ""}`);
      let c1: { b: any; d: string } | null = null;
      if (!p.hide.includes("bills")) {
        const bills = (await billsDue(h, today)).filter((x) => billSees(x.b, u, mem)), bt = bills.filter((x) => x.d === today), bm = bills.filter((x) => x.d !== today);
        // a conta do botão "Paguei": a única do dia (ou de amanhã), com valor
        const so = bt.length === 1 ? bt[0] : !bt.length && bm.length === 1 ? bm[0] : null;
        if (so && so.b.amount != null) c1 = so;
        if (bt.length === 1) parts.push(`${String(bt[0].b.title).trim()} vence hoje`);
        else if (bt.length) parts.push(`${plural(bt.length, "conta vence", "contas vencem")} hoje`);
        else if (bm.length === 1) parts.push(`${String(bm[0].b.title).trim()} vence amanhã`);
        else if (bm.length) parts.push(`${plural(bm.length, "conta vence", "contas vencem")} amanhã`);
      }
      // o que falta no mercado (os 3 primeiros nomes) e se é dia de ir
      const { data: falta } = await sb.from("shopping_items").select("title").eq("household_id", hid).eq("checked", false).order("created_at").limit(40);
      const nomes = (falta ?? []).map((i: any) => String(i.title).trim().toLowerCase()).filter(Boolean);
      if (h.market_day === today) parts.push(`hoje é dia de mercado${h.market_time ? `, às ${X.hora(h.market_time)}` : ""}${nomes.length ? ` (${plural(nomes.length, "item", "itens")})` : ""}`);
      else if (nomes.length) parts.push(`${nomes.length === 1 ? "falta" : "faltam"} ${X.lista(nomes, 3)} no mercado`);
      else if (h.market_day === addDays(today, 1)) parts.push("amanhã é dia de mercado");
      // o compromisso de hoje (o primeiro), de quem pode ver
      const { data: evs } = await sb.from("events").select("title, at_time, private, created_by, on_day, yearly").eq("household_id", hid).or(`on_day.eq.${today},yearly.eq.true`).limit(200);
      const ev = (evs ?? []).filter((e: any) => (e.yearly ? String(e.on_day).slice(5) === today.slice(5) : true) && (!e.private || e.created_by === u))
        .sort((x: any, y: any) => String(x.at_time ?? "99").localeCompare(String(y.at_time ?? "99")))[0];
      if (ev) parts.push(`${String(ev.title).trim().slice(0, 40)}${ev.at_time ? ` às ${X.hora(ev.at_time)}` : ""}`);
      if (!parts.length) continue;
      const { data: eu } = await sb.from("members").select("display_name").eq("user_id", u).eq("household_id", hid).maybeSingle();
      const acao = { ...(t1 ? { casa: hid, t: String(t1.id) } : {}), ...(c1 ? { casa: hid, b: String(c1.b.id), mes: today.slice(0, 8) + "01", v: Number(c1.b.amount) } : {}) };
      const cat = t1 && c1 ? "homya_tarefa_conta" : t1 ? "homya_tarefa" : c1 ? "homya_conta" : undefined;
      sent += await sendGated([u], h, { ...X.resumoDaManha(eu?.display_name, parts), tag: `morning-${hid}`, url: "./?aba=hoje", ...(cat ? { cat, acao } : {}) }, "resumo", "morning");
    }
  }
  return sent;
}

// ---------- fechar o dia (v225, DEC-M-128): ligado por padrão, às 21h ou na hora escolhida (evening_at), só para quem ainda não
// fechou e só quando sobrou algo de hoje que é seu (tarefa aberta de hoje, conta que vence hoje). Um por pessoa (a primeira casa). ----------
async function eveningClose() {
  const { data: st, error } = await sb.from("user_state").select("user_id").or("evening.is.null,evening.eq.true").limit(5000);
  if (error) return 0;
  let sent = 0;
  for (const { user_id: u } of st ?? []) {
    const p = await prefOf(u);
    if (!p.evening) continue;
    const { data: ms } = await sb.from("members").select("household_id").eq("user_id", u).order("created_at").limit(1);
    const hid = ms?.[0]?.household_id; if (!hid) continue;
    const tz = await tzOf(hid), nm = toMin(hmIn(new Date(), tz));
    if (nm < p.eAt || nm >= p.eAt + 15) continue;
    const today = dayTz(tz);
    const { data: fechou } = await sb.from("day_closes").select("day").eq("user_id", u).eq("day", today).maybeSingle();
    if (fechou) continue;
    const h = await houseOf(hid); if (!h) continue;
    const mem = await membersOf(hid), ids = mem.map((m) => m.user_id);
    const { data: open0 } = await sb.from("tasks").select("id, title, due_date, assigned_to, private, created_by, opts").eq("household_id", hid).eq("status", "open").eq("due_date", today);
    const minhas = (open0 ?? []).filter((t) => !t.opts?.b && seesTask(t, u, ids));
    const titulos = minhas.map((t: any) => String(t.title));
    if (!p.hide.includes("bills")) for (const x of (await billsDue(h, today)).filter((x) => x.d === today && billSees(x.b, u, mem))) titulos.push(String(x.b.title));
    if (!titulos.length) continue;
    // só uma coisa sobrou e é tarefa: os botões "Feita" e "Amanhã" no próprio aviso (retenção, print B)
    const so = titulos.length === 1 && minhas.length === 1 ? { cat: "homya_tarefa", acao: { casa: hid, t: String((minhas[0] as any).id) } } : {};
    sent += await sendGated([u], h, { ...X.fecharODia(titulos), tag: `evening-${u.slice(0, 8)}`, url: "./?aba=hoje&fechar=1", ...so }, "resumo", "evening");
  }
  return sent;
}

// ---------- lembrete das anotações (v108): só para quem escreveu, no dia e hora marcados (até 1 h de atraso; depois não avisa) ----------
async function noteRemind() {
  const now = new Date(), from = new Date(now.getTime() - 3600e3);
  const { data: notes } = await sb.from("notes").select("id, household_id, body, created_by").is("reminded_at", null).eq("archived", false)
    .lte("remind_at", now.toISOString()).gte("remind_at", from.toISOString()).limit(200);
  let sent = 0;
  for (const n of notes ?? []) {
    const { data: upd } = await sb.from("notes").update({ reminded_at: now.toISOString() }).eq("id", n.id).is("reminded_at", null).select("id");
    if (!upd?.length) continue; // outra execução já avisou
    const house = await houseOf(n.household_id); if (!house) continue;
    const mem = await membersOf(n.household_id); if (!mem.some((x) => x.user_id === n.created_by)) continue;
    const title = (String(n.body).split("\n").find((l) => l.trim()) || "Anotação").trim().slice(0, 80);
    sent += await sendHouse([n.created_by], house, { title: "Você pediu para lembrar", body: title, tag: `note-${n.id}`, url: "./?aba=anotacoes" });
  }
  return sent;
}

// ---------- compromissos da agenda (v131): "Avisar" (alert, minutos antes: 0, 60 ou 1440) para quem vai (ninguém marcado: a casa
// toda; "Só eu": só quem marcou). Sem horário, conta a partir das 9h. alerted_for guarda a vez avisada (o que repete todo ano volta
// a avisar no ano seguinte). Janela de 15 min, como as tarefas com horário. Pelo sendGated: respeita o tipo, o limite e o silêncio. ----------
const leap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const yearDay = (on: string, y: number) => on.slice(5) === "02-29" && !leap(y) ? `${y}-02-28` : `${y}-${on.slice(5)}`;
async function eventRemind() {
  const today = dayIn(), now = hmIn(), nowMin = toMin(now);
  const cols = "id, household_id, title, on_day, at_time, people, place, private, created_by, alert, yearly, alerted_for";
  const [{ data: once }, { data: yearly }] = await Promise.all([
    sb.from("events").select(cols).not("alert", "is", null).eq("yearly", false).gte("on_day", today).lte("on_day", addDays(today, 2)).limit(1000),
    sb.from("events").select(cols).not("alert", "is", null).eq("yearly", true).limit(2000)]);
  let sent = 0;
  for (const e of [...(once ?? []), ...(yearly ?? [])]) {
    let occ = e.on_day as string;
    if (e.yearly) { const y = Number(today.slice(0, 4)); occ = yearDay(e.on_day, y); if (occ < today) occ = yearDay(e.on_day, y + 1); if (occ < e.on_day) continue; }
    if (e.alerted_for === occ) continue;
    const start = e.at_time ? toMin(e.at_time) : 9 * 60, days = Math.round((Date.parse(occ + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 864e5);
    const until = days * 1440 + start - nowMin, a = Number(e.alert);
    if (!(until <= a && until >= a - 15)) continue;
    const { data: upd } = await sb.from("events").update({ alerted_for: occ }).eq("id", e.id).or(`alerted_for.is.null,alerted_for.neq.${occ}`).select("id");
    if (!upd?.length) continue; // outra execução já avisou
    const house = await houseOf(e.household_id); if (!house) continue;
    const mem = (await membersOf(e.household_id)).map((x) => x.user_id);
    const to = e.private ? mem.filter((u) => u === e.created_by) : (e.people ?? []).filter((u: string) => mem.includes(u)).length ? (e.people as string[]).filter((u) => mem.includes(u)) : mem;
    if (!to.length) continue;
    const when = days === 0 ? (e.at_time ? (a === 0 ? `agora, às ${X.hora(e.at_time)}` : `hoje às ${X.hora(e.at_time)}`) : "hoje") : `${days === 1 ? "amanhã" : `${occ.slice(8, 10)}/${occ.slice(5, 7)}`}${e.at_time ? ` às ${X.hora(e.at_time)}` : ""}`;
    sent += await sendGated(to, house, { ...X.compromisso(e.title, when, e.place), tag: `ev-${e.id}`, url: "./?aba=tarefas" }, "tarefas", `ev-${e.id.slice(0, 8)}`);
  }
  return sent;
}

// ---------- pasta da casa (v132): anotação com "Vence em" (due_on) avisa quem escreveu 30 e 7 dias antes; due_warned guarda o último ----------
async function noteDueRemind() {
  const today = dayIn();
  const { data: notes } = await sb.from("notes").select("id, household_id, body, created_by, due_on, due_warned").eq("archived", false)
    .gte("due_on", today).lte("due_on", addDays(today, 30)).or("due_warned.is.null,due_warned.gt.7").limit(500);
  let sent = 0;
  for (const n of notes ?? []) {
    const left = Math.round((Date.parse(n.due_on + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 864e5), mark = left <= 7 ? 7 : 30;
    if (n.due_warned != null && n.due_warned <= mark) continue;
    const { data: upd } = await sb.from("notes").update({ due_warned: mark }).eq("id", n.id).eq("due_on", n.due_on).select("id");
    if (!upd?.length) continue;
    const house = await houseOf(n.household_id); if (!house) continue;
    const mem = await membersOf(n.household_id); if (!mem.some((x) => x.user_id === n.created_by)) continue;
    const title = (String(n.body).split("\n").find((l) => l.trim()) || "Documento").trim().slice(0, 80);
    sent += await sendGated([n.created_by], house, { ...X.documentoVencendo(title, left), tag: `notedue-${n.id}`, url: "./?aba=anotacoes" }, "lembretes", `notedue-${n.id.slice(0, 8)}-${mark}`);
  }
  return sent;
}

// ---------- lembrete de água: hábito "Beber água" com lembrete, a cada cfg.every min entre cfg.from e cfg.to, só até bater a meta do dia ----------
// Uma consulta por execução (índice goals_water_active, v61); o resto só para quem está na hora de um aviso.
const toMin = (t: string) => { const [h, m] = String(t).slice(0, 5).split(":").map(Number); return h * 60 + m; };
const fmtMl = (ml: number) => ml >= 1000 ? `${String(Math.round(ml / 100) / 10).replace(".", ",")} L` : `${Math.round(ml)} ml`;
async function waterRemind() {
  let sent = 0;
  const { data: gs } = await sb.from("goals").select("id, household_id, created_by, target, cfg").eq("kind", "water").eq("status", "active");
  for (const g of gs ?? []) {
    const tz = await tzOf(g.household_id), today = dayTz(tz), nm = toMin(hmIn(new Date(), tz)); // a hora da casa, não a de São Paulo
    const c = g.cfg ?? {}, every = Number(c.every) || 0, from = toMin(c.from ?? "08:00"), to = toMin(c.to ?? "22:00");
    if (!every || nm < from + every || nm > to) continue; // o primeiro aviso sai "every" minutos depois do começo
    const slot = Math.floor((nm - from) / every);
    if (nm - from - slot * every >= 15) continue; // passou da janela deste aviso (o agendamento roda a cada 5 min)
    const kind = `w:${String(g.id).slice(0, 8)}:${slot}`;
    const { data: done } = await sb.from("push_log").select("kind").eq("user_id", g.created_by).eq("day", today).eq("kind", kind).maybeSingle();
    if (done) continue;
    const { data: e } = await sb.from("goal_entries").select("amount").eq("goal_id", g.id).eq("user_id", g.created_by).eq("on_day", today).maybeSingle();
    const drank = Number(e?.amount ?? 0), target = Number(g.target) || 2000;
    if (drank >= target || (await goalsOff(g.created_by))) continue; // Hábitos desligado em "O que você usa": sem lembrete
    const house = await houseOf(g.household_id), mem = await membersOf(g.household_id);
    if (!house || !mem.some((m) => m.user_id === g.created_by)) continue;
    await logKind(g.created_by, kind, today); // grava antes: duas execuções seguidas não mandam o mesmo aviso
    // hábito pessoal: o nome da casa não ajuda (e confunde), mesmo para quem está em mais de uma
    sent += await sendTo([g.created_by], { ...X.agua(fmtMl(drank), fmtMl(target), g.cfg?.why), tag: `water-${g.id}`, url: "./?aba=objetivos" });
  }
  return sent;
}

// ---------- dieta (v125): na hora de cada refeição com horário, para quem montou, nos dias da dieta e só se ainda não marcou ----------
// Como a água: fora do limite do dia (a pessoa escolheu os horários), com o silêncio e "Metas" em Ajustes. Uma consulta por execução
// (índice goals_diet_active); a do registro do dia só para quem está na hora de uma refeição.
async function dietRemind() {
  let sent = 0;
  const { data: gs } = await sb.from("goals").select("id, household_id, created_by, cfg").eq("kind", "diet").eq("status", "active");
  for (const g of gs ?? []) {
    const tz = await tzOf(g.household_id), today = dayTz(tz), nm = toMin(hmIn(new Date(), tz)), wd = new Date(today + "T12:00:00Z").getUTCDay(); // fuso da casa
    const c = g.cfg ?? {}, u = g.created_by, wds: number[] = Array.isArray(c.wd) && c.wd.length ? c.wd : [0, 1, 2, 3, 4, 5, 6];
    if (c.warn === false || !wds.includes(wd)) continue;
    const now = (Array.isArray(c.meals) ? c.meals : []).filter((m: any) => /^\d{2}:\d{2}$/.test(m?.at ?? "") && nm >= toMin(m.at) && nm < toMin(m.at) + 15);
    if (!now.length) continue;
    const p = await prefOf(u); if (p.off.includes("metas") || p.hide.includes("goals") || quietFor(p, tz)) continue;
    const mem = await membersOf(g.household_id); if (!mem.some((m) => m.user_id === u)) continue;
    const { data: e } = await sb.from("goal_entries").select("info").eq("goal_id", g.id).eq("user_id", u).eq("on_day", today).maybeSingle();
    const done: string[] = Array.isArray(e?.info?.m) ? e.info.m : [];
    for (const m of now) {
      if (done.includes(m.id)) continue; // já marcou
      const kind = `w:dm:${String(g.id).slice(0, 8)}:${m.id}`; // "w:" fica fora do limite do dia, como a água
      const { data: was } = await sb.from("push_log").select("kind").eq("user_id", u).eq("day", today).eq("kind", kind).maybeSingle();
      if (was) continue;
      await logKind(u, kind, today); // grava antes: duas execuções seguidas não mandam o mesmo aviso
      const foods = (Array.isArray(m.foods) ? m.foods : []).map((x: any) => `${x.n} ${String(x.q).replace(".", ",")} ${x.u}`).join(", ");
      sent += await sendTo([u], { title: `${String(m.n || "Refeição").slice(0, 30)} · ${m.at}`, body: (foods || "Hora da refeição.").slice(0, 160), tag: `diet-${g.id}-${m.id}`, url: "./?aba=objetivos" });
    }
  }
  return sent;
}

// ---------- ciclo menstrual (v105, v106): avisos opcionais, discretos (a tela de bloqueio não diz do que é) ----------
// menstruação 2 dias antes (cfg.warn) e começo da janela fértil (cfg.fw), às 9h, respeitando o limite do dia, o silêncio e "Metas" em Ajustes;
// anticoncepcional (cfg.bcw) no horário da pílula (ou às 9h no dia de trocar), como a água: fora do limite (a pessoa escolheu), com silêncio e "Metas".
// Uma consulta de hábitos por execução (índice goals_cycle_active); a do registro do dia só para quem está na hora.
const CYC_BC: Record<string, string> = { pill: "Tomar a pílula", patch: "Trocar o adesivo", ring: "Colocar o anel", shot: "Tomar a injeção" };
const cycDiff = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
function cycBcDue(b: any, day: string): string | null { // igual a cycBcDue em js/ciclo.js
  if (!b || !CYC_BC[b.t]) return null;
  const i = b.f ? cycDiff(b.f, day) : 0; if (i < 0) return null; const m = i % 28;
  if (b.t === "pill") return b.p && b.f && m >= 21 ? null : CYC_BC.pill;
  if (!b.f) return null;
  if (b.t === "patch") return m < 21 && m % 7 === 0 ? CYC_BC.patch : m === 21 ? "Tirar o adesivo" : null;
  if (b.t === "ring") return m === 0 ? CYC_BC.ring : m === 21 ? "Tirar o anel" : null;
  return i % (Number(b.e) || 30) === 0 ? CYC_BC.shot : null;
}
async function cycleRemind() {
  let sent = 0;
  const { data: gs } = await sb.from("goals").select("id, household_id, created_by, cfg").eq("kind", "cycle").eq("status", "active");
  for (const g of gs ?? []) {
    const tz = await tzOf(g.household_id), nm = toMin(hmIn(new Date(), tz)), today = dayTz(tz), at9 = nm >= 9 * 60 && nm < 9 * 60 + 15; // fuso da casa
    if (await goalsOff(g.created_by)) continue; // Hábitos desligado em "O que você usa"
    const c = g.cfg ?? {}, u = g.created_by, id8 = String(g.id).slice(0, 8);
    const msgs: [string, string][] = []; // [tipo, texto]
    if (at9 && /^\d{4}-\d{2}-\d{2}$/.test(String(c.next ?? ""))) {
      if (c.warn && addDays(c.next, -2) === today) msgs.push([`cy:${id8}`, "Faltam 2 dias para a data prevista. Toque para ver."]);
      if (c.fw && addDays(c.next, -19) === today) msgs.push([`cyf:${id8}`, "Começa hoje o período que você pediu para lembrar. Toque para ver."]);
    }
    const bc = c.bcw ? cycBcDue(c.bc, today) : null, bcAt = c.bc?.t === "pill" ? toMin(c.bc.h ?? "08:00") : 9 * 60;
    const bcNow = bc && nm >= bcAt && nm < bcAt + 15;
    if (!msgs.length && !bcNow) continue;
    const mem = await membersOf(g.household_id); if (!mem.some((m) => m.user_id === u)) continue;
    for (const [kind, body] of msgs) { // limite do dia, silêncio e "Metas"
      if (!(await allowed(u, "metas", kind, today, { id: g.household_id, tz }))) continue;
      await logKind(u, kind, today);
      sent += await sendTo([u], { title: "Lembrete só seu", body, tag: `cycle-${g.id}`, url: "./?aba=objetivos" });
    }
    if (bcNow) {
      const kind = `w:cb:${id8}`, p = await prefOf(u); // "w:" fica fora do limite do dia, como a água
      if (p.off.includes("metas") || quietFor(p, tz)) continue;
      const { data: done } = await sb.from("push_log").select("kind").eq("user_id", u).eq("day", today).eq("kind", kind).maybeSingle();
      if (done) continue;
      const { data: e } = await sb.from("goal_entries").select("info").eq("goal_id", g.id).eq("user_id", u).eq("on_day", today).maybeSingle();
      if (e?.info?.bc) continue; // já marcou
      await logKind(u, kind, today); // discreto: o texto não diz qual é o lembrete (no app, sim)
      sent += await sendTo([u], { title: "Lembrete só seu", body: "Hora do seu lembrete. Toque para marcar.", tag: `cyclebc-${g.id}`, url: "./?aba=objetivos" });
    }
  }
  return sent;
}

// ---------- avisos na hora certa (pomodoro): timed_alerts guarda a fila de cada pessoa; sai o último vencido, o resto continua ----------
async function timedAlerts() {
  const now = Date.now(); let sent = 0;
  const { data: rows } = await sb.from("timed_alerts").select("user_id, household_id, alerts").lte("next_at", new Date(now).toISOString()).limit(200);
  for (const r of rows ?? []) {
    const list = (Array.isArray(r.alerts) ? r.alerts : []).filter((a: any) => a && a.at && a.t).sort((a: any, b: any) => Date.parse(a.at) - Date.parse(b.at));
    const due = list.filter((a: any) => Date.parse(a.at) <= now + 20000), rest = list.filter((a: any) => Date.parse(a.at) > now + 20000);
    // grava antes de enviar: outra execução não repete o aviso
    if (rest.length) await sb.from("timed_alerts").update({ alerts: rest, next_at: rest[0].at }).eq("user_id", r.user_id);
    else await sb.from("timed_alerts").delete().eq("user_id", r.user_id);
    const last = due[due.length - 1]; if (!last || now - Date.parse(last.at) > 10 * 60000) continue; // muito atrasado: não avisa mais
    const house = await houseOf(r.household_id); if (!house) continue;
    sent += await sendTo([r.user_id], { title: String(last.h || "Lembrete").slice(0, 40), body: String(last.t).slice(0, 120), tag: `alert-${r.user_id}`, url: "./?aba=objetivos" });
  }
  return { sent };
}

// ---------- lembretes extras: variados, no máximo NUDGE_MAX por pessoa por dia, nunca o mesmo tipo duas vezes (ver allowed) ----------
async function streakOf(uid: string, hid: string, today: string) { // dias seguidos, com o dia livre (v129: streak_state, a mesma conta do app); hoje ainda não conta
  const { data: st } = await sb.rpc("streak_state", { p_user: uid, p_house: hid });
  const { count } = await sb.from("completions").select("id", { count: "exact", head: true }).eq("household_id", hid).eq("user_id", uid).gte("completed_at", utcStartOf(today));
  return { n: Number(st?.n ?? 0), have: Number(st?.have ?? 0), today: (count ?? 0) > 0, done: count ?? 0, fix: st?.fix ?? null }; // fix (v140): ontem dá para recuperar com 2 hoje
}
const GOALCLOSE = [
  (left: number, prize: string) => `Faltam ${left} pts para a meta da casa${prize ? ` e o prêmio: ${prize}` : ""}. Bora fechar a semana?`,
  (left: number, prize: string) => `A casa está quase lá: ${left} pts para a meta${prize ? ` (${prize})` : ""}.`,
];
// contas da casa que vencem hoje ou amanhã e ainda não foram pagas: [{ b, d }] (o aviso das 18h e o resumo da manhã)
async function billsDue(h: any, today: string) {
  const mk = today.slice(0, 8) + "01", dim = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).getUTCDate();
  const { data: bills } = await sb.from("bills").select("id, title, amount, currency, due_day, recurring, month, active, private, created_by, assigned_to, remind_also, installments, start_month, yearly, created_at").eq("household_id", h.id);
  if (!bills?.length) return [];
  const { data: pays } = await sb.from("bill_payments").select("bill_id, paid").eq("household_id", h.id).eq("month", mk);
  const paid = new Set((pays ?? []).filter((x) => x.paid !== false).map((x) => x.bill_id)), tomorrow = addDays(today, 1);
  const inMonth = (b: any) => { // parcelada: só entre a primeira e a última parcela; anual (v112): só no mês dela, desde o início
    if (b.yearly) { const st = String(b.start_month ?? b.created_at).slice(0, 7); return mk.slice(0, 7) >= st && mk.slice(5, 7) === st.slice(5, 7); }
    if (!b.installments) return true;
    const st = String(b.start_month ?? b.created_at).slice(0, 7), [y0, m0] = st.split("-").map(Number), [y1, m1] = mk.split("-").map(Number), n = (y1 - y0) * 12 + m1 - m0 + 1;
    return n >= 1 && n <= b.installments;
  };
  return bills.filter((b) => (b.recurring ? b.active && inMonth(b) : String(b.month).slice(0, 10) === mk) && !paid.has(b.id))
    .map((b) => ({ b, d: mk.slice(0, 8) + String(Math.min(b.due_day, dim)).padStart(2, "0") })).filter((x) => x.d === today || x.d === tomorrow);
}
// a conta que avisa esta pessoa: "só eu" só a dona; com "quem paga", quem paga e quem pediu para ser lembrado; sem dono, a casa
// a conta Só eu saiu das telas com o Homya só da casa (DEC-M-228): também não vira aviso (24/12/2026)
const billSees = (b: any, uid: string, mem: any[]) => b.private ? false
  : !b.assigned_to || b.assigned_to === uid || (b.remind_also ?? []).includes("all") || (b.remind_also ?? []).includes(uid) || !mem.some((o) => o.user_id === b.assigned_to);
async function evening(slot: string) {
  const today = dayIn(), dow = new Date(today + "T12:00:00Z").getUTCDay();
  const { data: houses } = await sb.from("households").select("*");
  let sent = 0;
  for (const h of houses ?? []) {
    const mem = await membersOf(h.id); if (!mem.length) continue;
    const ids = mem.map((m) => m.user_id);
    const { count: nSubs } = await sb.from("push_subscriptions").select("endpoint", { count: "exact", head: true }).in("user_id", ids);
    if (!nSubs) continue;
    const { data: open0 } = await sb.from("tasks").select("title, due_date, due_time, assigned_to, private, created_by, opts").eq("household_id", h.id).eq("status", "open").lte("due_date", today);
    const open = (open0 ?? []).filter((t) => !t.opts?.b); // a mãe de tarefas dentro (v121): só as de dentro contam
    if (slot === "deadline") {
      // tarefas de hoje (sem horário: as com horário já têm lembrete próprio)
      const tod = (open ?? []).filter((t) => t.due_date === today && !t.due_time);
      for (const m of mem) {
        const mine = tod.filter((t) => seesTask(t, m.user_id, ids));
        if (mine.length) {
          sent += await sendGated([m.user_id], h, { ...X.prazoDeHoje(mine.map((t) => t.title)), tag: `deadline-${h.id}`, url: "./" }, "lembretes", "deadline");
        }
      }
      // contas que vencem hoje ou amanhã e ainda não foram pagas
      const due = await billsDue(h, today);
      if (due.length) {
        const brl = (v: number, cur?: string) => (cur === "USD" ? "US$ " : cur === "EUR" ? "€ " : "R$ ") + Number(v).toFixed(2).replace(".", ",");
        for (const m of mem) {
          const mine = due.filter((x) => billSees(x.b, m.user_id, mem));
          if (!mine.length) continue;
          const contas = mine.map((x) => ({ titulo: x.b.title, hoje: x.d === today, valor: x.b.amount != null ? brl(x.b.amount, x.b.currency) : "" }));
          sent += await sendGated([m.user_id], h, { ...X.contaVencendo(contas), tag: `bill-${h.id}`, url: "./?aba=contas" }, "contas", "bill");
        }
      }
      if (dow === 0) sent += await rankNudge(h, mem, today);
      // sexta a domingo: meta da casa perto de bater
      if ([5, 6, 0].includes(dow)) {
        const ws = weekStart(today), list = await pointsBetween(h.id, ws, addDays(ws, 7)), total = list.reduce((s, c) => s + c.points, 0), goal = await goalFor(h, ws);
        if (total < goal && total >= goal * 0.6) for (const m of mem)
          sent += await sendGated([m.user_id], h, { title: "A casa está quase lá", body: pick(GOALCLOSE)(goal - total, h.week_prize ?? ""), tag: `goalclose-${h.id}`, url: "./?aba=placar" }, "lembretes", "goalclose");
      }
    }
    if (slot === "plan") {
      // primeiro dia: casa criada ontem e ainda sem nenhuma tarefa (uma vez só)
      const ageDays = Math.floor((Date.parse(today) - Date.parse(dayIn(new Date(h.created_at)))) / 864e5);
      if (ageDays === 1) {
        const { count } = await sb.from("tasks").select("id", { count: "exact", head: true }).eq("household_id", h.id);
        if (!count) sent += await sendGated(ids, h, { title: "Comece pela casa", body: "Comece com 3 tarefas rápidas, como louça, lixo e cama. Leva um minuto.", tag: `first-${h.id}`, url: "./?aba=tarefas" }, "lembretes", "first");
      }
      // domingo: quem usa o app e não tem nada na semana que começa
      if (dow === 0) {
        const { data: next } = await sb.from("tasks").select("assigned_to, private, created_by").eq("household_id", h.id).eq("status", "open").gt("due_date", today).lte("due_date", addDays(today, 7));
        const { data: states } = await sb.from("user_state").select("user_id, last_seen").in("user_id", ids);
        for (const m of mem) {
          const ls = (states ?? []).find((x: any) => x.user_id === m.user_id)?.last_seen;
          if (!ls || Date.now() - Date.parse(ls) > 21 * 864e5) continue; // sumido já recebe o lembrete de volta
          if ((next ?? []).some((t: any) => seesTask(t, m.user_id, ids))) continue;
          sent += await sendGated([m.user_id], h, { title: "Semana nova", body: "Sua semana ainda está vazia. Planeje as tarefas em um minuto.", tag: `plan-${h.id}`, url: "./?aba=tarefas" }, "lembretes", "plan");
        }
      }
    }
    if (slot === "streak") {
      for (const m of mem) {
        const st = await streakOf(m.user_id, h.id, today);
        if (st.n >= 2 && st.fix && st.done < 2) sent += await sendGated([m.user_id], h, { ...X.sequencia(st.n, { recuperar: st.done ? 1 : 2 }), tag: `streak-${h.id}`, url: "./" }, "lembretes", "streak");
        else if (st.n >= 2 && !st.today) sent += await sendGated([m.user_id], h, { ...X.sequencia(st.n, { livres: st.have }), tag: `streak-${h.id}`, url: "./" }, "lembretes", "streak");
      }
    }
  }
  return { sent };
}

// domingo: casa perto do pódio ou da zona de subida
async function rankNudge(h: any, mem: any[], today: string) {
  if (h.rank_public === false) return 0;
  const ws = weekStart(today);
  const { data: g } = await sb.from("league_groups").select("league, grp").eq("ws", ws).eq("household_id", h.id).maybeSingle();
  if (!g) return 0;
  const { data: board } = await sb.rpc("league_board", { p_ws: ws, p_league: g.league, p_grp: g.grp });
  const list = (board ?? []).filter((b: any) => b.pts > 0).sort((a: any, b: any) => b.pts - a.pts);
  if (list.length < 3) return 0;
  const i = list.findIndex((b: any) => b.household_id === h.id); if (i < 0) return 0;
  const n = (board ?? []).length, upN = n < 3 ? 0 : Math.min(5, Math.max(1, Math.ceil(n / 4))); // mesma conta de league_zone_n
  const pos = i + 1, target = pos > 3 && pos <= 6 ? 3 : upN && pos > upN && pos <= upN + 3 && g.league < 9 ? upN : 0;
  if (!target) return 0;
  const gap = list[target - 1].pts - list[i].pts + 1; if (gap > 40) return 0;
  const body = target === 3 ? `Faltam ${gap} pts por morador para a casa entrar no pódio da semana. Bora fechar o domingo?` : `Faltam ${gap} pts por morador para a casa subir de liga. Uma tarefa de cada um já ajuda!`;
  return await sendGated(mem.map((m) => m.user_id), h, { title: "Ranking da semana", body, tag: `ranknudge-${h.id}`, url: "./?aba=placar" }, "lembretes", "rank");
}

// conta marcada como paga: avisa quem divide (conta "só eu" não avisa ninguém)
async function onBillPaid(r: any, actor: string | null) {
  const h = await houseOf(r?.household_id); if (!h) return { sent: 0 };
  const mem = await membersOf(h.id);
  if (!actor || !mem.some((m) => m.user_id === actor)) return { sent: 0, ignored: "autor não é da casa" };
  const { data: b } = await sb.from("bills").select("title, private, assigned_to, remind_also, created_by").eq("id", r.bill_id).maybeSingle();
  if (!b || b.private) return { sent: 0 };
  const payer = mem.some((m) => m.user_id === r.paid_by) ? r.paid_by : actor;
  const who = nameOf(mem.find((m) => m.user_id === payer)?.display_name);
  const v = Number(r.amount ?? 0);
  // o que a casa faz (v225): 'nada' não recebe; 'meu' só a conta que a pessoa vê; a dona da vez lê "era a sua vez"
  const to: string[] = [];
  for (const m of mem) {
    if (m.user_id === actor) continue;
    const f = (await prefOf(m.user_id)).feed;
    if (f === "nada" || (f === "meu" && !billSees(b, m.user_id, mem))) continue;
    to.push(m.user_id);
  }
  const vez = to.filter((u) => b.assigned_to === u && u !== payer), resto = to.filter((u) => !vez.includes(u));
  // desfazer e marcar de novo no mesmo dia não repete o aviso
  const kind = `billpaid-${r.bill_id}-${String(r.month).slice(0, 7)}`, base = { tag: `billpaid-${r.bill_id}`, url: "./?aba=contas" };
  return { sent: (await sendOrHold(h.id, vez, h, { ...X.contaPaga(who, b.title, v, true), ...base }, "contas", kind)) + (await sendOrHold(h.id, resto, h, { ...X.contaPaga(who, b.title, v), ...base }, "contas", kind)) };
}

// aviso da equipe (tabela announcements): só quem está em app_admins publica; "me" = teste só para o autor.
// Agendado (send_at no futuro) sai pelos lembretes a cada 5 min; platform/below_version limitam a quem usa aquele aparelho ou versão.
const verLt = (a: string, b: string) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; };
async function onAnnounce(r: any) {
  if (!r?.id || !r?.created_by) return { sent: 0 };
  if (r.send_at && new Date(r.send_at) > new Date()) return { sent: 0, deferred: r.send_at };
  const { data: adm } = await sb.from("app_admins").select("user_id").eq("user_id", r.created_by).maybeSingle();
  if (!adm) return { sent: 0, error: "não é administrador" };
  const { data: claim } = await sb.from("announcements").update({ sent: 0 }).eq("id", r.id).is("sent", null).select("id");
  if (!claim?.length) return { sent: 0 }; // outra execução já mandou
  let ids: string[] = [r.created_by];
  if (r.audience === "all") {
    const { data } = await sb.from("push_subscriptions").select("user_id"); ids = [...new Set((data ?? []).map((x: any) => x.user_id as string))];
    if (r.platform || r.below_version) { // última abertura de cada pessoa diz o aparelho e a versão
      const { data: ev } = await sb.from("usage_events").select("user_id, props").eq("name", "open").in("user_id", ids).gte("created_at", new Date(Date.now() - 60 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(5000);
      const last = new Map<string, any>(); for (const e of ev ?? []) if (!last.has(e.user_id)) last.set(e.user_id, e.props || {});
      ids = ids.filter((u) => { const p = last.get(u); return p && (!r.platform || p.platform === r.platform) && (!r.below_version || (p.v && verLt(String(p.v), r.below_version))); });
    }
  }
  const sent = await sendTo(ids, { title: String(r.title).slice(0, 60), body: String(r.body).slice(0, 240), tag: "aviso-" + r.id, url: "./?novidades=1", renotify: true });
  await sb.from("announcements").update({ sent }).eq("id", r.id);
  return { sent };
}

// sugestão/problema enviado no app: avisa só os administradores do app (com apelido de quem mandou)
async function onFeedback(r: any) {
  if (!r?.id) return { sent: 0 };
  const { data: adm } = await sb.from("app_admins").select("user_id");
  const ids = (adm ?? []).map((a: any) => a.user_id as string).filter((u) => u !== r.user_id);
  if (!ids.length) return { sent: 0 };
  const { data: m } = await sb.from("members").select("display_name").eq("user_id", r.user_id).limit(1).maybeSingle();
  const kind = r.kind === "problema" ? "Problema" : r.kind === "elogio" ? "Elogio" : "Sugestão";
  const body = `${nameOf(m?.display_name)}: ${String(r.message ?? "").replace(/\s+/g, " ").trim().slice(0, 180)}`;
  return { sent: await sendTo(ids, { title: `${kind} no Homya`, body, tag: "feedback-" + r.id, url: "./admin.html#sugestoes", renotify: true }) };
}

// resposta do admin a uma sugestão: só para quem enviou
async function onFeedbackReply(r: any) {
  if (!r?.id || !r?.user_id || !r?.reply) return { sent: 0 };
  const body = String(r.reply).replace(/\s+/g, " ").trim().slice(0, 200);
  return { sent: await sendTo([r.user_id], { title: r.kind === "equipe" ? "Mensagem da equipe Homya" : "Resposta da equipe Homya", body, tag: "resposta-" + r.id, url: "./?resposta=1", renotify: true }) };
}

// fazer um hábito junto (v224): convite e aceite são diretos; a força entra em "metas" (respeita o que a pessoa desligou e o silêncio).
// Confere tudo pela linha do banco: quem manda é da dupla, quem recebe é o outro, e o estado bate com o tipo.
async function onDupla(r: any, actor: string | null) {
  if (!r?.id || !actor) return { sent: 0 };
  const { data: d } = await sb.from("habit_duos").select("id, household_id, created_by, partner, title, status, cheer_a, cheer_b").eq("id", r.id).maybeSingle();
  if (!d || ![d.created_by, d.partner].includes(actor)) return { sent: 0, ignored: "autor não é da dupla" };
  const h = await houseOf(d.household_id); if (!h) return { sent: 0 };
  const mem = await membersOf(h.id), outro = actor === d.created_by ? d.partner : d.created_by;
  if (!mem.some((m) => m.user_id === outro)) return { sent: 0, ignored: "destinatário saiu da casa" };
  const who = nameOf(mem.find((m) => m.user_id === actor)?.display_name);
  if (r.tipo === "convite" && d.status === "open" && actor === d.created_by)
    return { sent: await sendOrHold(h.id, [outro], h, { ...X.duplaConvite(who, d.title), tag: `dupla-${d.id}`, url: "./?aba=goals" }, null, `dupla-${d.id}`) };
  if (r.tipo === "aceite" && d.status === "active" && actor === d.partner)
    return { sent: await sendOrHold(h.id, [outro], h, { ...X.duplaAceite(who, d.title), tag: `dupla-${d.id}`, url: "./?aba=goals" }, null, `dupla-${d.id}`) };
  if (r.tipo === "forca" && d.status === "active" && (actor === d.created_by ? d.cheer_a : d.cheer_b) === dayIn())
    return { sent: await sendOrHold(h.id, [outro], h, { ...X.duplaForca(who, d.title), tag: `forca-${d.id}`, url: "./?aba=goals" }, "metas", `forca-${d.id}`) };
  return { sent: 0, ignored: "estado não bate" };
}

async function onTest(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) return json({ error: "não autenticado" }, 401);
  return json({ sent: await sendTo([data.user.id], { title: T.test, body: "Tudo certo: os avisos do Homya vão chegar neste aparelho.", tag: "test", url: "./" }) });
}

// compara o segredo dos agendamentos em tempo constante (o tempo da resposta não revela quantas letras estão certas)
function segredoIgual(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    PREF = new Map(); MUTED = new Map(); HOUSE_OFF = new Map(); TZS = new Map();
    const c = await config();
    const body = await req.json().catch(() => ({}));
    if (body.type === "test") return await onTest(req);
    if (!c.hook_secret || !segredoIgual(req.headers.get("x-casa-secret") ?? "", c.hook_secret)) return json({ error: "proibido" }, 403);
    if (body.type === "daily") return json(await daily());
    if (body.type === "shop") return json(await onShop(body.record));
    if (body.type === "done") return json(await onDone(body.record));
    if (body.type === "remind") return json(await remind());
    if (body.type === "alerts") return json(await timedAlerts());
    if (body.type === "assign") return json(await onAssign(body.record, body.actor ?? null));
    if (body.type === "vote") return json(await onVote(body.record));
    if (body.type === "announce") return json(await onAnnounce(body.record));
    if (body.type === "purchase") return json(await onPurchase(body.record));
    if (body.type === "post") return json(await onPost(body.record));
    if (body.type === "feedback") return json(await onFeedback(body.record));
    if (body.type === "feedback_reply") return json(await onFeedbackReply(body.record));
    if (body.type === "dupla") return json(await onDupla(body.record, body.actor ?? null));
    if (body.type === "billpaid") return json(await onBillPaid(body.record, body.actor ?? null));
    if (body.type === "weekresult") return json({ sent: 0, moved: "resumo de segunda" }); // agendamento antigo, até a migração v49
    if (body.type === "evening") return json(await evening(String(body.slot ?? "")));
    return json({ error: "tipo desconhecido" }, 400);
  } catch (e: any) {
    console.error(e);
    // o detalhe fica só no registro da função: a resposta não conta nada do banco a quem chamou
    return json({ error: "falha interna" }, 500);
  }
});
