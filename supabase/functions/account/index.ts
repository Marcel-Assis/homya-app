// Casa — exclusão de conta (LGPD e exigência das lojas/Google)
// Chamada pelo app com o login da própria pessoa. Ela sai de todas as casas numa transação só (excluir_dados_da_conta, v218;
// casa vazia é apagada)
// e o login é apagado de vez (exclusão real no Supabase Auth, desde a migração v43). O banco apaga em cascata
// o que é só dela (perfil, votos, ligas, avisos, mural, renda, telemetria) e desliga dela, deixando nulo,
// o que ficou em casas com outros moradores (tarefas, conclusões, compras).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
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

    // sai de todas as casas, apaga avisos e preferências numa transação só (v218, IA-006): ou vai tudo, ou nada. Antes, cada casa
    // era uma chamada e uma falha no meio deixava a pessoa fora de algumas casas com a conta ainda de pé. Repetir termina o que faltou
    const { data: saiu, error: xe } = await admin.rpc("excluir_dados_da_conta", { p_user: uid });
    if (xe) return json({ error: "não deu para sair das casas. Nada foi apagado; tente de novo" }, 500);

    const { error: de } = await admin.auth.admin.deleteUser(uid);
    if (de) return json({ error: "não deu para apagar o login" }, 500);
    return json({ ok: true, houses_left: Number(saiu ?? 0) });
  } catch (e: any) {
    console.error("account: falha inesperada", e instanceof Error ? e.name : "erro");
    return json({ error: "não deu para concluir a exclusão" }, 500);
  }
});
