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
  FERRAMENTAS, NOMES, blocosDaRotina, compromissoNoDia, contaValeNoMes, dm, ehHabitoDoApp, ehMeta, escolherCasa, estruturaDasContas, estruturaDoDia,
  estruturaDoPeriodo, extraNoMes, hojeNoFuso, lerApagar, lerBusca, lerCompras, lerDia, lerEdicaoAnotacao, lerEdicaoCompromisso, lerEdicaoTarefa, lerId,
  lerMes, lerNovaTarefa, lerNovoCompromisso, lerPeriodo, lerTirar, linhaCompra, linhaCompromisso, linhaNota, linhaTarefa, moeda, rendaNoMes, somarDias, diaNoFuso, meiaNoiteNoFuso, totaisPorMoeda, feitoDaMeta,
  tarefaSaida, textoDasContas, textoDoDia, textoDoPeriodo, tipoDoDiaDaRotina, tipoDoObjetivo, type CfgDaRotina, type Json, type Quem,
} from "./blocos.ts";
import Anthropic from "npm:@anthropic-ai/sdk";
import { aplicavelNoServidor, blocoDeContexto, conversar, custoMicro, lerConversa, resumoDaProposta, type ChamarIa } from "./chat.ts";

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
const texto = (t: string, erro = false) => ({ content: [{ type: "text", text: t }], isError: erro });
/** Leitura: o texto para a conversa e os mesmos dados estruturados (structuredContent, no formato do outputSchema do bloco). */
const dados = (t: string, s: unknown) => ({ content: [{ type: "text", text: t }], structuredContent: s, isError: false });

/** O client_id do OAuth está no próprio token (o Auth já conferiu a assinatura em getUser). */
function clienteDo(token: string): string {
  try {
    const p = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof p.client_id === "string" && p.client_id ? p.client_id.slice(0, 80) : "sessao";
  } catch { return "sessao"; }
}

type Ctx = { db: SupabaseClient; eu: string; casa: string; casas: { id: string; name: string }[]; hoje: string; tz: string; cliente: string };

const COLS_TAREFA = "id,title,due_date,due_time,private,recurrence_days,assigned_to,created_by";
const COLS_COMPROMISSO = "id,title,on_day,end_day,yearly,at_time,end_time,place";

/** Os nomes de quem mora na casa (para "quem faz"), nunca o e-mail; o id só fica aqui dentro. */
async function quemDaCasa(c: Ctx): Promise<Quem & { moradores: { nome: string; papel: string; user_id: string }[] }> {
  const { data } = await c.db.from("members").select("user_id,display_name,role").eq("household_id", c.casa).limit(50);
  const ms = (data ?? []).map(m => ({
    user_id: m.user_id as string, nome: (m.display_name as string) || "Sem nome",
    papel: m.role === "owner" ? "dono" : m.role === "dependent" ? "dependente" : "morador",
  }));
  return { eu: c.eu, nomes: new Map(ms.map(m => [m.user_id, m.user_id === c.eu ? "você" : m.nome])), moradores: ms };
}

/** Só quem criou muda ou apaga a tarefa (a regra do app; a casa vota para tirar a de outra pessoa). */
async function minhaTarefa(c: Ctx, id: string): Promise<{ title: string } | { erro: string }> {
  const { data } = await c.db.from("tasks").select("id,title,created_by").eq("id", id).maybeSingle();
  if (!data) return { erro: "Tarefa não encontrada: pegue o id em ver_dia ou ver_tarefas." };
  if (data.created_by !== c.eu) return { erro: `"${data.title}" foi criada por outra pessoa da casa: só ela muda ou apaga (no app, a casa pode votar para tirar).` };
  return { title: data.title as string };
}

async function registrar(c: Ctx, bloco: string, resumo: string, alvo?: string, alvoId?: string) {
  await c.db.from("h2_registro").insert({ cliente: c.cliente, bloco, resumo: resumo.slice(0, 200), alvo: alvo ?? null, alvo_id: alvoId ?? null });
}

