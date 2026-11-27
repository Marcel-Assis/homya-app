// Casa — exclusão de conta (LGPD e exigência das lojas/Google)
// Chamada pelo app com o login da própria pessoa. Ela sai de todas as casas (casa vazia é apagada)
// e o login é apagado de vez (exclusão real no Supabase Auth, desde a migração v43). O banco apaga em cascata
// o que é só dela (perfil, votos, ligas, avisos, mural, renda, telemetria) e desliga dela, deixando nulo,
// o que ficou em casas com outros moradores (tarefas, conclusões, compras).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "método inválido" }, 405);
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const token = auth.replace(/^Bearer\s+/i, "");
    const { data: u, error: ue } = await admin.auth.getUser(token);
    if (ue || !u?.user) return json({ error: "não autenticado" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.action !== "delete" || body.confirm !== "EXCLUIR") return json({ error: "confirmação ausente" }, 400);
    const uid = u.user.id;

    // sai de cada casa como a própria pessoa (a regra de "casa vazia é apagada" fica no banco)
    const asUser = createClient(URL_, ANON, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const { data: houses, error: he } = await admin.from("members").select("household_id").eq("user_id", uid);
    if (he) return json({ error: "não deu para consultar as casas" }, 500);
    for (const h of houses ?? []) {
      const { error } = await asUser.rpc("leave_household", { p_household_id: h.household_id });
      if (error) return json({ error: "não deu para sair de uma casa" }, 500);
    }
    const { error: pe } = await admin.from("push_subscriptions").delete().eq("user_id", uid);
    if (pe) return json({ error: "não deu para remover os avisos" }, 500);
    const { error: se } = await admin.from("user_state").delete().eq("user_id", uid);
    if (se) return json({ error: "não deu para remover as preferências" }, 500);

    const { error: de } = await admin.auth.admin.deleteUser(uid);
    if (de) return json({ error: "não deu para apagar o login" }, 500);
    return json({ ok: true, houses_left: (houses ?? []).length });
  } catch (e: any) {
    console.error("account: falha inesperada", e instanceof Error ? e.name : "erro");
    return json({ error: "não deu para concluir a exclusão" }, 500);
  }
});
