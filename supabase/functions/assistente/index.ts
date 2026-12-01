// Homya 2.0 — Edge Function "assistente": transforma o pedido em texto numa intenção tipada (ADR 0006). NÃO lê nem grava os
// módulos do app: quem calcula o plano é o app (planejador determinístico) e quem grava é a fila do app, com o RLS de sempre.
// Corpo: { texto, hoje: "AAAA-MM-DD", agora: "HH:MM", itens?: [{ ref: "r1", titulo, origem }], memoria?: [{ chave, valor }] }
//     → { pedido: { versao: 1, intencoes: [...] }, fonte: "ia" | "simulado" } ou { error, motivo }
// Regras: só quem tem a flag app_metadata.homya_assistente (lida no servidor); teto de custo mensal global e por pessoa reservado
// antes de chamar a IA; o texto do pedido nunca vai para log nem para o banco; a IA recebe só o necessário, sem nome, e-mail ou ids reais.
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { lerRespostaIA, type Pedido } from "./contrato.ts";
import { interpretarLocal, pedidoSemIA } from "./simulado.ts";
import { ESQUEMA, instrucoes, custoMicro, contextoParaIA, GEMINI_MODELO, corpoGemini, normalizarGemini, tetoMicro, ehConsultaConsumo } from "./ia.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PROVEDOR = Deno.env.get("ASSISTENTE_PROVEDOR") ?? "local";
const CHAVE = PROVEDOR === "gemini" ? Deno.env.get("GEMINI_API_KEY") ?? "" : PROVEDOR === "anthropic" ? Deno.env.get("ANTHROPIC_API_KEY") ?? "" : "";
const MODELO = Deno.env.get("ASSISTENTE_MODELO") ?? (PROVEDOR === "gemini" ? GEMINI_MODELO : "claude-opus-5-5");
const GEMINI_AUTORIZADO = PROVEDOR === "gemini" && MODELO === GEMINI_MODELO && Deno.env.get("ASSISTENTE_GEMINI_PAGO") === "sim";
const TETO_GLOBAL = tetoMicro(Deno.env.get("ASSISTENTE_TETO_GLOBAL_MICRO")); // US$ 5/mês global (Marcel, 30/11)
const TETO_PESSOA = Math.min(TETO_GLOBAL, tetoMicro(Deno.env.get("ASSISTENTE_TETO_PESSOA_MICRO")));
const MAX_SAIDA = 1500; // tokens: a intenção é curta
const RESERVA = 60_000; // microdólares reservados por pedido antes de saber o custo real (folga sobre o pior caso esperado)
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });

type Item = { ref: string; titulo: string; origem: string };
type Corpo = { texto: string; hoje: string; agora: string; itens: Item[]; memoria: { chave: string; valor: string }[] };

