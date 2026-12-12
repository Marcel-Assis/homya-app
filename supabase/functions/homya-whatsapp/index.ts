// Edge Function "homya-whatsapp" — piloto privado da Mya por texto na WhatsApp Cloud API oficial (12/12/2026, PR do piloto).
// Um número só, do Homya, atende as pessoas; sem BSP, sem WhatsApp Web, sem empresas terceiras. verify_jwt = false porque a Meta
// não manda o JWT do Supabase: o POST da Meta é conferido pela assinatura (X-Hub-Signature-256) e as rotas do app pelo login da pessoa.
// Rotas:  GET  /webhook          verificação da Meta (hub.mode, hub.verify_token, hub.challenge)
//         POST /webhook          mensagens e status (assinados); guarda na fila, responde 200 e processa em segundo plano
//         GET  /oauth/retorno    volta da tela de permissão (autorização delegada) e cria o vínculo
//         POST /app              o app (Sua Mya › WhatsApp): criar código, ver estado, confirmar, listar, desconectar, casa de sempre
// Onde a service_role entra: só no livro de custo da IA (como a rota /chat) e nas funções wa_* (as tabelas do próprio webhook, sem
// dado da casa, com o que é sensível no cofre). Ler e gravar o Homya da pessoa: só com o token delegado dela (RLS).
// Desligar rápido: HOMYA_WA_LIGADO diferente de "sim" (o webhook aceita e descarta; o app mostra "pausado").
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import type { ChamarIa } from "../homya-mcp/chat.ts";
import { chamar } from "../homya-mcp/executar.ts";
import { aplicarUma } from "../homya-mcp/aplicar.ts";
import { armazemDoBanco } from "./armazem.ts";
import { delegacaoOAuth } from "./delegacao.ts";
import { motorReal } from "./motor.ts";
import { processarFila, receberWebhook, type Deps } from "./conversa.ts";
import { verificacao, type Json } from "./meta.ts";
import { abrirCofre } from "./seguranca.ts";
import { confirmarConexao, criarConexao, desconectarPeloApp, escolherPadraoPeloApp, estadoDaConexao, minhasConexoes, retornoDaPermissao, type DepsConexao } from "./conexao.ts";

const env = (k: string, padrao = "") => Deno.env.get(k) ?? padrao;
const URL_ = env("SUPABASE_URL"), ANON = env("SUPABASE_ANON_KEY");
const BASE = `${URL_}/functions/v1/homya-whatsapp`;
const LIGADO = env("HOMYA_WA_LIGADO") === "sim";
const SIMULAR = env("HOMYA_WA_SIMULAR") === "sim"; // não chama a Meta: só conta o envio (para testar sem número real)
const GRAPH = env("HOMYA_WA_GRAPH_VERSAO", "v24.0");
const VOLTA_APP = env("HOMYA_WA_VOLTA", "https://homya.app/eu/mya");
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });
const log = (e: string) => console.log(`homya-whatsapp ${e}`); // só códigos de evento

const admin = () => createClient(URL_, env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
const daPessoa = (token: string, casa?: string) =>
  createClient(URL_, ANON, { global: { headers: { Authorization: `Bearer ${token}`, ...(casa ? { "x-casa": casa } : {}) } }, auth: { persistSession: false, autoRefreshToken: false } });

async function enviarMeta(corpo: Json): Promise<boolean> {
  if (SIMULAR) { log("wa.envio_simulado"); return true; }
  const r = await fetch(`https://graph.facebook.com/${GRAPH}/${env("HOMYA_WA_NUMERO_ID")}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${env("HOMYA_WA_TOKEN")}`, "Content-Type": "application/json" }, body: JSON.stringify(corpo),
  }).catch(() => null);
  if (!r) return false;
  if (!r.ok) {
    const e = await r.json().catch(() => null) as { error?: { code?: number } } | null;
    log(`wa.meta_recusou:${r.status}:${e?.error?.code ?? "?"}`); // 131047 = fora da janela; 130429 = limite de envio
  }
  return r.ok;
}

