// Homya 2 — Edge Function "homya-mcp": o Homya como conector MCP. A pessoa conecta a própria IA (Claude, ChatGPT, Gemini...)
// e essa IA usa os blocos de blocos.ts para ler e mudar o Homya dela. Transporte: MCP "Streamable HTTP" sem estado (só POST com
// JSON-RPC, resposta em JSON). Login: OAuth 2.1 do próprio Supabase Auth (o servidor de autorização é .../auth/v1; a tela de
// consentimento é homya.app/oauth/consent). verify_jwt = false porque a descoberta (.well-known) precisa responder sem login;
// todo o resto exige o token, conferido no Auth a cada chamada.
// Regras: só quem tem app_metadata.homya_2 (o admin liga); cada leitura e gravação usa o token da PESSOA, então o RLS de sempre
// vale (nunca service_role aqui); cada gravação vai para public.h2_registro (o que a IA fez, sem o texto da conversa).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  FERRAMENTAS, NOMES, compromissoNoDia, contaValeNoMes, dm, escolherCasa, hojeNoFuso, lerCompras, lerDia, lerId, lerMes, lerNovaTarefa, lerNovoCompromisso,
  linhaCompra, linhaCompromisso, linhaNota, linhaTarefa, textoDasContas, textoDoDia, type Json,
} from "./blocos.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const BASE = `${URL_}/functions/v1/homya-mcp`;
// O endereço público do conector é https://homya.app/mcp: o Worker do site (worker/index.ts) repassa para cá e avisa o endereço
// pelo cabeçalho x-homya-mcp-base. Só os endereços desta lista são aceitos; sem o cabeçalho, vale o do Supabase (quem já conectou).
const BASES_PUBLICAS = ["https://homya.app/mcp"];
const baseDo = (req: Request) => {
  const b = req.headers.get("x-homya-mcp-base") ?? "";
  return BASES_PUBLICAS.includes(b) ? b : BASE;
};
/** RFC 9728: o metadado de https://homya.app/mcp mora em https://homya.app/.well-known/oauth-protected-resource/mcp. */
const metadadoDe = (base: string) => base === BASE ? `${BASE}/.well-known/oauth-protected-resource` : base.replace(/\/mcp$/, "/.well-known/oauth-protected-resource/mcp");
const VERSOES = ["2025-11-25", "2025-06-18", "2025-03-26"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version, mcp-session-id",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Expose-Headers": "WWW-Authenticate",
};
const resp = (b: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(b === null ? null : JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS, ...extra } });
const ok = (id: unknown, result: unknown) => resp({ jsonrpc: "2.0", id, result });
const falha = (id: unknown, code: number, message: string) => resp({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const semLogin = (motivo: string, base: string) =>
  resp({ error: motivo }, 401, { "WWW-Authenticate": `Bearer resource_metadata="${metadadoDe(base)}"` });
const texto = (t: string, erro = false) => ({ content: [{ type: "text", text: t }], isError: erro });

/** O client_id do OAuth está no próprio token (o Auth já conferiu a assinatura em getUser). */
function clienteDo(token: string): string {
  try {
    const p = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof p.client_id === "string" && p.client_id ? p.client_id.slice(0, 80) : "sessao";
  } catch { return "sessao"; }
}

type Ctx = { db: SupabaseClient; eu: string; casa: string; casas: { id: string; name: string }[]; hoje: string; cliente: string };

async function registrar(c: Ctx, bloco: string, resumo: string, alvo?: string, alvoId?: string) {
  await c.db.from("h2_registro").insert({ cliente: c.cliente, bloco, resumo: resumo.slice(0, 200), alvo: alvo ?? null, alvo_id: alvoId ?? null });
}

async function chamar(c: Ctx, nome: string, a: Json) {
  switch (nome) {
    case "ver_casas":
      return texto(c.casas.length === 1 ? `Uma casa: "${c.casas[0].name}".` : `Casas: ${c.casas.map(x => `"${x.name}"`).join(", ")}. Pergunte em qual mexer.`);
    case "ver_dia": {
      const dia = lerDia(a.dia, c.hoje);
      if (!dia) return texto("Dia no formato AAAA-MM-DD.", true);
      const [t, e, s] = await Promise.all([
        c.db.from("tasks").select("id,title,due_date,due_time,private,recurrence_days").eq("household_id", c.casa).eq("status", "open").lte("due_date", dia).limit(200),
        // o do dia, o de vários dias que passa por ele e o anual (mesma regra do app: compromissoHoje)
        c.db.from("events").select("id,title,on_day,end_day,yearly,at_time,end_time,place").eq("household_id", c.casa).lte("on_day", dia)
          .or(`yearly.eq.true,on_day.eq.${dia},end_day.gte.${dia}`).limit(500),
        c.db.from("shopping_items").select("title,quantity").eq("household_id", c.casa).eq("checked", false).limit(200),
      ]);
      if (t.error || e.error || s.error) return texto("Não deu para ler o dia agora. Tente de novo.", true);
      return texto(textoDoDia(dia, t.data, e.data.filter(x => compromissoNoDia(x, dia)), s.data));
    }
    case "criar_tarefa": {
      const n = lerNovaTarefa(a, c.hoje);
      if ("erro" in n) return texto(n.erro, true);
      const { data, error } = await c.db.from("tasks").insert(linhaTarefa(n, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou a tarefa.", true);
      await registrar(c, nome, `Criou a tarefa "${n.titulo}" para ${dm(n.dia)}`, "tasks", data.id);
      return texto(`Tarefa criada: "${n.titulo}" em ${dm(n.dia)}${n.hora ? " às " + n.hora : ""}${n.soMinha ? " (só sua)" : ""}. id ${data.id}`);
    }
    case "concluir_tarefa": {
      const id = lerId(a.tarefa_id);
      if (!id) return texto("tarefa_id inválido: pegue o id em ver_dia.", true);
      const { data: t } = await c.db.from("tasks").select("id,title,status").eq("id", id).maybeSingle();
      if (!t) return texto("Tarefa não encontrada.", true);
      if (t.status !== "open") return texto(`"${t.title}" já estava feita.`);
      const { error } = await c.db.rpc("complete_task", { p_task_id: id, p_today: c.hoje, p_done_at: new Date().toISOString() });
      if (error) return texto("O Homya recusou concluir a tarefa.", true);
      await registrar(c, nome, `Concluiu "${t.title}"`, "tasks", id);
      return texto(`Feito: "${t.title}".`);
    }
    case "criar_compromisso": {
      const n = lerNovoCompromisso(a);
      if ("erro" in n) return texto(n.erro, true);
      const { data, error } = await c.db.from("events").insert(linhaCompromisso(n, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou o compromisso.", true);
      await registrar(c, nome, `Marcou "${n.titulo}" em ${dm(n.dia)}`, "events", data.id);
      return texto(`Compromisso marcado: "${n.titulo}" em ${dm(n.dia)}${n.hora ? " às " + n.hora : ""}.`);
    }
    case "adicionar_compras": {
      const { data: lista, error: eL } = await c.db.from("shopping_items").select("title").eq("household_id", c.casa).eq("checked", false).limit(500);
      if (eL) return texto("Não deu para ler a lista agora.", true);
      const r = lerCompras(a, lista.map(x => x.title));
      if ("erro" in r) return texto(r.erro, true);
      if (r.novos.length) {
        const { error } = await c.db.from("shopping_items").insert(r.novos.map(i => linhaCompra(i, c.casa, c.eu)));
        if (error) return texto("O Homya recusou os itens.", true);
        await registrar(c, nome, `Pôs na lista: ${r.novos.map(i => i.nome).join(", ")}`, "shopping_items");
      }
      return texto(
        (r.novos.length ? `Na lista: ${r.novos.map(i => i.nome).join(", ")}.` : "Nada novo para pôr.") +
          (r.repetidos.length ? ` Já estavam: ${r.repetidos.join(", ")}.` : ""),
      );
    }
    case "anotar": {
      const t = typeof a.texto === "string" ? a.texto.trim() : "";
      if (!t || t.length > 2000) return texto("Mande um texto de até 2000 letras.", true);
      const { data, error } = await c.db.from("notes").insert(linhaNota(t, c.casa, c.eu)).select("id").single();
      if (error) return texto("O Homya recusou a anotação.", true);
      await registrar(c, nome, `Anotou: ${t.slice(0, 80)}`, "notes", data.id);
      return texto("Anotado (só você vê).");
    }
    case "ver_contas": {
      const mes = lerMes(a.mes, c.hoje);
      if (!mes) return texto("Mês no formato AAAA-MM.", true);
      const [b, p] = await Promise.all([
        c.db.from("bills").select("id,title,amount,due_day,variable,currency,recurring,month,active,installments,start_month,created_at,yearly").eq("household_id", c.casa).limit(500),
        c.db.from("bill_payments").select("bill_id,amount,paid,month").eq("household_id", c.casa).eq("month", mes).limit(500),
      ]);
      if (b.error || p.error) return texto("Não deu para ler as contas agora.", true);
      // a vigência é a mesma do app (contaNoMes): parcelas, anual, início e a inativa que tem pagamento no mês
      const doMes = b.data.filter(x => contaValeNoMes(x, mes, p.data));
      return texto(textoDasContas(mes, doMes, p.data));
    }
  }
  return texto("Bloco desconhecido.", true);
}

Deno.serve(async req => {
  const caminho = new URL(req.url).pathname.replace(/^.*?\/homya-mcp/, "") || "/";
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const base = baseDo(req);

  // Descoberta (RFC 9728): diz à IA onde fazer o login. Pública.
  if (req.method === "GET" && caminho.startsWith("/.well-known/oauth-protected-resource")) {
    return resp({
      resource: base,
      authorization_servers: [`${URL_}/auth/v1`],
      bearer_methods_supported: ["header"],
      scopes_supported: ["openid", "email"],
      resource_name: "Homya",
      resource_documentation: "https://homya.app/conectar-ia.html",
    });
  }
  if (req.method === "GET" || req.method === "DELETE") return resp({ error: "sem sessão: use POST" }, 405, { Allow: "POST" });
  if (req.method !== "POST") return resp({ error: "método" }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return semLogin("sem login", base);
  const db = createClient(URL_, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u } = await db.auth.getUser(token);
  const user = u?.user;
  if (!user) return semLogin("login vencido", base);
  if (user.app_metadata?.homya_2 !== true) return resp({ error: "O Homya 2 ainda não está liberado para esta conta." }, 403); // nunca user_metadata

  let msg: Json;
  try { msg = await req.json(); } catch { return falha(null, -32700, "JSON inválido"); }
  if (Array.isArray(msg)) return falha(null, -32600, "lote não suportado");
  const { id, method, params } = msg as { id?: unknown; method?: string; params?: Json };
  if (typeof method !== "string") return falha(id, -32600, "pedido inválido");
  if (id === undefined) return new Response(null, { status: 202, headers: CORS }); // notificação (ex.: notifications/initialized)

  if (method === "initialize") {
    const pedida = typeof params?.protocolVersion === "string" ? params.protocolVersion : VERSOES[0];
    return ok(id, {
      protocolVersion: VERSOES.includes(pedida) ? pedida : VERSOES[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "homya", title: "Homya", version: "0.1.0" },
      instructions:
        "Homya organiza o dia da pessoa e da casa: tarefas, compromissos, lista de compras, anotações e contas. Comece por ver_dia. " +
        "Crie as coisas como 'só minha' a menos que a pessoa peça para a casa ver. Confirme com a pessoa antes de concluir tarefas em nome dela. Responda em português.",
    });
  }
  if (method === "ping") return ok(id, {});
  if (method === "tools/list") return ok(id, { tools: FERRAMENTAS });
  if (method !== "tools/call") return falha(id, -32601, "método desconhecido");

  const nome = typeof params?.name === "string" ? params.name : "";
  if (!NOMES.has(nome)) return falha(id, -32602, "bloco desconhecido");
  const args = (typeof params?.arguments === "object" && params.arguments !== null ? params.arguments : {}) as Json;

  // a casa: a única, ou a que a IA nomeou (com duas ou mais, nunca adivinha). O banco decide a casa pelo cabeçalho x-casa, como no app.
  const { data: lidas, error: eCasas } = await db.rpc("my_households");
  if (eCasas) return ok(id, texto("Não deu para ler as casas agora. Tente de novo.", true));
  const casas = (lidas ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }));
  if (nome === "ver_casas") return ok(id, await chamar({ db, eu: user.id, casa: "", casas, hoje: "", cliente: "" }, nome, args));
  const casa = escolherCasa(casas, args.casa);
  if ("erro" in casa) return ok(id, texto(casa.erro, true));
  const naCasa = createClient(URL_, ANON, { global: { headers: { Authorization: auth, "x-casa": casa.id } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: h } = await naCasa.from("households").select("tz").eq("id", casa.id).maybeSingle();
  try {
    return ok(id, await chamar({ db: naCasa, eu: user.id, casa: casa.id, casas, hoje: hojeNoFuso(h?.tz), cliente: clienteDo(token) }, nome, args));
  } catch {
    return ok(id, texto("Algo falhou no Homya. Tente de novo em instantes.", true));
  }
});