function lerCorpo(b: unknown): Corpo | null {
  if (typeof b !== "object" || b === null) return null;
  const o = b as Record<string, unknown>;
  if (typeof o.texto !== "string" || !o.texto.trim() || o.texto.length > 500) return null;
  if (typeof o.hoje !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.hoje)) return null;
  if (typeof o.agora !== "string" || !/^\d{2}:\d{2}$/.test(o.agora)) return null;
  const itens = Array.isArray(o.itens) ? o.itens : [];
  const memoria = Array.isArray(o.memoria) ? o.memoria : [];
  if (itens.length > 40 || memoria.length > 20) return null;
  const okItem = (i: unknown): i is Item => typeof i === "object" && i !== null && /^r\d{1,3}$/.test(String((i as Item).ref)) &&
    typeof (i as Item).titulo === "string" && (i as Item).titulo.length <= 80 && ["tarefa", "atividade", "compromisso", "compra", "plano"].includes((i as Item).origem);
  const okMem = (m: unknown) => typeof m === "object" && m !== null && typeof (m as { chave: unknown }).chave === "string" &&
    typeof (m as { valor: unknown }).valor === "string" && (m as { chave: string }).chave.length <= 60 && (m as { valor: string }).valor.length <= 280;
  if (!itens.every(okItem) || !memoria.every(okMem)) return null;
  return { texto: o.texto.trim(), hoje: o.hoje, agora: o.agora, itens: itens as Item[], memoria: memoria as Corpo["memoria"] };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "método" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  const pessoa = createClient(URL_, ANON, { global: { headers: { Authorization: auth } } });
  const { data: u } = await pessoa.auth.getUser();
  const user = u?.user;
  if (!user) return json({ error: "sem login" }, 401);
  if (user.app_metadata?.homya_assistente !== true) return json({ error: "indisponível" }, 403); // nunca user_metadata

  let bruto: unknown = null;
  try { bruto = await req.json(); } catch { /* corpo inválido */ }
  // Consulta só do titular autenticado, sem chamada ao modelo nem reserva.
  if (ehConsultaConsumo(bruto)) {
    const admin = createClient(URL_, SERVICE);
    const { data, error } = await admin.rpc("assistente_ia_consumo", { p_owner: user.id });
    if (error || !data || typeof data !== "object" || Array.isArray(data))
      return json({ error: "consumo indisponível" }, 503);
    return json({ consumo: { ...data, tetoMicro: TETO_PESSOA } });
  }
  const corpo = lerCorpo(bruto);
  if (!corpo) return json({ error: "pedido inválido" }, 400);

  const local = pedidoSemIA(corpo.texto, corpo.hoje, corpo.itens);
  if (local) return json({ pedido: local, fonte: "simulado" }); // antes de reservar orçamento ou chamar o provedor
  if ((bruto as Record<string, unknown>).usarIA !== true || !CHAVE || !GEMINI_AUTORIZADO) return json({ pedido: interpretarLocal(corpo.texto, corpo.hoje, corpo.itens), fonte: "simulado" });

  const corpoIA = JSON.stringify(corpoGemini(contextoParaIA(corpo), MAX_SAIDA));
  if (new TextEncoder().encode(corpoIA).length > 24_000) return json({ pedido: interpretarLocal(corpo.texto, corpo.hoje, corpo.itens), fonte: "simulado", motivo: "contexto" });
  const admin = createClient(URL_, SERVICE);
  const { data: reserva, error: eRes } = await admin.rpc("assistente_ia_reservar", {
    p_owner: user.id, p_maximo: RESERVA, p_teto_global: TETO_GLOBAL, p_teto_pessoa: TETO_PESSOA, p_modelo: MODELO,
  });
  if (eRes) return json({ error: "indisponível", motivo: "custo" }, 503);
  if (reserva === null) return json({ pedido: interpretarLocal(corpo.texto, corpo.hoje, corpo.itens), fonte: "simulado", motivo: "limite" });

  const inicio = Date.now();
  let resultado: "ok" | "invalida" | "falha" = "falha", tin = 0, tout = 0, pedido: Pedido | null = null;
  let recibo = false;
  try {
    if (PROVEDOR === "gemini") {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODELO}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": CHAVE },
        body: corpoIA, signal: AbortSignal.timeout(20_000),
      });
      if (!r.ok) throw new Error("falha do provedor");
      const n = normalizarGemini(await r.json());
      tin = n.entrada; tout = n.saida; recibo = n.recibo;
      pedido = recibo && n.texto ? lerRespostaIA(n.texto) : null;
      resultado = pedido ? "ok" : "invalida";
    } else {
    const cliente = new Anthropic({ apiKey: CHAVE, timeout: 20_000, maxRetries: 1 });
    // fallbacks "default": se o modelo recusar por política, a própria API tenta outro modelo na mesma chamada
    const r = await cliente.beta.messages.create({
      model: MODELO,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      max_tokens: MAX_SAIDA,
      output_config: { effort: "low", format: { type: "json_schema", schema: ESQUEMA } },
      system: instrucoes(),
      messages: [{ role: "user", content: JSON.stringify(contextoParaIA(corpo)) }],
    });
    tin = r.usage.input_tokens; tout = r.usage.output_tokens; recibo = tin > 0 || tout > 0;
    if (r.stop_reason === "end_turn") {
      const bloco = r.content.find(b => b.type === "text");
      pedido = bloco && bloco.type === "text" ? lerRespostaIA(bloco.text) : null;
      resultado = pedido ? "ok" : "invalida";
    } else resultado = "invalida";
    }
  } catch (e) {
    console.error("assistente: falha da IA", e instanceof Anthropic.APIError ? e.status : "rede"); // nunca o texto do pedido
  }
  await admin.rpc("assistente_ia_reconciliar", {
    p_id: reserva, p_tokens_in: tin, p_tokens_out: tout, p_custo: recibo ? custoMicro(MODELO, tin, tout) : RESERVA,
    p_latencia: Date.now() - inicio, p_resultado: resultado,
  });
  if (pedido) return json({ pedido, fonte: "ia" });
  return json({ pedido: interpretarLocal(corpo.texto, corpo.hoje, corpo.itens), fonte: "simulado", motivo: resultado });
});