let deps: (Deps & DepsConexao) | null = null;
async function montar(): Promise<Deps & DepsConexao> {
  if (deps) return deps;
  const chave = env("HOMYA_CHAT_ANTHROPIC_KEY");
  const cliente = chave ? new Anthropic({ apiKey: chave, timeout: 30_000, maxRetries: 1 }) : null;
  const ia: ChamarIa | null = cliente
    ? async p => await cliente.messages.create({
      model: env("HOMYA_CHAT_MODELO", "claude-haiku-5-5"), max_tokens: 4000, output_config: { effort: "medium" },
      system: p.system as Anthropic.TextBlockParam[], messages: p.messages as Anthropic.MessageParam[], tools: p.tools as Anthropic.ToolUnion[],
    } as Anthropic.MessageCreateParamsNonStreaming) as unknown as Awaited<ReturnType<ChamarIa>>
    : null;
  const sr = admin();
  deps = {
    armazem: armazemDoBanco((fn, a) => sr.rpc(fn, a) as unknown as Promise<{ data: unknown; error: { message: string } | null }>),
    motor: motorReal({
      chamar: chamar as never, aplicarUma: aplicarUma as never, cliente: daPessoa, livro: (fn, a) => sr.rpc(fn, a) as unknown as Promise<{ data: unknown; error: unknown }>, ia,
      modelo: env("HOMYA_CHAT_MODELO", "claude-haiku-5-5"), tetoGlobal: Number(env("HOMYA_CHAT_TETO_GLOBAL_MICRO", "4000000")),
    }),
    delegacao: delegacaoOAuth({ url: URL_, anon: ANON, clienteId: env("HOMYA_WA_OAUTH_CLIENTE_ID"), clienteSegredo: env("HOMYA_WA_OAUTH_CLIENTE_SEGREDO"), retorno: `${BASE}/oauth/retorno` }),
    cofre: await abrirCofre(env("HOMYA_WA_COFRE")),
    pimenta: env("HOMYA_WA_PIMENTA"),
    numeroDoHomya: env("HOMYA_WA_NUMERO"),
    enviar: enviarMeta,
    agora: () => new Date(),
    log,
  };
  return deps;
}

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
const emSegundoPlano = (p: Promise<unknown>) => (typeof EdgeRuntime !== "undefined" ? EdgeRuntime.waitUntil(p) : void p);

async function rotaApp(req: Request): Promise<Response> {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return json({ error: "sem login" }, 401);
  const d = await montar();
  const s = await d.motor.sessao(token); // a sessão do app da pessoa, conferida no Auth
  if (!s) return json({ error: "login vencido" }, 401);
  if (!s.homya2) return json({ error: "piloto" }, 403);
  if (!LIGADO) return json({ error: "pausado" }, 503);
  let c: Json;
  try { c = await req.json(); } catch { return json({ error: "pedido inválido" }, 400); }
  const id = typeof c.id === "string" && /^[0-9a-f-]{36}$/.test(c.id) ? c.id : "";
  switch (c.acao) {
    case "criar": {
      const r = await criarConexao(d, s.user);
      return "erro" in r ? json({ error: r.erro }, r.erro === "limite" ? 429 : 503) : json(r);
    }
    case "estado": { const r = id ? await estadoDaConexao(d, s.user, id) : null; return r ? json(r) : json({ error: "não achado" }, 404); }
    case "confirmar": { const r = id ? await confirmarConexao(d, s.user, id) : null; return r ? json(r) : json({ error: "ainda não chegou" }, 409); }
    case "listar": return json({ conexoes: await minhasConexoes(d, s.user) });
    case "desconectar": return json({ ok: id ? await desconectarPeloApp(d, s.user, id) : false });
    case "padrao": {
      const casas = await d.motor.casas(token);
      return json({ ok: id && typeof c.casa === "string" && casas ? await escolherPadraoPeloApp(d, s.user, id, c.casa, casas) : false });
    }
    default: return json({ error: "ação desconhecida" }, 400);
  }
}

Deno.serve(async req => {
  const url = new URL(req.url);
  const caminho = url.pathname.replace(/^.*?\/homya-whatsapp/, "") || "/";
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  if (caminho === "/webhook" && req.method === "GET") {
    const v = verificacao(url.searchParams, env("HOMYA_WA_VERIFY_TOKEN"));
    return new Response(v.corpo, { status: v.status, headers: { "Content-Type": "text/plain" } });
  }
  if (caminho === "/webhook" && req.method === "POST") {
    const tamanho = Number(req.headers.get("content-length") ?? 0);
    if (tamanho > 3_000_000) return new Response("grande", { status: 413 });
    const bytes = new Uint8Array(await req.arrayBuffer()); // os bytes originais: a assinatura é sobre eles
    const d = await montar();
    const r = await receberWebhook(d, { segredoDoApp: env("HOMYA_WA_APP_SECRET"), waba: env("HOMYA_WA_WABA_ID"), numeroId: env("HOMYA_WA_NUMERO_ID"), ligado: LIGADO }, bytes, req.headers.get("x-hub-signature-256"));
    // já está guardado na fila: responde 200 agora e trata depois (as filas deste lote e, de quebra, pendentes antigas)
    if (r.status === 200 && LIGADO) emSegundoPlano((async () => { for (const f of r.filas) await processarFila(d, f); await processarFila(d, undefined, 3); })().catch(() => log("wa.fila_falhou")));
    return new Response(r.status === 200 ? "ok" : "recusado", { status: r.status });
  }
  if (caminho === "/oauth/retorno" && req.method === "GET") {
    const r = LIGADO ? await retornoDaPermissao(await montar(), url.searchParams.get("code"), url.searchParams.get("state")) : "erro";
    return new Response(null, { status: 302, headers: { Location: `${VOLTA_APP}?whatsapp=${r}` } });
  }
  if (caminho === "/app" && req.method === "POST") return await rotaApp(req);
  return new Response("não achado", { status: 404 });
});
