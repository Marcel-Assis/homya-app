// Casa — backup diário: exporta as tabelas do app (e os cadastros) para o Storage, bucket privado "backups".
// Chamada pelo agendamento casa-backup-diario (3h de Brasília) com o segredo do Vault. Guarda os últimos 14 dias.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const TABLES = ["households", "members", "user_state", "tasks", "templates", "completions", "task_votes", "house_weeks",
  "shopping_items", "shopping_templates", "purchases", "purchase_items", "bills", "bill_payments", "incomes", "house_contribs",
  "announcements", "app_admins", "feedback", "push_subscriptions", "usage_events"];
const KEEP_DAYS = 14;
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

async function dumpTable(t: string) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(t).select("*").range(from, from + 999);
    if (error) { if (/does not exist|schema cache/i.test(error.message)) return null; throw new Error(`${t}: ${error.message}`); }
    rows.push(...(data ?? [])); if (!data || data.length < 1000) break;
  }
  return rows;
}
async function dumpUsers() {
  const users: unknown[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, user_metadata: u.user_metadata, app_metadata: u.app_metadata })));
    if (data.users.length < 1000) break;
  }
  return users;
}

// compara o segredo em tempo constante: o tempo da resposta não revela quantas letras do começo estão certas
function igual(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
Deno.serve(async (req) => {
  try {
    const { data: cfg } = await sb.rpc("push_config");
    if (!cfg?.hook_secret || !igual(req.headers.get("x-casa-secret") ?? "", cfg.hook_secret)) return json({ error: "proibido" }, 403);
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), tables: {} as Record<string, unknown> };
    const counts: Record<string, number> = {};
    for (const t of TABLES) { const rows = await dumpTable(t); if (rows) { (out.tables as Record<string, unknown>)[t] = rows; counts[t] = rows.length; } }
    out.users = await dumpUsers(); counts.users = (out.users as unknown[]).length;
    const gz = new Blob([JSON.stringify(out)]).stream().pipeThrough(new CompressionStream("gzip"));
    const bytes = new Uint8Array(await new Response(gz).arrayBuffer());
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const name = `casa-${day}.json.gz`;
    const up = await sb.storage.from("backups").upload(name, bytes, { contentType: "application/gzip", upsert: true });
    if (up.error) throw up.error;
    // apaga os mais antigos que KEEP_DAYS
    const { data: files } = await sb.storage.from("backups").list("", { limit: 200 });
    const cut = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
    const old = (files ?? []).map((f) => f.name).filter((n) => /^casa-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(n) && n.slice(5, 15) < cut);
    if (old.length) await sb.storage.from("backups").remove(old);
    return json({ ok: true, file: name, kb: Math.round(bytes.length / 1024), counts, removed: old.length });
  } catch (e: any) {
    console.error(e);
    return json({ error: String(e?.message ?? e) }, 500);
  }
});