async function chamar(c: Ctx, nome: string, a: Json) {
  switch (nome) {
    case "ver_casas":
      return dados(
        c.casas.length === 1 ? `Uma casa: "${c.casas[0].name}".` : `Casas: ${c.casas.map(x => `"${x.name}"`).join(", ")}. Pergunte em qual mexer.`,
        { casas: c.casas.map(x => x.name) },
      );
    case "ver_dia": {
      const dia = lerDia(a.dia, c.hoje);
      if (!dia) return texto("Dia no formato AAAA-MM-DD.", true);
      const [t, e, s] = await Promise.all([
        c.db.from("tasks").select(COLS_TAREFA).eq("household_id", c.casa).eq("status", "open").lte("due_date", dia).limit(200),
        // o do dia, o de vários dias que passa por ele e o anual (mesma regra do app: compromissoHoje)
        c.db.from("events").select(COLS_COMPROMISSO).eq("household_id", c.casa).lte("on_day", dia)
          .or(`yearly.eq.true,on_day.eq.${dia},end_day.gte.${dia}`).limit(500),
        c.db.from("shopping_items").select("title,quantity").eq("household_id", c.casa).eq("checked", false).limit(200),
      ]);
      if (t.error || e.error || s.error) return texto("Não deu para ler o dia agora. Tente de novo.", true);
      const cs = e.data.filter(x => compromissoNoDia(x, dia));
      return dados(textoDoDia(dia, t.data, cs, s.data), estruturaDoDia(dia, t.data, cs, s.data, await quemDaCasa(c)));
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
      return dados(textoDasContas(mes, doMes, p.data), estruturaDasContas(mes, doMes, p.data));
    }
    case "ver_perfil": {
      const q = await quemDaCasa(c);
      const eu = q.moradores.find(m => m.user_id === c.eu);
      const casa = c.casas.find(x => x.id === c.casa)?.name ?? "";
      const s = {
        nome: eu?.nome ?? "", casa, casas: c.casas.map(x => x.name),
        moradores: q.moradores.filter(m => m.user_id !== c.eu).map(m => ({ nome: m.nome, papel: m.papel })), fuso: c.tz, hoje: c.hoje,
      };
      return dados(
        `${s.nome || "A pessoa"} na casa "${casa}"${s.moradores.length ? `, com ${s.moradores.map(m => m.nome).join(", ")}` : " (mora só)"}. ` +
          `Hoje é ${dm(c.hoje)} (${c.tz}).${c.casas.length > 1 ? ` Outras casas: ${c.casas.filter(x => x.id !== c.casa).map(x => `"${x.name}"`).join(", ")}.` : ""}`,
        s,
      );
    }
    case "ver_periodo": {
      const p = lerPeriodo(a, c.hoje, { de: c.hoje, dias: 7 });
      if ("erro" in p) return texto(p.erro, true);
      const [t, e] = await Promise.all([
        c.db.from("tasks").select(COLS_TAREFA).eq("household_id", c.casa).eq("status", "open").lte("due_date", p.ate).limit(500),
        c.db.from("events").select(COLS_COMPROMISSO).eq("household_id", c.casa).lte("on_day", p.ate)
          .or(`yearly.eq.true,on_day.gte.${p.de},end_day.gte.${p.de}`).limit(500),
      ]);
      if (t.error || e.error) return texto("Não deu para ler esses dias agora. Tente de novo.", true);
      const s = estruturaDoPeriodo(p.de, p.ate, t.data, e.data, await quemDaCasa(c));
      return dados(textoDoPeriodo(s), s);
    }
    case "ver_tarefas": {
      const busca = lerBusca(a.busca);
      if (busca && typeof busca === "object") return texto(busca.erro, true);
      const q = await quemDaCasa(c);
      if (a.situacao === "feitas") {
        const p = lerPeriodo(a, c.hoje, { de: somarDias(c.hoje, -6), dias: 7 });
        if ("erro" in p) return texto(p.erro, true);
        let sel = c.db.from("completions").select("task_id,title,completed_at,due_date,user_id").eq("household_id", c.casa)
          .gte("completed_at", meiaNoiteNoFuso(p.de, c.tz)).lt("completed_at", meiaNoiteNoFuso(somarDias(p.ate, 1), c.tz)).order("completed_at", { ascending: false }).limit(300);
        if (busca) sel = sel.ilike("title", `%${busca}%`);
        const { data, error } = await sel;
        if (error) return texto("Não deu para ler as tarefas feitas agora.", true);
        const lista = data.map(x => ({
          id: (x.task_id as string | null) ?? null, titulo: x.title as string, dia: String(x.due_date ?? "").slice(0, 10), hora: null,
          feita_em: String(x.completed_at), feita_no_dia: diaNoFuso(String(x.completed_at), c.tz), por: q.nomes.get(x.user_id as string) ?? "outra pessoa da casa", repete_a_cada_dias: null, responsavel: null,
        }));
        return dados(
          lista.length ? `Feitas de ${dm(p.de)} a ${dm(p.ate)} (${lista.length}):\n${lista.map(x => `- ${x.titulo} (${x.por}, ${dm(x.feita_no_dia)})`).join("\n")}` : `Nada feito de ${dm(p.de)} a ${dm(p.ate)}.`,
          { situacao: "feitas", tarefas: lista },
        );
      }
      if (a.situacao !== undefined && a.situacao !== "abertas") return texto('situacao: "abertas" ou "feitas".', true);
      let sel = c.db.from("tasks").select(COLS_TAREFA).eq("household_id", c.casa).eq("status", "open").order("due_date").limit(300);
      if (busca) sel = sel.ilike("title", `%${busca}%`);
      const { data, error } = await sel;
      if (error) return texto("Não deu para ler as tarefas agora.", true);
      const lista = data.map(t => ({ ...tarefaSaida(t, q), feita_em: null, feita_no_dia: null, por: null }));
      return dados(
        lista.length
          ? `Tarefas abertas (${lista.length}):\n${lista.map(t => `- ${dm(t.dia)}${t.hora ? " " + t.hora : ""} ${t.titulo}${t.dia < c.hoje ? " (atrasada)" : ""}${t.repete_a_cada_dias ? ` (repete a cada ${t.repete_a_cada_dias} d)` : ""} · ${t.responsavel} · id ${t.id}`).join("\n")}`
          : "Nenhuma tarefa aberta.",
        { situacao: "abertas", tarefas: lista },
      );
    }
    case "ver_anotacoes": {
      const busca = lerBusca(a.busca);
      if (busca && typeof busca === "object") return texto(busca.erro, true);
      let sel = c.db.from("notes").select("id,body,pinned,archived,folder,private,created_by,updated_at").eq("household_id", c.casa)
        .order("pinned", { ascending: false }).order("updated_at", { ascending: false }).limit(30);
      if (a.incluir_arquivadas !== true) sel = sel.eq("archived", false);
      if (busca) sel = sel.ilike("body", `%${busca}%`);
      const { data, error } = await sel;
      if (error) return texto("Não deu para ler as anotações agora.", true);
      const lista = data.map(n => ({
        id: n.id as string, texto: String(n.body ?? "").slice(0, 1000), fixada: !!n.pinned, arquivada: !!n.archived, pasta: (n.folder as string | null) ?? null,
        so_minha: !!n.private, sua: n.created_by === c.eu, atualizada: String(n.updated_at ?? "").slice(0, 10),
      }));
      return dados(
        lista.length ? `Anotações (${lista.length}):\n${lista.map(n => `- ${n.fixada ? "[fixada] " : ""}${n.texto.replace(/\s+/g, " ").slice(0, 160)} · id ${n.id}`).join("\n")}` : "Nenhuma anotação.",
        { anotacoes: lista },
      );
    }
    case "buscar": {
      const b = lerBusca(a.texto);
      if (!b || typeof b === "object") return texto("Mande uma palavra de 2 a 60 letras.", true);
      const like = `%${b}%`;
      const [t, e, n, s, g] = await Promise.all([
        c.db.from("tasks").select("id,title,due_date").eq("household_id", c.casa).eq("status", "open").ilike("title", like).limit(10),
        c.db.from("events").select("id,title,on_day").eq("household_id", c.casa).ilike("title", like).order("on_day", { ascending: false }).limit(10),
        c.db.from("notes").select("id,body,updated_at").eq("household_id", c.casa).ilike("body", like).limit(10),
        c.db.from("shopping_items").select("id,title").eq("household_id", c.casa).eq("checked", false).ilike("title", like).limit(10),
        c.db.from("goals").select("id,title,kind,due").eq("household_id", c.casa).eq("status", "active").ilike("title", like).limit(10),
      ]);
      const achados = [
        ...(t.data ?? []).map(x => ({ tipo: "tarefa", id: x.id, titulo: x.title, dia: x.due_date })),
        ...(e.data ?? []).map(x => ({ tipo: "compromisso", id: x.id, titulo: x.title, dia: String(x.on_day).slice(0, 10) })),
        ...(n.data ?? []).map(x => ({ tipo: "anotação", id: x.id, titulo: String(x.body ?? "").replace(/\s+/g, " ").slice(0, 80), dia: null })),
        ...(s.data ?? []).map(x => ({ tipo: "compra", id: x.id, titulo: x.title, dia: null })),
        ...(g.data ?? []).filter(x => x.kind !== "rotina").map(x => ({ tipo: ehMeta(x) ? tipoDoObjetivo(x.kind) : "hábito", id: x.id, titulo: x.title, dia: (x.due as string | null) ?? null })),
      ];
      return dados(
        achados.length ? `Achei ${achados.length} com "${b}":\n${achados.map(x => `- [${x.tipo}] ${x.titulo}${x.dia ? ` (${dm(x.dia)})` : ""} · id ${x.id}`).join("\n")}` : `Nada com "${b}".`,
        { texto: b, achados },
      );
    }
    case "ver_habitos": {
      const { data: gs, error } = await c.db.from("goals").select("id,title,kind,target,unit,period").eq("household_id", c.casa).eq("status", "active").limit(100);
      if (error) return texto("Não deu para ler os hábitos agora.", true);
      const hs = gs.filter(ehHabitoDoApp);
      const desde = somarDias(c.hoje, -6);
      const { data: es } = hs.length
        ? await c.db.from("goal_entries").select("goal_id,amount,on_day").in("goal_id", hs.map(h => h.id)).eq("user_id", c.eu).gte("on_day", desde).limit(2000)
        : { data: [] as { goal_id: string; amount: number | null; on_day: string }[] };
      const lista = hs.map(h => {
        const meus = (es ?? []).filter(x => x.goal_id === h.id);
        const ultimo = meus.map(x => String(x.on_day).slice(0, 10)).sort().pop() ?? null;
        return {
          id: h.id as string, titulo: h.title as string, tipo: tipoDoObjetivo(h.kind), alvo: h.target === null ? null : Number(h.target), unidade: (h.unit as string | null) ?? null,
          periodo: ({ day: "por dia", week: "por semana", month: "por mês" } as Record<string, string>)[h.period as string] ?? null,
          registros_7_dias: meus.length, soma_7_dias: meus.reduce((s, x) => s + Number(x.amount ?? 0), 0), ultimo_registro: ultimo,
        };
      });
      return dados(
        lista.length
          ? `Hábitos ativos (${lista.length}), últimos 7 dias:\n${lista.map(h => `- ${h.titulo} (${h.tipo})${h.alvo !== null ? `: alvo ${h.alvo}${h.unidade ? " " + h.unidade : ""}${h.periodo ? " " + h.periodo : ""}` : ""}; ${h.registros_7_dias} registro${h.registros_7_dias === 1 ? "" : "s"}${h.ultimo_registro ? `, último em ${dm(h.ultimo_registro)}` : ""}`).join("\n")}`
          : "Nenhum hábito ativo.",
        { habitos: lista },
      );
    }
    case "ver_metas": {
      const { data: gs, error } = await c.db.from("goals").select("id,title,kind,target,unit,due,start_value,steps,bill_id").eq("household_id", c.casa).eq("status", "active").limit(100);
      if (error) return texto("Não deu para ler as metas agora.", true);
      const ms = gs.filter(ehMeta);
      const contas = ms.map(m => m.bill_id as string | null).filter((x): x is string => !!x);
      const [{ data: es }, { data: ps }] = await Promise.all([
        ms.length
          ? c.db.from("goal_entries").select("goal_id,amount").in("goal_id", ms.filter(m => m.kind !== "steps").map(m => m.id)).limit(5000)
          : Promise.resolve({ data: [] as { goal_id: string; amount: number | null }[] }),
        contas.length
          ? c.db.from("bill_payments").select("bill_id,amount,paid").in("bill_id", contas).limit(5000)
          : Promise.resolve({ data: [] as { bill_id: string; amount: number | null; paid: boolean | null }[] }),
      ]);
      const lista = ms.map(m => ({
        id: m.id as string, titulo: m.title as string, tipo: tipoDoObjetivo(m.kind), alvo: m.target === null ? null : Number(m.target), unidade: (m.unit as string | null) ?? null,
        prazo: (m.due as string | null)?.slice(0, 10) ?? null,
        feito: feitoDaMeta(m as { id: string; kind: string; start_value: number | null; bill_id: string | null }, es ?? [], ps ?? []),
        etapas: m.kind === "steps" && Array.isArray(m.steps) ? m.steps.length : null,
      }));
      const fmt = (m: (typeof lista)[number]) =>
        m.tipo === "guardar dinheiro" || m.tipo === "quitar dívida" ? (v: number) => moeda(v, null) : (v: number) => `${v}${m.unidade ? " " + m.unidade : ""}`;
      return dados(
        lista.length
          ? `Metas ativas (${lista.length}):\n${lista.map(m => `- ${m.titulo} (${m.tipo})${m.etapas !== null ? `: ${m.etapas} etapa${m.etapas === 1 ? "" : "s"}` : m.alvo !== null ? `: ${fmt(m)(m.feito ?? 0)} de ${fmt(m)(m.alvo)}` : ""}${m.prazo ? `, até ${dm(m.prazo)}` : ""}`).join("\n")}`
          : "Nenhuma meta ativa.",
        { metas: lista },
      );
    }
    case "ver_rotina": {
      const dia = lerDia(a.dia, c.hoje);
      if (!dia) return texto("Dia no formato AAAA-MM-DD.", true);
      const { data: r } = await c.db.from("goals").select("cfg").eq("household_id", c.casa).eq("kind", "rotina").eq("created_by", c.eu).eq("status", "active")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!r) return dados("A pessoa ainda não montou a rotina no Homya (Pessoal › Rotina).", { dia, tem_rotina: false, tipo_do_dia: null, blocos: [] });
      const tipo = tipoDoDiaDaRotina((r.cfg ?? {}) as CfgDaRotina, dia);
      const blocos = blocosDaRotina(tipo);
      return dados(
        tipo ? `${dm(dia)}: ${tipo.nome}.${blocos.length ? `\n${blocos.map(b => `- ${b.inicio} ${b.titulo}${b.itens.length ? ` (${b.itens.join(", ")})` : ""}`).join("\n")}` : ""}` : `${dm(dia)}: a escala não diz o tipo deste dia.`,
        { dia, tem_rotina: true, tipo_do_dia: tipo?.nome ?? null, blocos },
      );
    }
    case "ver_renda": {
      const mes = lerMes(a.mes, c.hoje);
      if (!mes) return texto("Mês no formato AAAA-MM.", true);
      const [r, x] = await Promise.all([
        c.db.from("incomes").select("amount,months,currency").eq("household_id", c.casa).eq("user_id", c.eu).maybeSingle(),
        c.db.from("income_extras").select("title,amount,currency,recurring,month").eq("household_id", c.casa).eq("user_id", c.eu).lte("month", mes).limit(200),
      ]);
      if (r.error || x.error) return texto("Não deu para ler a renda agora.", true);
      const renda = rendaNoMes(r.data as { amount: number | null; months: Record<string, unknown> | null } | null, mes);
      const extras = (x.data ?? []).filter(e => extraNoMes(e, mes)).map(e => ({ titulo: e.title as string, valor: Number(e.amount), moeda: (e.currency as string | null) ?? null, repete: !!e.recurring }));
      const cur = (r.data?.currency as string | null) ?? null;
      const totais = totaisPorMoeda(renda, cur, extras);
      const moedas = Object.keys(totais);
      const total = moedas.length === 1 ? totais[moedas[0]] : null;
      return dados(
        renda === null && !extras.length
          ? `Nenhuma renda anotada para ${mes.slice(5, 7)}/${mes.slice(0, 4)} (Dinheiro › Sua renda).`
          : `Renda de ${mes.slice(5, 7)}/${mes.slice(0, 4)}: ${renda !== null ? moeda(renda, cur) : "sem renda de costume"}${extras.length ? `; extras: ${extras.map(e => `${e.titulo} ${moeda(e.valor, e.moeda)}${e.repete ? " (todo mês)" : ""}`).join(", ")}` : ""}. Total ${moedas.map(k => moeda(totais[k], k)).join(" + ") || moeda(0, cur)}${moedas.length > 1 ? " (moedas diferentes, sem converter)" : ""}.`,
        { mes: mes.slice(0, 7), renda, moeda: cur, extras, total, totais_por_moeda: totais },
      );
    }
    case "editar_tarefa": {
      const ed = lerEdicaoTarefa(a);
      if ("erro" in ed) return texto(ed.erro, true);
      const t = await minhaTarefa(c, ed.id);
      if ("erro" in t) return texto(t.erro, true);
      const { data, error } = await c.db.from("tasks").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou "${t.title}": ${ed.resumo.join(", ")}`, "tasks", ed.id);
      return texto(`Tarefa "${t.title}" mudada: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_tarefa": {
      const id = lerApagar(a, "tarefa_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const t = await minhaTarefa(c, id);
      if ("erro" in t) return texto(t.erro, true);
      const { data, error } = await c.db.from("tasks").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar a tarefa.", true);
      await registrar(c, nome, `Apagou a tarefa "${t.title}"`, "tasks", id);
      return texto(`Tarefa "${t.title}" apagada.`);
    }
    case "editar_compromisso": {
      const id = lerId(a.compromisso_id);
      const { data: e } = id ? await c.db.from("events").select("id,title,at_time,end_time,created_by").eq("id", id).maybeSingle() : { data: null };
      if (!e) return texto("Compromisso não encontrado: pegue o id em ver_dia ou ver_periodo.", true);
      if (e.created_by !== c.eu) return texto(`"${e.title}" foi marcado por outra pessoa da casa: só ela muda.`, true);
      const ed = lerEdicaoCompromisso(a, e);
      if ("erro" in ed) return texto(ed.erro, true);
      const { data, error } = await c.db.from("events").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou "${e.title}": ${ed.resumo.join(", ")}`, "events", ed.id);
      return texto(`Compromisso "${e.title}" mudado: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_compromisso": {
      const id = lerApagar(a, "compromisso_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: e } = await c.db.from("events").select("id,title,created_by").eq("id", id).maybeSingle();
      if (!e) return texto("Compromisso não encontrado.", true);
      if (e.created_by !== c.eu) return texto(`"${e.title}" foi marcado por outra pessoa da casa: só ela apaga.`, true);
      const { data, error } = await c.db.from("events").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar o compromisso.", true);
      await registrar(c, nome, `Apagou o compromisso "${e.title}"`, "events", id);
      return texto(`Compromisso "${e.title}" apagado.`);
    }
    case "editar_anotacao": {
      const ed = lerEdicaoAnotacao(a);
      if ("erro" in ed) return texto(ed.erro, true);
      const { data: n } = await c.db.from("notes").select("id,created_by").eq("id", ed.id).maybeSingle();
      if (!n) return texto("Anotação não encontrada.", true);
      if (n.created_by !== c.eu) return texto("Essa anotação é de outra pessoa da casa: só ela muda.", true);
      const { data, error } = await c.db.from("notes").update({ ...ed.mudar, updated_at: new Date().toISOString() }).eq("id", ed.id).select("id");
      if (error || !data?.length) return texto("O Homya recusou a mudança.", true);
      await registrar(c, nome, `Mudou uma anotação: ${ed.resumo.join(", ")}`, "notes", ed.id);
      return texto(`Anotação mudada: ${ed.resumo.join(", ")}.`);
    }
    case "apagar_anotacao": {
      const id = lerApagar(a, "anotacao_id");
      if (typeof id !== "string") return texto(id.erro, true);
      const { data: n } = await c.db.from("notes").select("id,body,created_by").eq("id", id).maybeSingle();
      if (!n) return texto("Anotação não encontrada.", true);
      if (n.created_by !== c.eu) return texto("Essa anotação é de outra pessoa da casa: só ela apaga.", true);
      const { data, error } = await c.db.from("notes").delete().eq("id", id).select("id");
      if (error || !data?.length) return texto("O Homya recusou apagar a anotação.", true);
      await registrar(c, nome, `Apagou a anotação "${String(n.body ?? "").replace(/\s+/g, " ").slice(0, 60)}"`, "notes", id);
      return texto("Anotação apagada.");
    }
    case "tirar_da_lista": {
      const { data: lista, error: eL } = await c.db.from("shopping_items").select("id,title").eq("household_id", c.casa).eq("checked", false).limit(500);
      if (eL) return texto("Não deu para ler a lista agora.", true);
      const r = lerTirar(a, lista);
      if ("erro" in r) return texto(r.erro, true);
      if (r.ids.length) {
        const { data, error } = await c.db.from("shopping_items").delete().in("id", r.ids).select("id");
        if (error || !data?.length) return texto("O Homya recusou tirar os itens.", true);
        await registrar(c, nome, `Tirou da lista: ${r.tirados.join(", ")}`, "shopping_items");
      }
      return texto((r.tirados.length ? `Saiu da lista: ${r.tirados.join(", ")}.` : "Nada saiu da lista.") + (r.faltou.length ? ` Não estavam: ${r.faltou.join(", ")}.` : ""));
    }
  }
  return texto("Bloco desconhecido.", true);
}

/* ---------- o chat dentro do app (rota /chat, chat.ts): os mesmos blocos, com a IA paga pelo Homya ----------
   Só aqui entra a service_role, e só para o livro de custo (private.ai_usage, v190: reserva antes de chamar a IA, acerta depois).
   Ler e mudar o Homya seguem com o token da pessoa (RLS). A conversa não é gravada em lugar nenhum. */
const CHAVE_IA = Deno.env.get("HOMYA_CHAT_ANTHROPIC_KEY") ?? ""; // nome próprio: o assistente congelado (ANTHROPIC_API_KEY) segue sem IA
const MODELO_CHAT = Deno.env.get("HOMYA_CHAT_MODELO") ?? "claude-haiku-5-5"; // Gus, 03/12: Haiku no dia a dia
const TETO_GLOBAL = Number(Deno.env.get("ASSISTENTE_TETO_GLOBAL_MICRO") ?? 15_000_000); // US$ 15/mês, somando tudo (Gus, 30/11)
const TETO_PESSOA_CHAT = Number(Deno.env.get("HOMYA_CHAT_TETO_PESSOA_MICRO") ?? 1_000_000); // US$ 1/mês por pessoa (~300 mensagens no Haiku)
const RESERVA_CHAT = 20_000; // microdólares reservados por mensagem (pior caso do Haiku: 4 voltas cheias)
const CLIENTE_CHAT = "homya-chat";

type Desfazer = { bloco: string; args: Json } | null;

/** O caminho de volta de cada mudança, montado ANTES de aplicar (o que existia) ou logo depois (o id do que nasceu). */
async function antesDeAplicar(c: Ctx, nome: string, a: Json): Promise<(() => Promise<Desfazer>) | Desfazer> {
  const s = (v: unknown) => (typeof v === "string" ? v.slice(0, 5) : "");
  const criado = (apagar: string, campo: string) => async (): Promise<Desfazer> => {
    const { data } = await c.db.from("h2_registro").select("alvo_id").eq("cliente", CLIENTE_CHAT).eq("bloco", nome)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    return data?.alvo_id ? { bloco: apagar, args: { [campo]: data.alvo_id, confirmado: true } } : null;
  };
  switch (nome) {
    case "criar_tarefa": return criado("apagar_tarefa", "tarefa_id");
    case "criar_compromisso": return criado("apagar_compromisso", "compromisso_id");
    case "anotar": return criado("apagar_anotacao", "anotacao_id");
    case "adicionar_compras": {
      const { data: lista } = await c.db.from("shopping_items").select("title").eq("household_id", c.casa).eq("checked", false).limit(500);
      const r = lerCompras(a, (lista ?? []).map(x => x.title));
      return "erro" in r || !r.novos.length ? null : { bloco: "tirar_da_lista", args: { itens: r.novos.map(i => i.nome), confirmado: true } };
    }
    case "tirar_da_lista": {
      const itens = Array.isArray(a.itens) ? a.itens.filter(x => typeof x === "string").slice(0, 20) : [];
      return itens.length ? { bloco: "adicionar_compras", args: { itens } } : null;
    }
    case "editar_tarefa": case "apagar_tarefa": {
      const id = lerId(a.tarefa_id);
      const { data: t } = id ? await c.db.from("tasks").select("title,due_date,due_time,recurrence_days,private").eq("id", id).maybeSingle() : { data: null };
      if (!t) return null;
      if (nome === "apagar_tarefa") {
        return { bloco: "criar_tarefa", args: { titulo: t.title, dia: t.due_date, ...(t.due_time ? { hora: s(t.due_time) } : {}), ...(t.recurrence_days ? { repetir_a_cada_dias: t.recurrence_days } : {}), so_minha: !!t.private } };
      }
      const volta: Json = { tarefa_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = t.title;
      if ("dia" in a) volta.dia = t.due_date;
      if ("hora" in a) volta.hora = s(t.due_time);
      if ("repetir_a_cada_dias" in a) volta.repetir_a_cada_dias = t.recurrence_days ?? 0;
      if ("so_minha" in a) volta.so_minha = !!t.private;
      return { bloco: "editar_tarefa", args: volta };
    }
    case "editar_compromisso": case "apagar_compromisso": {
      const id = lerId(a.compromisso_id);
      const { data: e } = id ? await c.db.from("events").select("title,on_day,at_time,end_time,place,private").eq("id", id).maybeSingle() : { data: null };
      if (!e) return null;
      if (nome === "apagar_compromisso") {
        return { bloco: "criar_compromisso", args: { titulo: e.title, dia: e.on_day, ...(e.at_time ? { hora: s(e.at_time) } : {}), ...(e.end_time ? { hora_fim: s(e.end_time) } : {}), ...(e.place ? { local: e.place } : {}), so_minha: !!e.private } };
      }
      const volta: Json = { compromisso_id: id, confirmado: true };
      if ("titulo" in a) volta.titulo = e.title;
      if ("dia" in a) volta.dia = e.on_day;
      if ("hora" in a) volta.hora = s(e.at_time);
      if ("hora_fim" in a) volta.hora_fim = s(e.end_time);
      if ("local" in a) volta.local = e.place ?? "";
      return { bloco: "editar_compromisso", args: volta };
    }
    case "editar_anotacao": case "apagar_anotacao": {
      const id = lerId(a.anotacao_id);
      const { data: n } = id ? await c.db.from("notes").select("body,pinned").eq("id", id).maybeSingle() : { data: null };
      if (!n) return null;
      if (nome === "apagar_anotacao") return { bloco: "anotar", args: { texto: n.body } };
      const volta: Json = { anotacao_id: id, confirmado: true };
      if ("texto" in a) volta.texto = n.body;
      if ("fixada" in a) volta.fixada = !!n.pinned;
      return { bloco: "editar_anotacao", args: volta };
    }
    default: return null; // concluir_tarefa: sem volta pelo chat (a tarefa que repete já criou a próxima)
  }
}

async function rotaChat(req: Request, db: SupabaseClient, auth: string, eu: string): Promise<Response> {
  let corpo: Json;
  try { corpo = await req.json(); } catch { return resp({ error: "pedido inválido" }, 400); }
  const { data: lidas, error: eCasas } = await db.rpc("my_households");
  if (eCasas) return resp({ error: "Não deu para ler as casas agora." }, 503);
  const casas = (lidas ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }));
  const casa = escolherCasa(casas, typeof corpo.casa === "string" ? corpo.casa : casas.length > 1 ? casas[0].id : undefined);
  if ("erro" in casa) return resp({ error: casa.erro }, 400);
  const naCasa = createClient(URL_, ANON, { global: { headers: { Authorization: auth, "x-casa": casa.id } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: h } = await naCasa.from("households").select("tz").eq("id", casa.id).maybeSingle();
  const tz = h?.tz || "America/Sao_Paulo";
  const c: Ctx = { db: naCasa, eu, casa: casa.id, casas, hoje: hojeNoFuso(tz), tz, cliente: CLIENTE_CHAT };

  // a pessoa tocou em "Aplicar" (ou em "Desfazer", que é aplicar o caminho de volta)
  if (typeof corpo.aplicar === "object" && corpo.aplicar !== null) {
    const { bloco, args } = corpo.aplicar as { bloco?: unknown; args?: unknown };
    if (typeof bloco !== "string" || !aplicavelNoServidor(bloco) || typeof args !== "object" || args === null) return resp({ error: "proposta inválida" }, 400);
    const a = { ...(args as Json), confirmado: true }; // o cartão aprovado é a confirmação da pessoa
    try {
      const volta = await antesDeAplicar(c, bloco, a);
      const r = await chamar(c, bloco, a) as { content: { text: string }[]; isError: boolean };
      const desfazer = r.isError ? null : typeof volta === "function" ? await volta() : volta;
      return resp({ ok: !r.isError, texto: r.content[0]?.text ?? "", desfazer });
    } catch {
      return resp({ ok: false, texto: "Algo falhou no Homya. Tente de novo em instantes.", desfazer: null });
    }
  }

  const mensagens = lerConversa(corpo.mensagens);
  const agora = typeof corpo.agora === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(corpo.agora) ? corpo.agora : "";
  if (!mensagens) return resp({ error: "conversa inválida" }, 400);
  if (!CHAVE_IA) return resp({ texto: "O chat ainda não tem a chave da IA ligada. Assim que ela for configurada, eu respondo por aqui.", propostas: [], fonte: "sem_chave" });

  const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: reserva, error: eRes } = await admin.rpc("assistente_ia_reservar", {
    p_owner: eu, p_maximo: RESERVA_CHAT, p_teto_global: TETO_GLOBAL, p_teto_pessoa: TETO_PESSOA_CHAT, p_modelo: MODELO_CHAT,
  });
  if (eRes) return resp({ error: "O chat está fora do ar agora." }, 503);
  if (reserva === null) return resp({ texto: "Você chegou ao limite de conversa deste mês. Os blocos do Homya seguem funcionando normalmente.", propostas: [], fonte: "limite" });

  const inicio = Date.now();
  let tin = 0, tout = 0, resultado = "falha";
  try {
    // o contexto da pessoa, lido pelos próprios blocos (as mesmas respostas que a IA dela veria pelo conector)
    const ler = async (b: string, a: Json = {}) => {
      try { const r = await chamar(c, b, a) as { content: { text: string }[] }; return r.content[0]?.text ?? ""; } catch { return "(não deu para ler)"; }
    };
    const [perfil, rotina, habitos, metas, dia] = await Promise.all([ler("ver_perfil"), ler("ver_rotina"), ler("ver_habitos"), ler("ver_metas"), ler("ver_dia")]);
    const contexto = blocoDeContexto(c.hoje, agora || "?", [["Perfil", perfil], ["Rotina de hoje (do acordar ao dormir)", rotina], ["Hábitos", habitos], ["Metas", metas], ["O dia", dia]]);
    const cliente = new Anthropic({ apiKey: CHAVE_IA, timeout: 30_000, maxRetries: 1 });
    const ia: ChamarIa = p => cliente.messages.create({
      model: MODELO_CHAT, max_tokens: 2000, output_config: { effort: "low" },
      system: p.system as Anthropic.TextBlockParam[], messages: p.messages as Anthropic.MessageParam[], tools: p.tools as Anthropic.Tool[],
    }) as unknown as ReturnType<ChamarIa>;
    const executar = async (b: string, a: Json) => {
      const r = await chamar(c, b, a) as { content: { text: string }[]; isError: boolean };
      return { text: r.content[0]?.text ?? "", isError: r.isError };
    };
    const r = await conversar({ ia, executar, mensagens, contexto });
    tin = r.tokensEntrada; tout = r.tokensSaida; resultado = r.recusou ? "invalida" : "ok";
    // o cartão diz QUAL coisa muda: o nome vem do banco (com o RLS da pessoa), nunca da IA
    const propostas = await Promise.all(r.propostas.map(async p => {
      const [tabela, coluna, campo] = "tarefa_id" in p.args ? ["tasks", "title", "tarefa_id"] : "compromisso_id" in p.args ? ["events", "title", "compromisso_id"]
        : "anotacao_id" in p.args ? ["notes", "body", "anotacao_id"] : [];
      const id = campo ? lerId(p.args[campo]) : null;
      if (!tabela || !id) return p;
      const { data } = await c.db.from(tabela).select(coluna).eq("id", id).maybeSingle();
      const nome = data && coluna ? String((data as unknown as Record<string, unknown>)[coluna] ?? "").replace(/\s+/g, " ").slice(0, 60) : "";
      return nome ? { ...p, resumo: resumoDaProposta(p.bloco, p.args, nome) } : p;
    }));
    return resp({ texto: r.texto, propostas, fonte: "ia" });
  } catch (e) {
    console.error("homya-chat: falha da IA", e instanceof Anthropic.APIError ? e.status : "rede"); // nunca o texto da conversa
    return resp({ texto: "Não consegui responder agora. Tente de novo em instantes.", propostas: [], fonte: "falha" });
  } finally {
    await admin.rpc("assistente_ia_reconciliar", {
      p_id: reserva, p_tokens_in: tin, p_tokens_out: tout, p_custo: tin || tout ? custoMicro(MODELO_CHAT, tin, tout) : resultado === "falha" ? RESERVA_CHAT : 0, // falha no meio conta o pior caso
      p_latencia: Date.now() - inicio, p_resultado: resultado,
    });
  }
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
  if (caminho === "/chat") return await rotaChat(req, db, auth, user.id);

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
        "Homya organiza o dia da pessoa e da casa: tarefas, compromissos, lista de compras, anotações, contas, renda, hábitos, metas e rotina. " +
        "Comece por ver_perfil e ver_dia. Crie as coisas como 'só minha' a menos que a pessoa peça para a casa ver. " +
        "Confirme com a pessoa antes de concluir tarefas em nome dela. Editar e apagar não têm desfazer: descreva o que vai mudar, espere o sim " +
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
