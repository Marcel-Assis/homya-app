// Homya — webhook do RevenueCat: grava em user_plans o Plus comprado pela Apple ou pela Play.
// Publicada em 11/12/2026 (v2). Publicar de novo: Actions › Publicar função › revenuecat, só com o ok do Gus ou do Marcel.
// Publicar = ok do Gus + segredo REVENUECAT_WEBHOOK_SECRET no projeto + URL e o mesmo segredo no painel do RevenueCat.
// verify_jwt = false (supabase/config.toml): quem chama é o RevenueCat, que se identifica pelo segredo.
import { createClient } from "npm:@supabase/supabase-js@2";
import { autorizado, decidir, linhaDoEvento, protegido, type EventoRC } from "./regras.ts";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "método" }, 405);
  if (!autorizado(req.headers.get("authorization"), Deno.env.get("REVENUECAT_WEBHOOK_SECRET"))) {
    return json({ error: "proibido" }, 401);
  }
  let ev: EventoRC;
  try {
    ev = ((await req.json()) as { event?: EventoRC }).event ?? {};
  } catch {
    return json({ error: "corpo inválido" }, 400);
  }
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  // todo evento autorizado fica registrado (o funil e a receita do painel); o mesmo evento entregue de novo não duplica.
  // A pessoa que já excluiu a conta não tem mais id em auth.users: grava sem o id
  const linha = linhaDoEvento(ev);
  if (linha) {
    let r = await db.from("store_events").upsert(linha, { onConflict: "id", ignoreDuplicates: true });
    if (r.error && linha.user_id) r = await db.from("store_events").upsert({ ...linha, user_id: null }, { onConflict: "id", ignoreDuplicates: true });
    if (r.error) return json({ error: "registro" }, 500);
  }
  const uid = ev.app_user_id ?? "";
  const { data: atual, error: erroLer } = await db.from("user_plans").select("source, lifetime, until").eq("user_id", uid).maybeSingle();
  if (erroLer && !/uuid/i.test(erroLer.message)) return json({ error: "leitura" }, 500);
  const d = decidir(ev, atual ?? null, Deno.env.get("REVENUECAT_ACEITA_SANDBOX") === "1");

  if (d.acao === "gravar") {
    const { error } = await db.from("user_plans").upsert({
      user_id: d.user_id, tier: "plus", until: d.until, lifetime: false, source: d.source, teste: d.teste, casa: d.casa,
      note: `revenuecat ${ev.type}`.slice(0, 200), updated_at: new Date().toISOString(),
    });
    // 500 faz o RevenueCat tentar de novo mais tarde
    if (error) return json({ error: "gravar" }, 500);
  } else if (d.acao === "pacote") {
    // +50 pedidos à IA no mês (v202): a função ignora o mesmo evento entregue de novo
    const { error } = await db.rpc("ia_somar_pacote", { p_owner: d.user_id, p_evento: d.evento, p_quantidade: 50 });
    if (error) return json({ error: "pacote" }, 500);
  } else if (d.acao === "mover") {
    // Restaurar compras em outro login: a linha da loja da conta de antes passa para a nova (o plano do admin fica onde está)
    const { data: velhas, error: e1 } = await db.from("user_plans").select("until, teste, casa, source").in("user_id", d.de).in("source", ["apple", "play"]);
    if (e1) return json({ error: "ler" }, 500);
    const v = (velhas ?? []).sort((a, b) => Date.parse(b.until ?? "9999") - Date.parse(a.until ?? "9999"))[0];
    // o plano de quem recebe (o evento não traz app_user_id: o "atual" lido acima não é dele). Vitalício ou do admin que vale manda
    const { data: dele, error: e0 } = await db.from("user_plans").select("source, lifetime, until").eq("user_id", d.para).maybeSingle();
    if (e0) return json({ error: "ler" }, 500);
    if (v && !protegido(dele)) {
      const { error } = await db.from("user_plans").upsert({
        user_id: d.para, tier: "plus", until: v.until, lifetime: false, source: v.source, teste: v.teste, casa: v.casa,
        note: "revenuecat TRANSFER", updated_at: new Date().toISOString(),
      });
      if (error) return json({ error: "gravar" }, 500);
    }
    const { error: e2 } = await db.from("user_plans").delete().in("user_id", d.de).in("source", ["apple", "play"]);
    if (e2) return json({ error: "tirar" }, 500);
  } else if (d.acao === "tirar") {
    const { error } = await db.from("user_plans").delete().eq("user_id", d.user_id).in("source", ["apple", "play"]);
    if (error) return json({ error: "tirar" }, 500);
  }
  return json({ ok: true, acao: d.acao });
});
