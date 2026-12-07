// Homya — webhook do RevenueCat: grava em user_plans o Plus comprado pela Apple ou pela Play.
// NÃO está publicada em produção (24/11): faltava no projeto (docs/product/banco.md, "Divergências").
// Publicar = ok do Gus + segredo REVENUECAT_WEBHOOK_SECRET no projeto + URL e o mesmo segredo no painel do RevenueCat.
// verify_jwt = false (supabase/config.toml): quem chama é o RevenueCat, que se identifica pelo segredo.
import { createClient } from "npm:@supabase/supabase-js@2";
import { autorizado, decidir, type EventoRC } from "./regras.ts";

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
  } else if (d.acao === "tirar") {
    const { error } = await db.from("user_plans").delete().eq("user_id", d.user_id).in("source", ["apple", "play"]);
    if (error) return json({ error: "tirar" }, 500);
  }
  return json({ ok: true, acao: d.acao });
});
