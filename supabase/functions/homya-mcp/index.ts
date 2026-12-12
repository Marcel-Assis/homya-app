// Homya 2 — Edge Function "homya-mcp": o Homya como conector MCP. A pessoa conecta a própria IA (Claude, ChatGPT, Gemini...)
// e essa IA usa os blocos de blocos.ts para ler e mudar o Homya dela. Transporte: MCP "Streamable HTTP" sem estado (só POST com
// JSON-RPC, resposta em JSON). Login: OAuth 2.1 do próprio Supabase Auth (o servidor de autorização é .../auth/v1; a tela de
// consentimento é homya.app/oauth/consent). verify_jwt = false porque a descoberta (.well-known) precisa responder sem login;
// todo o resto exige o token, conferido no Auth a cada chamada.
// Regras: só quem tem app_metadata.homya_2 (o admin liga); cada leitura e gravação usa o token da PESSOA, então o RLS de sempre
// vale; cada gravação vai para public.h2_registro (o que a IA fez, sem o texto da conversa). A service_role só aparece na rota /chat,
// e só para o livro de custo da IA (nunca para ler ou mudar o Homya). A rota /chat é o chat dentro do app (chat.ts).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  FERRAMENTAS, NOMES, lerAnotarTreino, chaveDoProduto, MODO_DIVISAO_DE, escolherCasa, hojeNoFuso, TIPOS_DE_GASTO, lerCompras, acharPorNome, lerOutraLista, nomeDaOutraLista, grupoDoRemedio, remediosDe, COMBUSTIVEIS, viraDeAntes, type CfgRotinaCheia, type OutroLido, type HorarioLido, lerId, lerMes, lerLembrar, lerTirar, pausaAteDe, voltaDoPlano, treinosDoCfg, refeicoesDoCfg, agendaDoTreino, agendaJaEmTarefas, type TarefaDaAgenda, type Json, type PlanoDinheiro, type Verba,
} from "./blocos.ts";
import { chamar, texto, type Ctx } from "./executar.ts";
import { aplicarUma, propostaValida, type Desfazer } from "./aplicar.ts";
import Anthropic from "npm:@anthropic-ai/sdk";
import { MAX_SAIDA, SISTEMA_SUGESTOES, lerResumo, lerSugestoes } from "./sugestoes.ts";
import { MAX_PROPOSTAS, PEDIDOS_EU, PEDIDOS_GRATIS, PEDIDOS_PLUS, PEDIDOS_TESTE, pedidosDaResposta, aplicavelNoServidor, avisoDeLimite, blocoDeContexto, conversar, jeitoDeFalar, lerRecentes, custoMicro, lerConversa, resumoDaProposta, type ChamarIa, type Cota } from "./chat.ts";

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
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info, mcp-protocol-version, mcp-session-id",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Expose-Headers": "WWW-Authenticate",
};
const resp = (b: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(b === null ? null : JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS, ...extra } });
const ok = (id: unknown, result: unknown) => resp({ jsonrpc: "2.0", id, result });
const falha = (id: unknown, code: number, message: string) => resp({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const semLogin = (motivo: string, base: string) =>
  resp({ error: motivo }, 401, { "WWW-Authenticate": `Bearer resource_metadata="${metadadoDe(base)}"` });

/** O client_id do OAuth está no próprio token (o Auth já conferiu a assinatura em getUser). */
function clienteDo(token: string): string {
  try {
    const p = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof p.client_id === "string" && p.client_id ? p.client_id.slice(0, 80) : "sessao";
  } catch { return "sessao"; }
}


/* ---------- o chat dentro do app (rota /chat, chat.ts): os mesmos blocos, com a IA paga pelo Homya ----------
   Só aqui entra a service_role, e só para o livro de custo (private.ai_usage, v190: reserva antes de chamar a IA, acerta depois).
   Ler e mudar o Homya seguem com o token da pessoa (RLS). A conversa não é gravada em lugar nenhum. */
const CHAVE_IA = Deno.env.get("HOMYA_CHAT_ANTHROPIC_KEY") ?? ""; // nome próprio: o assistente congelado (ANTHROPIC_API_KEY) segue sem IA
const MODELO_CHAT = Deno.env.get("HOMYA_CHAT_MODELO") ?? "claude-haiku-5-5"; // Gus, 03/12: Haiku no dia a dia
// teto geral do mês, somando todo mundo (Gus 04/12, DEC-M-031): US$ 4 dos US$ 5 de crédito; a IA pausa antes de passar
const TETO_GLOBAL = Number(Deno.env.get("HOMYA_CHAT_TETO_GLOBAL_MICRO") ?? 4_000_000);
const RESERVA_CHAT = 100_000; // microdólares reservados por mensagem (pior caso do Haiku: 6 voltas cheias, pensando alto, contexto maior e as 2 buscas na web)
const CLIENTE_CHAT = "homya-chat";

async function rotaChat(req: Request, db: SupabaseClient, auth: string, eu: string): Promise<Response> {
  let corpo: Json;
  try { corpo = await req.json(); } catch { return resp({ error: "pedido inválido" }, 400); }
  // quanto a pessoa já usou dos pedidos do mês (Gus 04/12, v196): só lê, não gasta pedido; o app mostra embaixo do campo
  if (corpo.uso === true) {
    const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.rpc("assistente_ia_uso", { p_owner: eu, p_gratis: PEDIDOS_GRATIS, p_plus: PEDIDOS_PLUS, p_teste: PEDIDOS_TESTE, p_eu: PEDIDOS_EU });
    return error || !data ? resp({ error: "sem uso agora" }, 503) : resp({ uso: data });
  }

  const { data: lidas, error: eCasas } = await db.rpc("my_households");
  if (eCasas) return resp({ error: "Não deu para ler as casas agora." }, 503);
  const casas = (lidas ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }));
  const casa = escolherCasa(casas, typeof corpo.casa === "string" ? corpo.casa : casas.length > 1 ? casas[0].id : undefined);
  if ("erro" in casa) return resp({ error: casa.erro }, 400);
  const naCasa = createClient(URL_, ANON, { global: { headers: { Authorization: auth, "x-casa": casa.id } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: h } = await naCasa.from("households").select("tz").eq("id", casa.id).maybeSingle();
  const tz = h?.tz || "America/Sao_Paulo";
  const c: Ctx = { db: naCasa, eu, casa: casa.id, casas, hoje: hojeNoFuso(tz), tz, cliente: CLIENTE_CHAT };

  // a pessoa tocou em "Aplicar" (ou em "Desfazer", que é aplicar o caminho de volta); o pacote manda a lista inteira de uma vez
  if (Array.isArray(corpo.aplicar)) {
    const lote = corpo.aplicar as unknown[];
    if (!lote.length || lote.length > MAX_PROPOSTAS || !lote.every(propostaValida)) return resp({ error: "proposta inválida" }, 400);
    const resultados: { ok: boolean; texto: string; desfazer: Desfazer }[] = [];
    // em ordem, uma de cada vez: o desfazer de cada uma depende do que existia logo antes dela. Na primeira falha, para: duas
    // mudanças no mesmo campo (um limite de 100 para 200 e depois para 300) só voltam certo na ordem, então o resto espera
    for (const item of lote as { bloco: string; args: Json }[]) {
      const r = resultados.some(x => !x.ok)
        ? { ok: false, texto: "Ficou para depois: uma mudança antes desta não deu.", desfazer: null }
        : await aplicarUma(c, item.bloco, item.args);
      resultados.push(r);
    }
    return resp({ resultados });
  }
  if (typeof corpo.aplicar === "object" && corpo.aplicar !== null) {
    if (!propostaValida(corpo.aplicar)) return resp({ error: "proposta inválida" }, 400);
    const { bloco, args } = corpo.aplicar as { bloco: string; args: Json };
    return resp(await aplicarUma(c, bloco, args));
  }

  // as sugestões das Análises (Gus 06/12/2026, sugestoes.ts): o mês ou o ano já somado pelo app; 1 pedido da cota, sem ferramentas
  if (corpo.avaliar !== undefined) {
    const resumo = lerResumo(corpo.avaliar);
    if (!resumo) return resp({ error: "resumo inválido" }, 400);
    if (!CHAVE_IA) return resp({ error: "sem chave da IA" }, 503);
    const adminS = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: cotaS, error: eS } = await adminS.rpc("assistente_ia_reservar_pedido", {
      p_owner: eu, p_maximo: RESERVA_CHAT, p_teto_global: TETO_GLOBAL, p_gratis: PEDIDOS_GRATIS, p_plus: PEDIDOS_PLUS, p_modelo: MODELO_CHAT, p_teste: PEDIDOS_TESTE, p_eu: PEDIDOS_EU,
    });
    if (eS || !cotaS) return resp({ error: "A Mya está fora do ar agora." }, 503);
    const cs = cotaS as Cota;
    const usoS = { usados: cs.usados, limite: cs.limite, plus: cs.plus };
    if (cs.id === null) return resp({ limite: true, texto: avisoDeLimite(cs), ...(cs.motivo === "pessoa" ? { uso: usoS } : {}) });
    const inicioS = Date.now();
    let tinS = 0, toutS = 0, resultadoS = "falha";
    try {
      const r = await new Anthropic({ apiKey: CHAVE_IA, timeout: 30_000, maxRetries: 1 }).messages.create({
        // effort baixo como no chat: sem ele o modelo pensa antes e o limite de saída acabava sem texto (06/12: 502 no iPhone do Gus)
        model: MODELO_CHAT, max_tokens: MAX_SAIDA, output_config: { effort: "low" }, system: SISTEMA_SUGESTOES, messages: [{ role: "user", content: JSON.stringify(resumo) }],
      } as Anthropic.MessageCreateParamsNonStreaming);
      tinS = r.usage.input_tokens; toutS = r.usage.output_tokens;
      const txt = r.content.map(b => (b.type === "text" ? b.text : "")).join("");
      const sug = lerSugestoes(txt);
      resultadoS = sug ? "ok" : "invalida";
      if (!sug) console.error("homya-sugestoes: resposta sem sugestões", r.stop_reason, r.content.map(b => b.type).join(","), txt.length);
      return sug ? resp({ avaliacao: sug, uso: usoS }) : resp({ error: "resposta inválida" }, 502);
    } catch (e) {
      console.error("homya-sugestoes: falha da IA", e instanceof Anthropic.APIError ? `${e.status} ${e.message.slice(0, 160)}` : "rede");
      return resp({ error: "A Mya não respondeu agora." }, 503);
    } finally {
      await adminS.rpc("assistente_ia_reconciliar", {
        p_id: cs.id, p_tokens_in: tinS, p_tokens_out: toutS, p_custo: tinS || toutS ? custoMicro(MODELO_CHAT, tinS, toutS, 0) : resultadoS === "falha" ? RESERVA_CHAT : 0,
        p_latencia: Date.now() - inicioS, p_resultado: resultadoS,
      });
    }
  }

  const mensagens = lerConversa(corpo.mensagens);
  const recentes = lerRecentes(corpo.recentes); // as últimas conversas, guardadas no aparelho: só para a IA não começar do zero
  const agora = typeof corpo.agora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(corpo.agora) ? corpo.agora : "";
  if (!mensagens) return resp({ error: "conversa inválida" }, 400);
  if (!CHAVE_IA) return resp({ texto: "A Mya ainda não está ligada. Assim que ela for configurada, eu respondo por aqui.", propostas: [], fonte: "sem_chave" });

  const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  // a cota de pedidos (v200): Grátis 0, teste grátis 10 em 7 dias, Plus 300 no mês da casa, mais o pacote extra; e o teto geral em custo
  const { data: cota, error: eRes } = await admin.rpc("assistente_ia_reservar_pedido", {
    p_owner: eu, p_maximo: RESERVA_CHAT, p_teto_global: TETO_GLOBAL, p_gratis: PEDIDOS_GRATIS, p_plus: PEDIDOS_PLUS, p_modelo: MODELO_CHAT, p_teste: PEDIDOS_TESTE, p_eu: PEDIDOS_EU,
  });
  if (eRes || !cota) return resp({ error: "O chat está fora do ar agora." }, 503);
  const reserva = (cota as Cota).id;
  const uso = { usados: (cota as Cota).usados, limite: (cota as Cota).limite, plus: (cota as Cota).plus, teste: (cota as Cota).teste === true };
  if (reserva === null) return resp({ texto: avisoDeLimite(cota as Cota), propostas: [], fonte: "limite", ...((cota as Cota).motivo === "pessoa" ? { uso } : {}) });

  const inicio = Date.now();
  let tin = 0, tcache = 0, tout = 0, buscas = 0, resultado = "falha";
  /** A conversa inteira; aoTexto (só com fluxo) recebe os pedaços conforme a IA escreve. Sempre acerta o livro de custo no fim. */
  const responder = async (aoTexto?: (volta: number, pedaco: string) => void): Promise<Json> => {
    try {
      // o contexto da pessoa, lido pelos próprios blocos (as mesmas respostas que a IA dela veria pelo conector)
      const ler = async (b: string, a: Json = {}) => {
        try { const r = await chamar(c, b, a) as { content: { text: string }[] }; return r.content[0]?.text ?? ""; } catch { return "(não deu para ler)"; }
      };
      // o antes e o depois (Gus 04/12, DEC-M-026): o que foi feito nos últimos 7 dias, os próximos 7 e as contas do mês
      const d = new Date(`${c.hoje}T12:00:00Z`);
      const mais = (n: number) => new Date(d.getTime() + n * 86_400_000).toISOString().slice(0, 10);
      /* mais contexto de saída (Gus 08/12/2026: "não tem contexto do usuário"): as tarefas abertas todas (com id, quem faz e se
         repetem), os gastos e o plano do mês; assim a IA responde e muda sem precisar ler antes, e não chuta id */
      /* mais contexto ainda (Gus 10/12/2026: "trabalhando com poucas informações"): o mês passado (para comparar sem ler antes), a renda,
         quem faz o quê na casa e o preço do que a casa mais compra; e as listas grandes não são mais cortadas no meio */
      const mesPassado = (() => { const [a, m] = c.hoje.slice(0, 7).split("-").map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`; })();
      const [perfil, rotina, habitos, metas, dia, feitas, proximos, contas, memoria, abertas, gastos, plano, renda, divisao, precos, gastosAntes] = await Promise.all([
        ler("ver_perfil"), ler("ver_rotina"), ler("ver_habitos"), ler("ver_metas"), ler("ver_dia"),
        ler("ver_tarefas", { situacao: "feitas", de: mais(-7), ate: mais(-1) }), ler("ver_periodo", { de: mais(1), ate: mais(7) }), ler("ver_contas"), ler("ver_memoria"),
        ler("ver_tarefas", { situacao: "abertas" }), ler("ver_gastos"), ler("ver_plano"),
        ler("ver_renda"), ler("ver_divisao", { dias: 30 }), ler("ver_precos"), ler("ver_gastos", { mes: mesPassado }),
      ]);
      // do mês passado só o total e o total por tipo (as duas primeiras linhas): o bastante para comparar
      const resumoDoMesPassado = gastosAntes.split("\n").slice(0, 2).join("\n");
      const contexto = blocoDeContexto(c.hoje, agora || "?", [
        ["O que a pessoa pediu para lembrar", memoria], ["Conversas recentes com você (do aparelho dela)", recentes, 2500],
        ["Perfil", perfil], ["Rotina de hoje (do acordar ao dormir)", rotina], ["Hábitos", habitos], ["Metas", metas], ["O dia", dia, 6000, "ver_dia"],
        ["Feito nos últimos 7 dias", feitas, 5000, "ver_tarefas (situacao feitas)"], ["Próximos 7 dias", proximos, 6000, "ver_periodo"],
        ["Tarefas abertas", abertas, 14000, "ver_tarefas com busca"], ["Quem faz o quê na casa (30 dias)", divisao, 3000, "ver_divisao"],
        ["Contas do mês", contas, 6000, "ver_contas"], ["Gastos do mês", gastos, 6000, "ver_gastos com busca"], ["Gastos do mês passado", resumoDoMesPassado],
        ["Renda do mês", renda], ["Plano do mês da casa", plano], ["Preços do que a casa mais compra", precos, 3000, "ver_precos com busca"],
      ]);
      const cliente = new Anthropic({ apiKey: CHAVE_IA, timeout: 45_000, maxRetries: 1 }); // 45 s: pensando mais, a volta longa passava de 30
      const ia: ChamarIa = async (p, aoPedaco) => {
        const params = {
          /* pensar antes (Gus 08/12/2026: "ela não pensa"): effort médio, o padrão do Haiku 5.5; com low ela respondia sem pensar.
             Alto desde 10/12/2026 ("ainda acho que ela tá burrinha"): pensa mais nos planos, custa uns R$ 0,004 a mais por pedido.
             A saída subiu junto (era 8000) para o pensamento não comer a resposta; HOMYA_CHAT_ESFORCO volta para medium sem publicar de novo */
          model: MODELO_CHAT, max_tokens: 12000, output_config: { effort: (Deno.env.get("HOMYA_CHAT_ESFORCO") ?? "high") as "low" | "medium" | "high" },
          system: p.system as Anthropic.TextBlockParam[], messages: p.messages as Anthropic.MessageParam[], tools: p.tools as Anthropic.ToolUnion[],
        } as Anthropic.MessageCreateParamsNonStreaming;
        if (!aoPedaco) return await cliente.messages.create(params) as unknown as Awaited<ReturnType<ChamarIa>>;
        // com fluxo: os pedaços de texto saem na hora e a mensagem inteira volta no fim (a mesma forma do create)
        const fluxo = cliente.messages.stream(params);
        fluxo.on("text", t => aoPedaco(t));
        return await fluxo.finalMessage() as unknown as Awaited<ReturnType<ChamarIa>>;
      };
      const executar = async (b: string, a: Json) => {
        const r = await chamar(c, b, a) as { content: { text: string }[]; isError: boolean };
        return { text: r.content[0]?.text ?? "", isError: r.isError };
      };
      // a busca na web depende de estar ligada na organização do Console: se a API recusar a ferramenta, responde sem ela
      const buscar = Deno.env.get("HOMYA_CHAT_BUSCA") !== "nao";
      const r = await conversar({ ia, executar, mensagens, contexto, buscar, doPessoal: corpo.de === "eu", jeito: jeitoDeFalar(corpo.jeito), aoTexto }).catch(e => {
        if (buscar && e instanceof Anthropic.APIError && e.status === 400 && /web.?search/i.test(e.message)) {
          console.error("homya-chat: busca na web recusada, respondendo sem ela");
          return conversar({ ia, executar, mensagens, contexto, buscar: false, doPessoal: corpo.de === "eu", jeito: jeitoDeFalar(corpo.jeito), aoTexto });
        }
        throw e;
      });
      tin = r.tokensEntrada; tcache = r.tokensCache; tout = r.tokensSaida; buscas = r.buscas; resultado = r.recusou ? "invalida" : "ok";
      // o cartão diz QUAL coisa muda: o nome vem do banco (com o RLS da pessoa), nunca da IA
      const propostas = await Promise.all(r.propostas.map(async p => {
        const [tabela, coluna, campo] = "tarefa_id" in p.args ? ["tasks", "title", "tarefa_id"] : "compromisso_id" in p.args ? ["events", "title", "compromisso_id"]
          : "anotacao_id" in p.args ? ["notes", "body", "anotacao_id"] : "conta_id" in p.args ? ["bills", "title", "conta_id"]
          : "gasto_id" in p.args ? ["expenses", "title", "gasto_id"] : "memoria_id" in p.args ? ["memory_facts", "chave", "memoria_id"]
          : "habito_id" in p.args ? ["goals", "title", "habito_id"] : "entrada_id" in p.args ? ["income_extras", "title", "entrada_id"]
          : "recado_id" in p.args ? ["house_posts", "body", "recado_id"] : "filme_id" in p.args ? ["movies", "title", "filme_id"]
          : "remedio_id" in p.args ? ["tasks", "title", "remedio_id"] : [];
        const id = campo ? lerId(p.args[campo]) : null;
        if (!tabela || !id) return p;
        // o remédio é o grupo dos horários (opts.rem.g), não o id de uma tarefa
        const { data } = campo === "remedio_id"
          ? await c.db.from("tasks").select("title").eq("household_id", c.casa).eq("opts->rem->>g", id).limit(1).maybeSingle()
          : await c.db.from(tabela).select(coluna).eq("id", id).maybeSingle();
        const nome = data && coluna ? String((data as unknown as Record<string, unknown>)[coluna] ?? "").replace(/\s+/g, " ").slice(0, 60) : "";
        return nome ? { ...p, resumo: resumoDaProposta(p.bloco, p.args, nome) } : p;
      }));
      return { texto: r.texto, propostas, acoes: r.acoes, destaque: r.destaque, fontes: r.fontes, fonte: "ia", uso };
    } catch (e) {
      // o motivo da Anthropic (tipo e mensagem curta, ex.: saldo de créditos acabou), nunca o texto da conversa
      console.error("homya-chat: falha da IA", e instanceof Anthropic.APIError ? `${e.status} ${(e.error as { error?: { type?: string } } | undefined)?.error?.type ?? ""} ${e.message.slice(0, 160)}` : "rede");
      return { texto: "Não consegui responder agora. Tente de novo em instantes.", propostas: [], fonte: "falha" };
    } finally {
      await admin.rpc("assistente_ia_reconciliar", {
        p_id: reserva, p_tokens_in: tin + tcache, p_tokens_out: tout, p_custo: tin || tout ? custoMicro(MODELO_CHAT, tin, tout, buscas, tcache) : resultado === "falha" ? RESERVA_CHAT : 0, // falha no meio conta o pior caso
        p_latencia: Date.now() - inicio, p_resultado: resultado, p_pedidos: pedidosDaResposta(buscas), // a busca na web vale 3 (v202)
      });
    }
  };

  if (corpo.fluxo !== true) return resp(await responder());
  /* fluxo (Gus 04/12, "aparecer aos poucos"): uma linha JSON por evento. {"t":"d","v":volta,"x":pedaço} enquanto a IA escreve e
     {"t":"fim",...} com a resposta inteira (o mesmo corpo de sempre, com propostas, ações e fontes) no fim. */
  const cod = new TextEncoder();
  const corpoFluxo = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const manda = (o: Json) => { try { ctrl.enqueue(cod.encode(JSON.stringify(o) + "\n")); } catch { /* o app fechou: segue até acertar o custo */ } };
      const fim = await responder((v, x) => manda({ t: "d", v, x }));
      manda({ t: "fim", ...fim });
      try { ctrl.close(); } catch { /* já fechado */ }
    },
  });
  return new Response(corpoFluxo, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache", ...CORS } });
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
  // o chat do app é de todos (Gus 06/12/2026): quem pode pedir e quanto decide a cota do banco (v200: só o Plus tem pedidos)
  if (caminho === "/chat") return await rotaChat(req, db, auth, user.id);
  // o conector da IA da própria pessoa segue em testes, só com a flag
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
        "Homya organiza o dia da pessoa e da casa: tarefas, compromissos, lista de compras, anotações, contas, gastos, plano do mês, renda, hábitos, metas e rotina. " +
        "Comece por ver_perfil e ver_dia. Crie as coisas como 'só minha' a menos que a pessoa peça para a casa ver. " +
        "Confirme com a pessoa antes de concluir tarefas, pagar contas ou mudar o plano do mês em nome dela (pagar avisa a casa; o plano vale para a casa toda). Editar e apagar não têm desfazer: descreva o que vai mudar, espere o sim " +
        "da pessoa e só então mande confirmado=true. Responda em português.",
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
  if (nome === "ver_casas") return ok(id, await chamar({ db, eu: user.id, casa: "", casas, hoje: "", tz: "", cliente: "" }, nome, args));
  const casa = escolherCasa(casas, args.casa);
  if ("erro" in casa) return ok(id, texto(casa.erro, true));
  const naCasa = createClient(URL_, ANON, { global: { headers: { Authorization: auth, "x-casa": casa.id } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: h } = await naCasa.from("households").select("tz").eq("id", casa.id).maybeSingle();
  try {
    const tz = h?.tz || "America/Sao_Paulo";
    return ok(id, await chamar({ db: naCasa, eu: user.id, casa: casa.id, casas, hoje: hojeNoFuso(tz), tz, cliente: clienteDo(token) }, nome, args));
  } catch {
    return ok(id, texto("Algo falhou no Homya. Tente de novo em instantes.", true));
  }
});
