// Homya 2 — os blocos do lado pessoal (lote 2A): criar hábito, marcar passo da tarefa, planos pessoais e avisos.
// Mesmo jeito dos outros blocos: a validação é pura (exportada e testada contra a regra do app em __tests__/mcp-pessoal.test.ts),
// quem grava é o cliente da PESSOA (o RLS de sempre) e cada gravação vai para o registro (h2_registro).
// Nada daqui importa de src/: o deploy só leva esta pasta. As regras copiadas dizem de onde vieram.
// Privacidade: nunca devolve e-mail nem id de outra pessoa; o que a IA cria é "só meu" por padrão; planos e avisos são da própria conta.
// @ts-ignore o Deno exige a extensão .ts; o tsc do app só aceitaria com allowImportingTsExtensions (os tipos continuam valendo no deno check)
import { dados, registrar, texto, type Ctx } from "./executar.ts";
// @ts-ignore idem
import { dm, lerId, normalizar, somarDias, type Erro, type Ferramenta, type Json } from "./blocos.ts";
/** As horas que o app oferece (HORAS_DA_MANHA e HORAS_DA_NOITE de src/dados/equipe.ts), em minutos do dia; o banco aceita só estas faixas. */
export const HORAS_DA_MANHA = [360, 420, 450, 480, 540, 600];
export const HORAS_DA_NOITE = [1200, 1230, 1260, 1290];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const minDe = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? +v.slice(0, 2) * 60 + +v.slice(3, 5) : null);
export const NOME_CASA_FAZ: Record<"meu" | "tudo" | "nada", string> = { meu: "só o que tem a ver com a pessoa", tudo: "tudo o que a casa faz", nada: "nada" };

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const ehDia = (x: unknown): x is string => {
  if (typeof x !== "string" || !DIA.test(x)) return false;
  const d = new Date(x + "T12:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x;
};
const ehErro = (x: unknown): x is Erro => typeof x === "object" && x !== null && typeof (x as Erro).erro === "string" && !("id" in x);
const NOTA = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const LEITURA = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

/* ======================================================================================================================
   O catálogo (descrições curtas: cada token da lista de ferramentas custa em toda conversa)
   ====================================================================================================================== */
export const TIPOS_DE_HABITO = ["habito", "contar", "peso", "agua", "leitura", "sono", "estudo", "respirar", "parar", "jejum", "humor", "ciclo"] as const;
const ACOES_DO_PLANO = ["marcar", "desmarcar", "registrar", "apagar_registro", "pular", "desfazer_pular"] as const;
const CATEGORIAS = ["tarefas", "compras", "contas", "metas", "mya", "lembretes"] as const;

export const FERRAMENTAS_PESSOAL: Ferramenta[] = [
  {
    name: "criar_habito",
    title: "Criar hábito",
    description:
      "Cria um hábito no Pessoal, só da pessoa por padrão. tipo habito (padrão): vezes por periodo e uma tarefa que repete, na hora. " +
      "Outros tipos usam alvo: agua ml/dia, leitura páginas/dia, sono horas (hora = acordar), estudo horas/dia (com materias), " +
      "respirar (minutos), contar, peso (com inicio), parar dias, jejum horas (vezes = dias/semana). humor e ciclo pedem o aceite de saúde no app. " +
      "Treino e dieta: montar_treino e montar_dieta.",
    inputSchema: {
      type: "object",
      properties: {
        titulo: { type: "string", maxLength: 60 },
        tipo: { type: "string", enum: [...TIPOS_DE_HABITO] },
        vezes: { type: "integer", minimum: 1, maximum: 7 },
        periodo: { type: "string", enum: ["day", "week", "month"], description: "day, week ou month" },
        hora: { type: "string", description: "HH:MM" },
        alvo: { type: "number" },
        unidade: { type: "string", maxLength: 20 },
        inicio: { type: "number", description: "peso: quanto está hoje" },
        minutos: { type: "integer", minimum: 1, maximum: 60 },
        materias: { type: "array", items: { type: "string", maxLength: 40 }, maxItems: 10 },
        so_minha: { type: "boolean", description: "padrão true" },
      },
      required: ["titulo"],
      additionalProperties: false,
    },
    annotations: NOTA,
  },
  {
    name: "marcar_passo",
    title: "Marcar passo da tarefa",
    description: "Marca (ou desmarca, com feito=false) um passo dentro de uma tarefa aberta. passo: o id ou o texto do passo (ver_tarefas mostra os passos).",
    inputSchema: {
      type: "object",
      properties: {
        tarefa_id: { type: "string" },
        passo: { type: "string", maxLength: 60 },
        feito: { type: "boolean", description: "padrão true" },
      },
      required: ["tarefa_id", "passo"],
      additionalProperties: false,
    },
    annotations: NOTA,
  },
  {
    name: "ver_planos_pessoais",
    title: "Ver planos pessoais",
    description: "Os planos pessoais da pessoa e, do escolhido (ou do único ativo), o dia: atividades, indicadores e o que falta.",
    inputSchema: {
      type: "object",
      properties: { plano_id: { type: "string" }, dia: { type: "string", description: "AAAA-MM-DD; vazio = hoje no fuso do plano" } },
      additionalProperties: false,
    },
    outputSchema: {
      type: "object",
      properties: {
        planos: { type: "array", items: { type: "object", properties: { id: { type: "string" }, nome: { type: "string" }, ativo: { type: "boolean" } }, required: ["id", "nome", "ativo"] } },
        plano: { type: ["object", "null"] },
      },
      required: ["planos", "plano"],
    },
    annotations: LEITURA,
  },
  {
    name: "mudar_plano_pessoal",
    title: "Mudar o dia do plano pessoal",
    description:
      "No dia do plano pessoal: marcar/desmarcar atividade, registrar/apagar_registro de indicador (valor), pular/desfazer_pular atividade (só hoje). " +
      "atividade e indicador: id ou nome de ver_planos_pessoais. apagar_registro pede confirmado=true.",
    inputSchema: {
      type: "object",
      properties: {
        plano_id: { type: "string" },
        acao: { type: "string", enum: [...ACOES_DO_PLANO] },
        atividade: { type: "string", maxLength: 160 },
        indicador: { type: "string", maxLength: 160 },
        valor: { type: "number" },
        dia: { type: "string", description: "AAAA-MM-DD; vazio = hoje no fuso do plano" },
        confirmado: { type: "boolean" },
      },
      required: ["plano_id", "acao"],
      additionalProperties: false,
    },
    annotations: NOTA,
  },
  {
    name: "ver_avisos",
    title: "Ver avisos",
    description: "O que a pessoa recebe de aviso no celular (categorias, limite por dia, silêncio, resumo da manhã, fechar o dia, o que a casa faz) e os próximos lembretes.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    outputSchema: {
      type: "object",
      properties: {
        categorias: { type: "array", items: { type: "object", properties: { chave: { type: "string" }, nome: { type: "string" }, ligado: { type: "boolean" } }, required: ["chave", "nome", "ligado"] } },
        avisos_por_dia: { type: "integer" },
        silencio: { type: "object", properties: { de: { type: "integer" }, ate: { type: "integer" } }, required: ["de", "ate"] },
        resumo_da_manha: { type: "boolean" },
        avisar_quando_concluo: { type: "boolean" },
        hora_resumo_da_manha: { type: "string" },
        fechar_o_dia: { type: "boolean" },
        hora_fechar_o_dia: { type: "string" },
        casa_se_mexendo: { type: "string" },
        proximos: { type: "array", items: { type: "object" } },
        agua: { type: "array", items: { type: "object" } },
        planos: { type: "array", items: { type: "object" } },
        pomodoro: { type: ["string", "null"] },
      },
      required: ["categorias", "avisos_por_dia", "silencio", "resumo_da_manha", "avisar_quando_concluo", "proximos", "agua", "planos", "pomodoro"],
    },
    annotations: LEITURA,
  },
  {
    name: "mudar_avisos",
    title: "Mudar avisos",
    description: "Muda os avisos da própria pessoa: liga/desliga uma categoria, avisos por dia (2, 4 ou 6), silêncio da noite, resumo da manhã e a hora dele, fechar o dia e a hora, o que a casa faz (casa_se_mexendo), avisar a casa quando conclui.",
    inputSchema: {
      type: "object",
      properties: {
        categoria: { type: "string", enum: [...CATEGORIAS] },
        ligado: { type: "boolean", description: "com categoria" },
        avisos_por_dia: { type: "integer", enum: [2, 4, 6] },
        silencio: { type: "string", enum: ["22-7", "21-8", "20-9"], description: "das 22h às 7h etc." },
        resumo_da_manha: { type: "boolean" },
        hora_resumo_da_manha: { type: "string", enum: HORAS_DA_MANHA.map(hhmm), description: "a hora do aviso com o dia da pessoa" },
        fechar_o_dia: { type: "boolean", description: "o aviso da noite, só quando sobrou algo de hoje" },
        hora_fechar_o_dia: { type: "string", enum: HORAS_DA_NOITE.map(hhmm) },
        casa_se_mexendo: { type: "string", enum: ["meu", "tudo", "nada"], description: "avisos do que a casa faz: meu = só o que tem a ver com a pessoa (padrão), tudo, nada" },
        avisar_quando_concluo: { type: "boolean" },
      },
      additionalProperties: false,
    },
    annotations: NOTA,
  },
];

/* ======================================================================================================================
   1. criar_habito — a regra do app: montarHabito (src/dados/regras/habitos/form.ts) e criar (src/dados/habitos.ts)
   ====================================================================================================================== */
const KIND: Record<(typeof TIPOS_DE_HABITO)[number], string> = {
  habito: "habit", contar: "count", peso: "number", agua: "water", leitura: "read", sono: "sleep", estudo: "study",
  respirar: "calm", parar: "quit", jejum: "fast", humor: "mood", ciclo: "cycle",
};
/** Os dados de saúde (DEC-M-104, v220): o banco recusa criar sem o aceite (gatilho aceite_saude_goals). Remédio: tasks com opts.rem. */
export const KINDS_DE_SAUDE = ["cycle", "mood"];
/* SO_EU_SEMPRE de form.ts: estes são sempre "Só eu" */
const SO_EU_SEMPRE = ["mood", "cycle", "quit", "fast", "diet"];
/* MAX_ATIVOS e FORA de regras/habitos/base.ts */
export const MAX_ATIVOS = 10;
const FORA_DOS_HABITOS = ["save", "debt", "steps", "meta", "rotina"];
/* CICLO de regras/habitos/ciclo.ts (a configuração de fábrica) */
const CICLO = { len: 28, dur: 5, warn: false, fw: false, next: null, mode: "track", bc: null, bcw: false, sym: [] as string[], ended: null };
const PEGAR_NO_SONO = 15; // sono.ts
const r2 = (n: number) => Math.round(n * 100) / 100; // lerNumero do app arredonda em 2 casas
const hm = (s: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(s); return m ? +m[1] * 60 + +m[2] : 0; };
const deMin = (n: number) => { n = ((Math.round(n) % 1440) + 1440) % 1440; return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`; };
const idCurto = () => crypto.randomUUID().replace(/-/g, "").slice(0, 6);
/** cadaQuantosDias de base.ts: a tarefa do hábito repete no ritmo dele. */
export const cadaQuantosDias = (n: number, per: string | null) => (per === "day" ? 1 : Math.max(1, Math.floor((per === "month" ? 30 : 7) / Math.max(1, n))));
/** mesmaTarefa de base.ts (sem acento, minúsculo, sem espaço sobrando). */
export const chaveTarefa = (t: string) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export type LinhaHabito = Record<string, unknown> & { kind: string; title: string; private: boolean };
export type HabitoLido = { kind: string; row: LinhaHabito; tarefa?: { nome: string; hora: string | null } };

/** O pedido da IA vira a linha de goals, com as mesmas regras e valores de fábrica do formulário do app (montarHabito). */
export function lerNovoHabito(a: Json, hoje: string): HabitoLido | Erro {
  const title = typeof a.titulo === "string" ? a.titulo.trim().slice(0, 60) : "";
  if (!title) return { erro: 'Mande o nome do hábito, como "Ler 20 minutos".' };
  const tipo = a.tipo === undefined || a.tipo === null ? "habito" : a.tipo;
  if (typeof tipo !== "string" || !(tipo in KIND)) return { erro: `tipo: ${TIPOS_DE_HABITO.join(", ")}.` };
  const K = KIND[tipo as keyof typeof KIND];
  const num = (v: unknown): number | null | Erro => (v === undefined || v === null ? null : typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e8 ? r2(v) : { erro: "Número inválido." });
  const alvo = num(a.alvo), inicio = num(a.inicio);
  if (alvo && typeof alvo === "object") return { erro: "alvo: um número." };
  if (inicio && typeof inicio === "object") return { erro: "inicio: um número." };
  if (a.hora !== undefined && a.hora !== null && a.hora !== "" && !(typeof a.hora === "string" && HORA.test(a.hora))) return { erro: "hora no formato HH:MM." };
  const hora = typeof a.hora === "string" && HORA.test(a.hora) ? a.hora : null;
  const vezes = a.vezes === undefined || a.vezes === null ? null : Number.isInteger(a.vezes) && (a.vezes as number) >= 1 && (a.vezes as number) <= 7 ? (a.vezes as number) : -1;
  if (vezes === -1) return { erro: "vezes: um número inteiro de 1 a 7." };
  if (a.periodo !== undefined && a.periodo !== null && !["day", "week", "month"].includes(a.periodo as string)) return { erro: "periodo: day, week ou month." };
  if (a.so_minha !== undefined && typeof a.so_minha !== "boolean") return { erro: "so_minha: true ou false." };
  const priv = a.so_minha !== false || SO_EU_SEMPRE.includes(K);
  const base: LinhaHabito = { kind: K, title, emoji: null, private: priv, contrib: "me", contributors: [], due: null, start_value: null, unit: null, period: null, task_title: null, steps: null };
  let row: LinhaHabito, tarefa: HabitoLido["tarefa"];
  const A = alvo as number | null;

  if (K === "habit") {
    if (vezes === null) return { erro: "vezes: quantas vezes no período (1 a 7)." };
    const per = (a.periodo as string | undefined) ?? "week";
    // o mesmo teto do criar_habito do chat (lerHabito): por dia, no máximo 3
    const T = per === "day" ? Math.min(vezes, 3) : vezes;
    row = { ...base, target: T, start_value: null, unit: null, period: per, task_title: null };
    tarefa = { nome: title.slice(0, 80), hora };
  } else if (K === "count" || K === "number") {
    if (A === null) return { erro: K === "number" ? "alvo: aonde quer chegar, como 75." : "alvo: quanto quer alcançar, como 12." };
    if (K === "count" && A <= 0) return { erro: "alvo: um valor maior que zero." };
    if (K === "number" && inicio === null) return { erro: "inicio: quanto está hoje, como 80." };
    const un = typeof a.unidade === "string" ? a.unidade.trim().slice(0, 20) : K === "number" ? "kg" : "";
    row = { ...base, target: A, start_value: inicio as number | null, unit: un || null, period: null, task_title: null };
  } else if (K === "water") {
    const ml = Math.round(A ?? 2000);
    if (!(ml >= 500 && ml <= 6000)) return { erro: "alvo: quanto beber por dia, de 500 a 6000 ml." };
    row = { ...base, target: ml, unit: "ml", period: "day", cfg: { cup: 250, every: 120, from: "08:00", to: "22:00" } };
  } else if (K === "mood") {
    row = { ...base, target: 7, period: "week", private: true, cfg: {} };
  } else if (K === "calm") {
    const min = a.minutos === undefined || a.minutos === null ? 5 : Number(a.minutos);
    if (!(Number.isInteger(min) && min >= 1 && min <= 60)) return { erro: "minutos: de 1 a 60." };
    // o app só oferece 1 por dia, 2 por dia ou 5 por semana (cfreq)
    const [target, period] = a.periodo === "week" ? [5, "week"] : (vezes ?? 1) >= 2 ? [2, "day"] : [1, "day"];
    row = { ...base, target, unit: "vezes", period, cfg: { mode: "breathe", min } };
  } else if (K === "read") {
    const t = Math.round(A ?? 20);
    if (!(t >= 1 && t <= 500)) return { erro: "alvo: de 1 a 500 páginas por dia." };
    row = { ...base, target: t, unit: "páginas", period: "day", cfg: { books: [], cur: null } };
  } else if (K === "quit") {
    const t = Math.round(A ?? 30);
    if (!(t >= 1 && t <= 3650)) return { erro: "alvo: de 1 a 3650 dias." };
    row = { ...base, target: t, unit: "dias", period: null, private: true, cfg: { since: hoje, cost: undefined } };
  } else if (K === "fast") {
    const h = Math.round(A ?? 16), d = vezes ?? 5;
    if (!(h >= 8 && h <= 72)) return { erro: "alvo: de 8 a 72 horas de jejum." };
    row = { ...base, target: d, unit: "dias", period: "week", private: true, cfg: { h, on: null } };
  } else if (K === "cycle") {
    const len = Math.round(A ?? 28);
    if (!(len >= 20 && len <= 45)) return { erro: "alvo: o ciclo costuma ter de 20 a 45 dias." };
    row = { ...base, target: len, unit: "dias", private: true, cfg: { ...CICLO, len, dur: 5, bc: null, next: null } };
  } else if (K === "sleep") {
    const horas = A ?? 8;
    if (!(horas >= 4 && horas <= 12)) return { erro: "alvo: quantas horas de sono, de 4 a 12." };
    const wake = hora ?? "07:00"; // planoSono, modo por horas
    row = { ...base, target: horas, unit: "h", period: "week", sleep: { mode: "hours", bed: deMin(hm(wake) - horas * 60 - PEGAR_NO_SONO), wake, days: [0, 1, 2, 3, 4, 5, 6] } };
  } else {
    // study
    const lista = (Array.isArray(a.materias) ? a.materias : []).map(x => String(x ?? "").trim().slice(0, 40)).filter(Boolean).slice(0, 10);
    if (!lista.length) return { erro: "materias: pelo menos uma matéria." };
    const H = A ?? 2;
    if (!(H > 0 && H <= 16)) return { erro: "alvo: as horas por dia, até 16." };
    const subj = lista.filter((n, i) => lista.findIndex(x => x.toLowerCase() === n.toLowerCase()) === i).map(n => ({ id: idCurto(), n }));
    row = { ...base, target: H, unit: "h", period: "day", due: null, cfg: { subj, focus: 25, pause: 5, exam: null, mode: "wd", rev: undefined } };
  }
  // como no fim de montarHabito: sem porquê nem cor, a configuração fica como está
  const c = { ...((row.cfg as Json | undefined) || {}) };
  if (Object.keys(c).length) row.cfg = c;
  return { kind: K, row, tarefa };
}

/** A tarefa que nasce com o hábito ("@nova" do app): só sua quando o hábito é só seu; senão, de quem criou. */
export function linhaDaTarefaDoHabito(t: { nome: string; hora: string | null }, row: LinhaHabito, casa: string, eu: string, hoje: string) {
  return {
    household_id: casa, title: t.nome.slice(0, 80), due_date: hoje, due_time: t.hora || null,
    recurrence_days: cadaQuantosDias(Number(row.target || 1), (row.period as string) || "week"), points: 10,
    created_by: eu, private: row.private, assigned_to: row.private ? null : eu, opts: null,
  };
}
/** A linha de goals como o criar do app grava (os padrões, a linha do formulário, a tarefa ligada e cfg.mk). */
export function linhaDoHabito(row: LinhaHabito, taskTitle: string | null, cfg: Json | null, casa: string, eu: string) {
  return {
    target: null, start_value: null, unit: null, period: null, due: null, contrib: "me", contributors: [], bill_id: null, steps: null, sleep: null, emoji: null,
    ...row, task_title: taskTitle, cfg, household_id: casa, created_by: eu, status: "active", done_at: null,
  };
}

/** aceite_saude() da própria pessoa (v220). null = não deu para saber. */
export async function temAceiteSaude(c: Ctx): Promise<boolean | null> {
  const { data, error } = await c.db.rpc("aceite_saude");
  if (error) return null;
  return !!(data as { aceito?: boolean } | null)?.aceito;
}
export const SEM_ACEITE =
  "Ciclo, humor e remédios são dados de saúde: antes do primeiro, a pessoa precisa aceitar no app (ao abrir o ciclo, o humor ou um remédio novo, o Homya pede o aceite). " +
  "Não dá para aceitar por aqui. Depois do aceite, peça de novo.";

async function criarHabito(c: Ctx, a: Json) {
  const h = lerNovoHabito(a, c.hoje);
  if ("erro" in h) return texto(h.erro, true);
  if (KINDS_DE_SAUDE.includes(h.kind)) {
    const ok = await temAceiteSaude(c);
    if (ok === null) return texto("Não deu para conferir o aceite de dados de saúde agora. Tente de novo.", true);
    if (!ok) return texto(SEM_ACEITE, true);
  }
  // até 10 hábitos ativos (o FormHabito do app recusa o 11º)
  const { data: gs, error: eG } = await c.db.from("goals").select("id,kind").eq("household_id", c.casa).eq("created_by", c.eu).eq("status", "active").limit(200);
  if (eG) return texto("Não deu para ler os hábitos agora.", true);
  if ((gs ?? []).filter(g => !FORA_DOS_HABITOS.includes(g.kind as string)).length >= MAX_ATIVOS)
    return texto(`A pessoa já tem ${MAX_ATIVOS} hábitos ativos: pause ou conclua um para começar outro (pausar_habito).`, true);
  let taskTitle: string | null = null, cfg = (h.row.cfg as Json | undefined) ?? null, novaTarefa: ReturnType<typeof linhaDaTarefaDoHabito> | null = null;
  if (h.tarefa) {
    // a tarefa de mesmo nome que já está aberta passa a contar no hábito; senão nasce uma que repete
    const { data: ts } = await c.db.from("tasks").select("title").eq("household_id", c.casa).eq("status", "open").limit(500);
    const ex = (ts ?? []).find(t => chaveTarefa(t.title as string) === chaveTarefa(h.tarefa!.nome));
    if (ex) taskTitle = ex.title as string;
    else {
      novaTarefa = linhaDaTarefaDoHabito(h.tarefa, h.row, c.casa, c.eu, c.hoje);
      taskTitle = novaTarefa.title;
      cfg = { ...(cfg || {}), mk: [novaTarefa.title] };
    }
  }
  const { data, error } = await c.db.from("goals").insert(linhaDoHabito(h.row, taskTitle, cfg, c.casa, c.eu)).select("id").single();
  if (error) return texto(error.code === "42501" && KINDS_DE_SAUDE.includes(h.kind) ? SEM_ACEITE : "O Homya recusou o hábito.", true);
  if (novaTarefa) {
    const { error: eT } = await c.db.from("tasks").insert(novaTarefa);
    if (eT) {
      // sem a tarefa, o hábito não fica pela metade
      await c.db.from("goals").delete().eq("id", data.id).eq("created_by", c.eu);
      return texto("O Homya recusou a tarefa do hábito; nada foi criado.", true);
    }
  }
  await registrar(c, "criar_habito", `Criou o hábito "${h.row.title}"`, "goals", data.id);
  const r = h.row;
  const ritmo = h.kind === "habit" ? ` (${r.target}x por ${({ day: "dia", week: "semana", month: "mês" } as Record<string, string>)[r.period as string]})` : r.target !== null && r.unit ? ` (alvo ${r.target} ${r.unit})` : "";
  const t = novaTarefa ? ` Tarefa "${novaTarefa.title}" a cada ${novaTarefa.recurrence_days} dia${novaTarefa.recurrence_days === 1 ? "" : "s"}${novaTarefa.due_time ? " às " + novaTarefa.due_time : ""}.` : taskTitle ? ` Conta junto com a tarefa "${taskTitle}".` : "";
  return texto(`Hábito criado: "${r.title}"${ritmo}${r.private ? ", só seu" : ", a casa vê"}.${t} id ${data.id}`);
}

/* ======================================================================================================================
   2. marcar_passo — marcarPasso (src/dados/tarefas.ts) com marcarComTempo e podeMudar (src/dados/regras/tarefas.ts)
   ====================================================================================================================== */
export type Passo = { id: string; t: string; done: boolean; u?: string; r?: boolean; [k: string]: unknown };
type Membro = { user_id: string; role: string | null };
type TarefaDoPasso = { private: boolean | null; created_by: string | null; assigned_to: string | null };

/** O passo pelo id ou pelo texto (sem diferença de acento e maiúscula). */
export function acharPasso(passos: Passo[], alvo: string): Passo | Erro {
  const p = passos.find(x => x.id === alvo) ?? passos.find(x => normalizar(String(x.t ?? "")) === normalizar(alvo));
  return p ?? { erro: passos.length ? `Passo não encontrado. Os passos: ${passos.map(x => `"${x.t}"`).join(", ")}.` : "Esta tarefa não tem passos." };
}
/** Marca ou desmarca como o app (marcarComTempo sem cronômetro: desmarcar tira o tempo s/at). null = já estava assim. */
export function marcarPasso(passos: Passo[], id: string, feito: boolean): Passo[] | null {
  const p = passos.find(x => x.id === id);
  if (!p || !!p.done === feito) return null;
  return passos.map(x => {
    if (x.id !== id) return x;
    if (!feito) { const { s: _s, at: _at, ...resto } = x; return { ...resto, done: false } as Passo; }
    return { ...x, done: true };
  });
}
/** podeMudar de src/dados/regras/tarefas.ts: só quem criou muda (a sua, a só sua, a de quem saiu da casa, não sendo dependente;
 *  o responsável muda a de um dependente). */
export function podeMudarTarefa(t: TarefaDoPasso, eu: string, membros: Membro[]): boolean {
  if (t.private || !t.created_by || t.created_by === eu) return true;
  const dep = (m?: Membro) => m?.role === "dependent";
  const euM = membros.find(m => m.user_id === eu), por = membros.find(m => m.user_id === t.created_by);
  if (!por) return !dep(euM);
  return !dep(euM) && dep(por);
}
/** Quem pode mudar a tarefa marca qualquer passo; além disso, o passo que é seu e o de ninguém na tarefa que está com você
 *  (o Hoje mostra esses para marcar: passosNoHoje). */
export function podeMarcarPasso(t: TarefaDoPasso, p: Passo, eu: string, membros: Membro[]): boolean {
  if (p.u === eu) return true;
  if (!p.u && t.assigned_to === eu) return true;
  return podeMudarTarefa(t, eu, membros);
}
/** Vários cômodos (r: true): o último marcado conclui a tarefa, como no app. */
export const fechaATarefa = (ps: Passo[]) => ps.length > 1 && ps.every(p => p.r && p.done);

async function marcarPassoNaTarefa(c: Ctx, a: Json) {
  const id = lerId(a.tarefa_id);
  if (!id) return texto("tarefa_id inválido: pegue o id em ver_tarefas.", true);
  const alvo = typeof a.passo === "string" ? a.passo.trim() : "";
  if (!alvo || alvo.length > 60) return texto("passo: o id ou o texto do passo.", true);
  if (a.feito !== undefined && typeof a.feito !== "boolean") return texto("feito: true ou false.", true);
  const feito = a.feito !== false;
  const { data: t } = await c.db.from("tasks").select("id,title,status,private,created_by,assigned_to,subtasks").eq("id", id).eq("household_id", c.casa).maybeSingle();
  if (!t) return texto("Tarefa não encontrada: pegue o id em ver_tarefas.", true);
  if (t.status !== "open") return texto(`"${t.title}" já foi feita: reabra antes (reabrir_tarefa).`, true);
  const passos = (Array.isArray(t.subtasks) ? t.subtasks : []) as Passo[];
  const p = acharPasso(passos, alvo);
  if (ehErro(p)) return texto(p.erro, true);
  const { data: ms } = await c.db.from("members").select("user_id,role").eq("household_id", c.casa).limit(50);
  if (!podeMarcarPasso(t as TarefaDoPasso, p, c.eu, (ms ?? []) as Membro[])) return texto(`Esse passo de "${t.title}" é de outra pessoa da casa: só ela marca.`, true);
  const depois = marcarPasso(passos, p.id, feito);
  if (!depois) return texto(`"${p.t}" já estava ${feito ? "feito" : "por fazer"}.`);
  const { data, error } = await c.db.from("tasks").update({ subtasks: depois, updated_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error || !data?.length) return texto("O Homya recusou marcar o passo.", true);
  let fechou = false;
  if (feito && fechaATarefa(depois)) {
    const { error: eC } = await c.db.rpc("complete_task", { p_task_id: id, p_today: c.hoje, p_done_at: new Date().toISOString() });
    fechou = !eC;
  }
  await registrar(c, "marcar_passo", `${feito ? "Marcou" : "Desmarcou"} "${p.t}" em "${t.title}"`, "tasks", id);
  const feitos = depois.filter(x => x.done).length;
  return texto(`${feito ? "Passo feito" : "Volta a faltar"}: "${p.t}" (${feitos}/${depois.length} em "${t.title}").${fechou ? " Era o último: a tarefa foi concluída." : ""}`);
}

/* ======================================================================================================================
   3. Planos pessoais — leitura como src/dados/planosPessoais.ts; regras de src/dados/regras/planosPessoais.ts;
      mudanças só pelas RPCs que o app manda pela faixa privada da fila (personal_plan_compare_record e personal_plan_set_skipped)
   ====================================================================================================================== */
type Obj = Record<string, unknown>;
export type AtividadePlano = { id: string; name: string; dayTypeIds: string[]; time: string | null; durationMinutes: number | null; fromDay: number; toDay: number | null; recordMode: string; metricId: string | null; optional: boolean; requiresClearance: boolean };
export type MetricaPlano = { id: string; name: string; kind: string; unit: string; min: number; max: number | null; frequency: string };
export type PlanoLido = {
  id: string; name: string; startDate: string | null; cycleAnchorDate: string | null; durationDays: number | null; timezone: string;
  dayTypes: { id: string; name: string }[]; cycle: string[]; phases: { id: string; name: string; fromDay: number; toDay: number }[];
  activities: AtividadePlano[]; metrics: MetricaPlano[]; checkInFrequency: string;
};
const s = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const n = (v: unknown, d: number | null = null) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const arr = (v: unknown) => (Array.isArray(v) ? v.filter(x => x && typeof x === "object") as Obj[] : []);
/** O modelo guardado (document.plan), já conferido pelo banco ao gravar (personal_plan_assert_document): aqui só lê, sem confiar no formato. */
export function lerDocumentoPlano(doc: unknown): PlanoLido | null {
  const p = doc && typeof doc === "object" ? (doc as Obj).plan : null;
  if (!p || typeof p !== "object") return null;
  const o = p as Obj;
  const plano: PlanoLido = {
    id: s(o.id), name: s(o.name, "Plano pessoal"), startDate: ehDia(o.startDate) ? o.startDate : null, cycleAnchorDate: ehDia(o.cycleAnchorDate) ? o.cycleAnchorDate : null,
    durationDays: n(o.durationDays), timezone: s(o.timezone, "America/Sao_Paulo"),
    dayTypes: arr(o.dayTypes).map(x => ({ id: s(x.id), name: s(x.name) })),
    cycle: Array.isArray(o.cycle) ? o.cycle.filter((x): x is string => typeof x === "string") : [],
    phases: arr(o.phases).map(x => ({ id: s(x.id), name: s(x.name), fromDay: n(x.fromDay, 1)!, toDay: n(x.toDay, 1)! })),
    activities: arr(o.activities).map(x => ({
      id: s(x.id), name: s(x.name), dayTypeIds: Array.isArray(x.dayTypeIds) ? x.dayTypeIds.filter((y): y is string => typeof y === "string") : [],
      time: typeof x.time === "string" && HORA.test(x.time) ? x.time : null, durationMinutes: n(x.durationMinutes), fromDay: n(x.fromDay, 1)!, toDay: n(x.toDay),
      recordMode: s(x.recordMode, "none"), metricId: typeof x.metricId === "string" ? x.metricId : null, optional: x.optional === true, requiresClearance: x.requiresClearance === true,
    })),
    metrics: arr(o.metrics).map(x => ({ id: s(x.id), name: s(x.name), kind: s(x.kind), unit: s(x.unit), min: n(x.min, 0)!, max: n(x.max), frequency: s(x.frequency, "daily") })),
    checkInFrequency: s(o.checkInFrequency, "off"),
  };
  try { new Intl.DateTimeFormat("pt-BR", { timeZone: plano.timezone }); } catch { plano.timezone = "America/Sao_Paulo"; }
  return plano;
}
const diasCivis = (a: string, b: string) => (Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000;
/** diaDoPlano: a data civil no fuso do plano, nunca no do aparelho. */
export function diaDoPlano(fuso: string, agora = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(agora);
  return ["year", "month", "day"].map(k => (partes.find(p => p.type === k)?.value ?? "").padStart(k === "year" ? 4 : 2, "0")).join("-");
}
/** periodoDoIndicador: o semanal conta da segunda-feira. */
export function periodoDoIndicador(dia: string, frequencia: string): string {
  const d = new Date(dia + "T00:00:00Z");
  return frequencia === "weekly" ? somarDias(dia, -((d.getUTCDay() + 6) % 7)) : dia;
}
/** preverDiaPlano: o número do dia, o tipo, as fases e as atividades (as condicionadas nunca aparecem disponíveis). */
export function preverDia(p: PlanoLido, dia: string) {
  if (p.startDate === null || p.cycleAnchorDate === null || !p.cycle.length) return { estado: "confirmar-datas" as const };
  const numeroDia = diasCivis(p.startDate, dia) + 1;
  if (numeroDia < 1 || (p.durationDays !== null && numeroDia > p.durationDays)) return { estado: "fora-do-plano" as const };
  const desl = diasCivis(p.cycleAnchorDate, dia);
  const tipoId = p.cycle[((desl % p.cycle.length) + p.cycle.length) % p.cycle.length];
  const atividades = p.activities.filter(a => (a.dayTypeIds.length === 0 || a.dayTypeIds.includes(tipoId)) && a.fromDay <= numeroDia && (a.toDay === null || numeroDia <= a.toDay));
  return {
    estado: "previa" as const, numeroDia, tipo: p.dayTypes.find(t => t.id === tipoId) ?? { id: tipoId, name: tipoId },
    fases: p.phases.filter(f => f.fromDay <= numeroDia && numeroDia <= f.toDay),
    atividades: atividades.filter(a => !a.requiresClearance),
    condicionadas: atividades.filter(a => a.requiresClearance),
  };
}
/** valorDeMetrica: zero é observação; a escala é inclusiva; contagem só inteira. */
export function valorDoIndicador(m: { min: number; max: number | null; kind: string }, v: unknown): number | Erro {
  if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 1e15) return { erro: "valor: um número." };
  if (v < m.min || (m.max !== null && v > m.max)) return { erro: `valor fora da escala (${m.min} a ${m.max ?? "sem limite"}).` };
  if (m.kind === "count" && !Number.isInteger(v)) return { erro: "valor: este indicador conta inteiros." };
  return v;
}
const porNomeOuId = <T extends { id: string; name: string }>(xs: T[], alvo: string) => xs.find(x => x.id === alvo) ?? xs.find(x => normalizar(x.name) === normalizar(alvo)) ?? null;

type Serie = { id: string; metric_id: string; frequency: string; kind: string; unit: string; min_value: number; max_value: number | null };
type DiaDoPlano = {
  plano: { id: string; nome: string; status: string }; rev: number; modelo: PlanoLido; dia: string; hoje: string;
  series: Serie[]; valores: Map<string, number>; feitas: Set<string>; puladas: Map<string, number>; versoes: Map<string, number>;
  horarios: Map<string, { time: string | null; dur: number | null }>; ligadas: Set<string>;
};

async function listarPlanos(c: Ctx) {
  const r = await c.db.from("personal_plans").select("id,status,current_revision,updated_at,personal_plan_revisions!personal_plans_revision_fk(nome:document->plan->>name)")
    .eq("owner_id", c.eu).order("updated_at", { ascending: false }).limit(50);
  if (r.error) return null;
  return (r.data ?? []).map(x => {
    const rel = (x as Obj).personal_plan_revisions, lig = Array.isArray(rel) ? rel[0] : rel;
    const nome = lig && typeof lig === "object" && typeof (lig as Obj).nome === "string" ? (lig as Obj).nome as string : "Plano pessoal";
    return { id: x.id as string, nome, status: x.status as string, revisao: Number(x.current_revision) };
  });
}

/** O dia do plano como o app lê (lerDiaPlano): a revisão que vale no dia, as séries dela, os registros, as feitas, as exceções e os vínculos. */
async function lerDiaDoPlano(c: Ctx, plano: { id: string; nome: string; status: string; revisao: number }, pedido: unknown): Promise<DiaDoPlano | Erro> {
  const ult = await c.db.from("personal_plan_revisions").select("document").eq("owner_id", c.eu).eq("plan_id", plano.id).eq("revision", plano.revisao).maybeSingle();
  if (ult.error) return { erro: "Não deu para ler o plano agora." };
  const fuso = lerDocumentoPlano(ult.data?.document)?.timezone ?? c.tz;
  const hoje = diaDoPlano(fuso);
  if (pedido !== undefined && pedido !== null && pedido !== "" && !ehDia(pedido)) return { erro: "dia no formato AAAA-MM-DD." };
  const dia = ehDia(pedido) ? pedido : hoje;
  const r = await c.db.from("personal_plan_revisions").select("revision,effective_on,document").eq("owner_id", c.eu).eq("plan_id", plano.id).lte("effective_on", dia)
    .order("effective_on", { ascending: false }).order("revision", { ascending: false }).limit(1).maybeSingle();
  if (r.error) return { erro: "Não deu para ler o plano agora." };
  const modelo = r.data ? lerDocumentoPlano(r.data.document) : null;
  if (!r.data || !modelo) return { erro: `"${plano.nome}" ainda não vale em ${dm(dia)}.` };
  const rev = Number(r.data.revision);
  const vazio: DiaDoPlano = { plano, rev, modelo, dia, hoje, series: [], valores: new Map(), feitas: new Set(), puladas: new Map(), versoes: new Map(), horarios: new Map(), ligadas: new Set() };
  if (dia > hoje) return vazio; // prévia do futuro: só a revisão, sem registros
  const [se, en, at, ex, li] = await Promise.all([
    c.db.from("personal_plan_series").select("id,metric_id,frequency,kind,unit,min_value,max_value").eq("owner_id", c.eu).eq("plan_id", plano.id).lte("introduced_revision", rev)
      .or("retired_revision.is.null,retired_revision.gt." + rev).limit(128),
    c.db.from("personal_plan_entries").select("series_id,period_start,value").eq("owner_id", c.eu).eq("plan_id", plano.id).in("period_start", [dia, periodoDoIndicador(dia, "weekly")]).limit(256),
    c.db.from("personal_plan_activity_entries").select("activity_id").eq("owner_id", c.eu).eq("plan_id", plano.id).eq("on_day", dia).limit(256),
    c.db.from("personal_plan_day_overrides").select("activity_id,revision,version,active,skipped,time_of_day,duration_minutes").eq("owner_id", c.eu).eq("plan_id", plano.id).eq("on_day", dia).limit(256),
    c.db.from("personal_plan_habit_links").select("series_id,starts_on,ends_before").eq("owner_id", c.eu).eq("plan_id", plano.id).limit(1000),
  ]);
  if (se.error || en.error || at.error || ex.error || li.error) return { erro: "Não deu para ler o dia do plano agora." };
  const series = (se.data ?? []).map(x => ({ ...x, min_value: Number(x.min_value), max_value: x.max_value === null ? null : Number(x.max_value) })) as Serie[];
  for (const e of en.data ?? []) {
    const sr = series.find(x => x.id === e.series_id);
    if (sr && e.period_start === periodoDoIndicador(dia, sr.frequency)) vazio.valores.set(sr.id, Number(e.value));
  }
  vazio.series = series;
  for (const a of at.data ?? []) vazio.feitas.add(a.activity_id as string);
  for (const o of ex.data ?? []) {
    vazio.versoes.set(o.activity_id as string, Number(o.version));
    if (o.skipped && Number(o.revision) === rev) vazio.puladas.set(o.activity_id as string, Number(o.version));
    if (o.active && Number(o.revision) === rev) vazio.horarios.set(o.activity_id as string, { time: (o.time_of_day as string | null) ?? null, dur: (o.duration_minutes as number | null) ?? null });
  }
  const ligadas = (li.data ?? []).filter(v => (v.starts_on as string) <= dia && (v.ends_before === null || dia < (v.ends_before as string)) && series.some(x => x.id === v.series_id)).map(v => v.series_id as string);
  vazio.ligadas = new Set(ligadas);
  if (ligadas.length) {
    // o valor vinculado vem do hábito (água, sono…), lido pela função do banco, sem copiar para o plano
    const v = await c.db.rpc("personal_plan_habit_values", { p_plan: plano.id, p_series: ligadas, p_inicio: dia, p_fim: dia });
    for (const x of (v.data ?? []) as { series_id: string; estado: string; valor: number | null }[]) if (x.estado === "registrado" && x.valor !== null) vazio.valores.set(x.series_id, Number(x.valor));
  }
  return vazio;
}

/** O dia do plano para a conversa e para o structuredContent (pura: testada sem banco). */
export function estruturaDoDiaDoPlano(d: Pick<DiaDoPlano, "modelo" | "dia" | "hoje" | "series" | "valores" | "feitas" | "puladas" | "horarios" | "ligadas">) {
  const prev = preverDia(d.modelo, d.dia);
  if (prev.estado !== "previa") return { dia: d.dia, estado: prev.estado, numero_dia: null, tipo_do_dia: null, fase: null, atividades: [], indicadores: [], falta: [] as string[] };
  const passado = d.dia <= d.hoje;
  const atividades = prev.atividades.filter(a => a.recordMode !== "link").map(a => {
    const h = d.horarios.get(a.id);
    return { id: a.id, nome: a.name, hora: h ? h.time : a.time, modo: a.recordMode, opcional: a.optional, feita: d.feitas.has(a.id), pulada: d.puladas.has(a.id) };
  });
  const indicadores = d.series.flatMap(sr => {
    const m = d.modelo.metrics.find(x => x.id === sr.metric_id);
    if (!m || (d.modelo.checkInFrequency === "off" && m.kind === "rating")) return [];
    return [{ id: m.id, nome: m.name, unidade: sr.unit, frequencia: sr.frequency === "weekly" ? "semanal" : "diário", min: sr.min_value, max: sr.max_value, valor: d.valores.get(sr.id) ?? null, do_habito: d.ligadas.has(sr.id) }];
  });
  const falta = passado
    ? [
      ...atividades.filter(a => a.modo === "done" && !a.feita && !a.pulada && !a.opcional).map(a => a.nome),
      ...indicadores.filter(i => i.frequencia === "diário" && i.valor === null && !i.do_habito).map(i => i.nome),
    ]
    : [];
  return { dia: d.dia, estado: "previa" as const, numero_dia: prev.numeroDia, tipo_do_dia: prev.tipo.name, fase: prev.fases[0]?.name ?? null, atividades, indicadores, falta };
}

function textoDoDiaDoPlano(nome: string, e: ReturnType<typeof estruturaDoDiaDoPlano>) {
  if (e.estado === "fora-do-plano") return `"${nome}": ${dm(e.dia)} está fora do plano.`;
  if (e.estado === "confirmar-datas") return `"${nome}": o plano ainda não tem as datas de início confirmadas.`;
  const linhas = e.atividades.map(a => `- ${a.hora ? a.hora + " " : ""}${a.nome}${a.opcional ? " (opcional)" : ""}${a.feita ? " ✓" : a.pulada ? " (pulada)" : ""} · id ${a.id}`);
  const ind = e.indicadores.map(i => `- ${i.nome}: ${i.valor === null ? "sem registro" : `${i.valor} ${i.unidade}`}${i.do_habito ? " (vem do hábito)" : ""} · id ${i.id}`);
  return `"${nome}", ${dm(e.dia)}: dia ${e.numero_dia}${e.tipo_do_dia ? ` (${e.tipo_do_dia})` : ""}${e.fase ? `, fase ${e.fase}` : ""}.` +
    (linhas.length ? `\nAtividades:\n${linhas.join("\n")}` : "\nNenhuma atividade neste dia.") +
    (ind.length ? `\nIndicadores:\n${ind.join("\n")}` : "") + (e.falta.length ? `\nFalta: ${e.falta.join(", ")}.` : "");
}

async function verPlanos(c: Ctx, a: Json) {
  const ps = await listarPlanos(c);
  if (!ps) return texto("Não deu para ler os planos agora.", true);
  const planos = ps.map(p => ({ id: p.id, nome: p.nome, ativo: p.status === "active" }));
  if (!ps.length) return dados("A pessoa não tem planos pessoais no Homya.", { planos, plano: null });
  let alvo = null as (typeof ps)[number] | null;
  if (a.plano_id !== undefined && a.plano_id !== null && a.plano_id !== "") {
    const id = lerId(a.plano_id);
    alvo = id ? ps.find(p => p.id === id) ?? null : null;
    if (!alvo) return texto("Plano não encontrado: veja os ids em ver_planos_pessoais sem plano_id.", true);
  } else {
    const ativos = ps.filter(p => p.status === "active");
    alvo = ativos.length === 1 ? ativos[0] : null;
  }
  const lista = `Planos: ${planos.map(p => `"${p.nome}"${p.ativo ? "" : " (pausado)"} · id ${p.id}`).join("; ")}.`;
  if (!alvo) return dados(`${lista} Diga qual ver (plano_id).`, { planos, plano: null });
  const d = await lerDiaDoPlano(c, alvo, a.dia);
  if ("erro" in d) return texto(d.erro, true);
  const e = estruturaDoDiaDoPlano(d);
  return dados(`${ps.length > 1 ? lista + "\n" : ""}${textoDoDiaDoPlano(alvo.nome, e)}`, { planos, plano: { id: alvo.id, nome: alvo.nome, ...e } });
}

export type MudancaDoPlano =
  | { tipo: "atividade"; acao: "marcar" | "desmarcar" | "pular" | "desfazer_pular"; atividade: string; dia: string | null }
  | { tipo: "indicador"; acao: "registrar" | "apagar_registro"; indicador: string; valor: number | null; dia: string | null };
/** A entrada de mudar_plano_pessoal (pura). */
export function lerMudarPlanoPessoal(a: Json): (MudancaDoPlano & { plano: string }) | Erro {
  const plano = lerId(a.plano_id);
  if (!plano) return { erro: "plano_id inválido: pegue o id em ver_planos_pessoais." };
  if (!ACOES_DO_PLANO.includes(a.acao as (typeof ACOES_DO_PLANO)[number])) return { erro: `acao: ${ACOES_DO_PLANO.join(", ")}.` };
  if (a.dia !== undefined && a.dia !== null && a.dia !== "" && !ehDia(a.dia)) return { erro: "dia no formato AAAA-MM-DD." };
  const dia = ehDia(a.dia) ? a.dia : null;
  const acao = a.acao as (typeof ACOES_DO_PLANO)[number];
  if (acao === "registrar" || acao === "apagar_registro") {
    const indicador = typeof a.indicador === "string" ? a.indicador.trim() : "";
    if (!indicador) return { erro: "indicador: o id ou o nome do indicador (ver_planos_pessoais)." };
    if (acao === "apagar_registro" && a.confirmado !== true) return { erro: "Apagar o registro pede confirmado=true, depois do sim da pessoa." };
    if (acao === "registrar" && (typeof a.valor !== "number" || !Number.isFinite(a.valor))) return { erro: "valor: o número a registrar." };
    return { plano, tipo: "indicador", acao, indicador, valor: acao === "registrar" ? (a.valor as number) : null, dia };
  }
  const atividade = typeof a.atividade === "string" ? a.atividade.trim() : "";
  if (!atividade) return { erro: "atividade: o id ou o nome da atividade (ver_planos_pessoais)." };
  return { plano, tipo: "atividade", acao, atividade, dia };
}

/** Os argumentos das RPCs, como operacaoComparar e operacaoPular do app montam (o banco confere revisão, versão e o estado de antes). */
export function argsDoMarcar(eu: string, plano: string, rev: number, dia: string, atividade: string, feita: boolean, antes: boolean, pedido: string) {
  return { p_owner: eu, p_plan: plano, p_revision: rev, p_request: pedido, p_action: "activity", p_payload: { activity: atividade, day: dia, done: feita }, p_before: antes, p_undo_of: null };
}
export function argsDoRegistro(eu: string, plano: string, rev: number, dia: string, serie: string, valor: number | null, antes: number | null, pedido: string) {
  return {
    p_owner: eu, p_plan: plano, p_revision: rev, p_request: pedido, p_action: valor === null ? "clear-record" : "record",
    p_payload: valor === null ? { series: serie, day: dia } : { series: serie, day: dia, value: valor }, p_before: antes, p_undo_of: null,
  };
}
export function argsDoPular(eu: string, plano: string, rev: number, dia: string, atividade: string, versao: number, pular: boolean, pedido: string) {
  return { p_owner: eu, p_request: pedido, p_plan: plano, p_revision: rev, p_day: dia, p_activity: atividade, p_version: versao, p_skipped: pular };
}
/* as recusas do banco já vêm em português e sem dado nenhum ("Somente o dia atual pode ser alterado."); o resto vira frase geral */
const recusaDoPlano = (e: { code?: string; message?: string }) =>
  e.code === "40001" ? "O plano mudou agora: leia de novo com ver_planos_pessoais e tente outra vez."
    : e.code === "22023" && e.message && e.message.length <= 80 ? `O Homya recusou: ${e.message}` : "O Homya recusou a mudança no plano.";

async function mudarPlano(c: Ctx, a: Json) {
  const m = lerMudarPlanoPessoal(a);
  if ("erro" in m) return texto(m.erro, true);
  const ps = await listarPlanos(c);
  if (!ps) return texto("Não deu para ler os planos agora.", true);
  const plano = ps.find(p => p.id === m.plano);
  if (!plano) return texto("Plano não encontrado: veja em ver_planos_pessoais.", true);
  if (plano.status !== "active") return texto(`"${plano.nome}" não está ativo.`, true);
  const d = await lerDiaDoPlano(c, plano, m.dia);
  if ("erro" in d) return texto(d.erro, true);
  if (d.dia > d.hoje) return texto("Não dá para registrar um dia que ainda não chegou.", true);
  const prev = preverDia(d.modelo, d.dia);
  if (prev.estado !== "previa") return texto(`${dm(d.dia)} está fora do plano.`, true);
  const pedido = crypto.randomUUID();
  if (m.tipo === "indicador") {
    const met = porNomeOuId(d.modelo.metrics, m.indicador);
    const sr = met ? d.series.find(x => x.metric_id === met.id) : null;
    if (!met || !sr) return texto(`Indicador não encontrado neste dia. Os indicadores: ${d.modelo.metrics.map(x => `"${x.name}"`).join(", ") || "nenhum"}.`, true);
    if (d.ligadas.has(sr.id)) return texto(`"${met.name}" vem de um hábito: registre no hábito (registrar_progresso), não no plano.`, true);
    const antes = d.valores.get(sr.id) ?? null;
    let valor: number | null = null;
    if (m.acao === "registrar") {
      const v = valorDoIndicador({ min: sr.min_value, max: sr.max_value, kind: sr.kind }, m.valor);
      if (typeof v !== "number") return texto(v.erro, true);
      valor = v;
      if (antes === valor) return texto(`"${met.name}" já estava com ${valor} ${sr.unit}.`);
    } else if (antes === null) return texto(`"${met.name}" não tinha registro em ${dm(d.dia)}.`);
    const { error } = await c.db.rpc("personal_plan_compare_record", argsDoRegistro(c.eu, plano.id, d.rev, d.dia, sr.id, valor, antes, pedido));
    if (error) return texto(recusaDoPlano(error), true);
    await registrar(c, "mudar_plano_pessoal", valor === null ? `Apagou o registro de "${met.name}" no plano` : `Registrou ${valor} ${sr.unit} em "${met.name}" no plano`);
    return texto(valor === null ? `Registro de "${met.name}" em ${dm(d.dia)} apagado.` : `Registrado: ${met.name} ${valor} ${sr.unit} em ${dm(d.dia)}.`);
  }
  const at = porNomeOuId(prev.atividades, m.atividade);
  if (!at) {
    const cond = porNomeOuId(prev.condicionadas, m.atividade);
    if (cond) return texto(`"${cond.name}" depende de liberação: a pessoa marca no app.`, true);
    return texto(`Atividade não encontrada em ${dm(d.dia)}. As do dia: ${prev.atividades.map(x => `"${x.name}"`).join(", ") || "nenhuma"}.`, true);
  }
  if (at.recordMode !== "done") return texto(`"${at.name}" não se marca como feita${at.metricId ? ": registre o indicador dela" : ""}.`, true);
  const feita = d.feitas.has(at.id), pulada = d.puladas.has(at.id);
  if (m.acao === "marcar" || m.acao === "desmarcar") {
    const quer = m.acao === "marcar";
    if (feita === quer) return texto(`"${at.name}" já estava ${quer ? "feita" : "por fazer"}.`);
    if (quer && pulada) return texto(`"${at.name}" foi pulada hoje: desfaça o pular antes (desfazer_pular).`, true);
    const { error } = await c.db.rpc("personal_plan_compare_record", argsDoMarcar(c.eu, plano.id, d.rev, d.dia, at.id, quer, feita, pedido));
    if (error) return texto(recusaDoPlano(error), true);
    await registrar(c, "mudar_plano_pessoal", `${quer ? "Marcou" : "Desmarcou"} "${at.name}" no plano`);
    return texto(`${quer ? "Feito" : "Volta a faltar"}: "${at.name}" em ${dm(d.dia)}.`);
  }
  const pular = m.acao === "pular";
  if (d.dia !== d.hoje) return texto("Só dá para pular (ou desfazer) uma atividade de hoje.", true);
  if (pulada === pular) return texto(`"${at.name}" ${pular ? "já estava pulada" : "não estava pulada"}.`);
  if (pular && feita) return texto(`"${at.name}" já está feita: desmarque antes de pular.`, true);
  const { error } = await c.db.rpc("personal_plan_set_skipped", argsDoPular(c.eu, plano.id, d.rev, d.dia, at.id, d.versoes.get(at.id) ?? 0, pular, pedido));
  if (error) return texto(recusaDoPlano(error), true);
  await registrar(c, "mudar_plano_pessoal", `${pular ? "Pulou" : "Voltou"} "${at.name}" no plano`);
  return texto(pular ? `"${at.name}" pulada hoje (não conta como feita).` : `"${at.name}" voltou para hoje.`);
}

/* ======================================================================================================================
   4. Avisos — as preferências do user_state (get_prefs e as funções set_* que usePrefsAvisos chama em src/dados/equipe.ts)
   e os lembretes que a função push manda (tarefas com hora, água, planos e pomodoro). Nada aqui manda aviso.
   ====================================================================================================================== */
/* CATEGORIAS_AVISO de src/dados/equipe.ts ("lembretes" é a chave nudges) */
export const CATEGORIAS_AVISO: [string, string][] = [
  ["tarefas", "Tarefas"], ["compras", "Compras"], ["contas", "Contas"], ["metas", "Desafio da semana"], ["lembretes", "Lembretes"], ["mya", "Ideias da Mya"],
];
export const SILENCIOS: [number, number][] = [[22, 7], [21, 8], [20, 9]];
export type CasaFaz = "meu" | "tudo" | "nada";
export type PrefsAvisos = {
  nudges: boolean; notifyDone: boolean; pushOff: string[]; cap: number; de: number; ate: number; manha: boolean;
  /* o seu dia e a casa se mexendo (v225, DEC-M-125..128): a hora do resumo da manhã (null = meia hora depois do silêncio), o fechar o dia e o que a casa faz */
  manhaAs?: number | null; noite?: boolean; noiteAs?: number; casaFaz?: CasaFaz;
};
/** get_prefs com os mesmos padrões do app (usePrefsAvisos). */
export function prefsDe(d: unknown): PrefsAvisos {
  const x = (d && typeof d === "object" ? d : {}) as {
    nudges?: boolean; notify_done?: boolean; push_off?: string[]; push_cap?: number; quiet_from?: number; quiet_to?: number; morning?: boolean;
    morning_at?: number | null; evening?: boolean; evening_at?: number | null; house_feed?: string;
  };
  return {
    nudges: x.nudges !== false, notifyDone: x.notify_done !== false, pushOff: Array.isArray(x.push_off) ? x.push_off : [], cap: x.push_cap ?? 4, de: x.quiet_from ?? 22, ate: x.quiet_to ?? 7,
    manha: x.morning !== false, manhaAs: x.morning_at ?? null, noite: x.evening !== false, noiteAs: x.evening_at ?? 1260,
    casaFaz: x.house_feed === "tudo" || x.house_feed === "nada" ? x.house_feed : "meu",
  };
}
export const categoriaLigada = (p: PrefsAvisos, k: string) => (k === "lembretes" ? p.nudges : !p.pushOff.includes(k));

/** Para quem sai o lembrete da tarefa com hora (remind() da função push): a só minha, a que está comigo, a de ninguém (a casa toda). */
export const avisoDaTarefaVaiPara = (t: { private: boolean | null; created_by: string | null; assigned_to: string | null }, eu: string) =>
  t.private ? t.created_by === eu : t.assigned_to ? t.assigned_to === eu : true;
/** A hora agora no fuso da casa (HH:MM). */
export function horaNoFuso(tz: string, agora = new Date()): string {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(agora);
  return `${p.find(x => x.type === "hour")?.value ?? "00"}:${p.find(x => x.type === "minute")?.value ?? "00"}`;
}

export type Chamada = { fn: "set_push_cat" | "set_nudges" | "set_push_prefs" | "set_morning" | "set_notify_done" | "set_morning_at" | "set_evening" | "set_house_feed"; args: Json };
/** mudar_avisos (pura): as chamadas que o app faria, só para o que mudou, e o resumo. */
export function lerMudarAvisos(a: Json, p: PrefsAvisos): { chamadas: Chamada[]; resumo: string[] } | Erro {
  const chamadas: Chamada[] = [], resumo: string[] = [];
  if (a.categoria !== undefined || a.ligado !== undefined) {
    if (!CATEGORIAS.includes(a.categoria as (typeof CATEGORIAS)[number])) return { erro: `categoria: ${CATEGORIAS.join(", ")}.` };
    if (typeof a.ligado !== "boolean") return { erro: "ligado: true ou false, junto com a categoria." };
    const k = a.categoria as string, nome = CATEGORIAS_AVISO.find(x => x[0] === k)![1];
    if (categoriaLigada(p, k) !== a.ligado) {
      chamadas.push(k === "lembretes" ? { fn: "set_nudges", args: { p_on: a.ligado } } : { fn: "set_push_cat", args: { p_cat: k, p_on: a.ligado } });
      resumo.push(`${nome} ${a.ligado ? "ligado" : "desligado"}`);
    }
  }
  let cap = p.cap, de = p.de, ate = p.ate;
  if (a.avisos_por_dia !== undefined) {
    if (![2, 4, 6].includes(a.avisos_por_dia as number)) return { erro: "avisos_por_dia: 2, 4 ou 6." };
    cap = a.avisos_por_dia as number;
  }
  if (a.silencio !== undefined) {
    const par = SILENCIOS.find(([x, y]) => `${x}-${y}` === a.silencio);
    if (!par) return { erro: 'silencio: "22-7", "21-8" ou "20-9".' };
    [de, ate] = par;
  }
  if (cap !== p.cap || de !== p.de || ate !== p.ate) {
    chamadas.push({ fn: "set_push_prefs", args: { p_cap: cap, p_from: de, p_to: ate } });
    if (cap !== p.cap) resumo.push(`até ${cap} avisos por dia`);
    if (de !== p.de || ate !== p.ate) resumo.push(`silêncio das ${de}h às ${ate}h`);
  }
  for (const [campo, fn, atual, nome] of [["resumo_da_manha", "set_morning", p.manha, "resumo da manhã"], ["avisar_quando_concluo", "set_notify_done", p.notifyDone, "avisar a casa quando conclui"]] as const) {
    if (a[campo] === undefined) continue;
    if (typeof a[campo] !== "boolean") return { erro: `${campo}: true ou false.` };
    if (a[campo] !== atual) { chamadas.push({ fn, args: { p_on: a[campo] } }); resumo.push(`${nome} ${a[campo] ? "ligado" : "desligado"}`); }
  }
  if (a.hora_resumo_da_manha !== undefined) {
    const m = minDe(a.hora_resumo_da_manha);
    if (m === null || !HORAS_DA_MANHA.includes(m)) return { erro: `hora_resumo_da_manha: ${HORAS_DA_MANHA.map(hhmm).join(", ")}.` };
    if (m !== (p.manhaAs ?? p.ate * 60 + 30)) { chamadas.push({ fn: "set_morning_at", args: { p_min: m } }); resumo.push(`resumo da manhã às ${hhmm(m)}`); }
  }
  if (a.fechar_o_dia !== undefined || a.hora_fechar_o_dia !== undefined) {
    if (a.fechar_o_dia !== undefined && typeof a.fechar_o_dia !== "boolean") return { erro: "fechar_o_dia: true ou false." };
    const m = a.hora_fechar_o_dia === undefined ? (p.noiteAs ?? 1260) : minDe(a.hora_fechar_o_dia);
    if (m === null || !HORAS_DA_NOITE.includes(m)) return { erro: `hora_fechar_o_dia: ${HORAS_DA_NOITE.map(hhmm).join(", ")}.` };
    // escolher a hora liga o fechar o dia, como as fichas do app (noite(true, hora))
    const on = a.fechar_o_dia === undefined ? true : (a.fechar_o_dia as boolean);
    if (on !== (p.noite !== false) || m !== (p.noiteAs ?? 1260)) {
      chamadas.push({ fn: "set_evening", args: { p_on: on, p_min: m } });
      resumo.push(on ? `fechar o dia às ${hhmm(m)}` : "fechar o dia desligado");
    }
  }
  if (a.casa_se_mexendo !== undefined) {
    if (a.casa_se_mexendo !== "meu" && a.casa_se_mexendo !== "tudo" && a.casa_se_mexendo !== "nada") return { erro: "casa_se_mexendo: meu, tudo ou nada." };
    if (a.casa_se_mexendo !== (p.casaFaz ?? "meu")) { chamadas.push({ fn: "set_house_feed", args: { p_mode: a.casa_se_mexendo } }); resumo.push(`avisos da casa: ${NOME_CASA_FAZ[a.casa_se_mexendo as CasaFaz]}`); }
  }
  if (a.categoria === undefined && a.avisos_por_dia === undefined && a.silencio === undefined && a.resumo_da_manha === undefined && a.avisar_quando_concluo === undefined &&
    a.hora_resumo_da_manha === undefined && a.fechar_o_dia === undefined && a.hora_fechar_o_dia === undefined && a.casa_se_mexendo === undefined)
    return { erro: "Diga o que mudar nos avisos." };
  return { chamadas, resumo };
}

async function verAvisos(c: Ctx) {
  const [pr, ts, ag, pl, ta] = await Promise.all([
    c.db.rpc("get_prefs"),
    c.db.from("tasks").select("title,due_date,due_time,assigned_to,private,created_by,opts").eq("household_id", c.casa).eq("status", "open")
      .gte("due_date", c.hoje).lte("due_date", somarDias(c.hoje, 7)).not("due_time", "is", null).order("due_date").order("due_time").limit(200),
    c.db.from("goals").select("title,cfg").eq("household_id", c.casa).eq("created_by", c.eu).eq("kind", "water").eq("status", "active").limit(10),
    c.db.from("personal_plan_reminder_settings").select("plan_id,activity_enabled,checkin_time").eq("owner_id", c.eu).limit(50),
    c.db.from("timed_alerts").select("next_at").eq("user_id", c.eu).maybeSingle(),
  ]);
  if (pr.error) return texto("Não deu para ler os avisos agora.", true);
  const p = prefsDe(pr.data);
  const agora = horaNoFuso(c.tz);
  const proximos = (ts.data ?? [])
    .filter(t => avisoDaTarefaVaiPara(t as { private: boolean | null; created_by: string | null; assigned_to: string | null }, c.eu))
    .filter(t => t.due_date !== c.hoje || String(t.due_time).slice(0, 5) >= agora)
    .slice(0, 10)
    .map(t => {
      const o = (t.opts ?? {}) as Json;
      return { titulo: t.title as string, dia: t.due_date as string, hora: String(t.due_time).slice(0, 5), aviso_min_antes: Number(o.a ?? 0) || 0, segundo_aviso_min_antes: o.a2 == null ? null : Number(o.a2) };
    });
  const agua = (ag.data ?? []).filter(g => Number((g.cfg as Json | null)?.every) > 0).map(g => {
    const cf = g.cfg as Json;
    return { titulo: g.title as string, a_cada_min: Number(cf.every), de: String(cf.from ?? "08:00"), ate: String(cf.to ?? "22:00") };
  });
  const lig = (pl.data ?? []).filter(x => x.activity_enabled || x.checkin_time);
  const nomes = lig.length ? (await listarPlanos(c)) ?? [] : [];
  const planos = lig.map(x => ({ nome: nomes.find(y => y.id === x.plan_id)?.nome ?? "Plano pessoal", atividades: !!x.activity_enabled, checkin: (x.checkin_time as string | null)?.slice(0, 5) ?? null }));
  const pomodoro = (ta.data?.next_at as string | undefined) ?? null;
  const s = {
    categorias: CATEGORIAS_AVISO.map(([chave, nome]) => ({ chave, nome, ligado: categoriaLigada(p, chave) })),
    avisos_por_dia: p.cap, silencio: { de: p.de, ate: p.ate }, resumo_da_manha: p.manha, avisar_quando_concluo: p.notifyDone,
    hora_resumo_da_manha: hhmm(p.manhaAs ?? p.ate * 60 + 30), fechar_o_dia: p.noite !== false, hora_fechar_o_dia: hhmm(p.noiteAs ?? 1260), casa_se_mexendo: p.casaFaz ?? "meu",
    proximos, agua, planos, pomodoro,
  };
  const desl = s.categorias.filter(x => !x.ligado).map(x => x.nome);
  return dados(
    `Avisos: ${desl.length ? `desligados ${desl.join(", ")}` : "todas as categorias ligadas"}; até ${p.cap} por dia; silêncio das ${p.de}h às ${p.ate}h; ` +
      `resumo da manhã ${p.manha ? `às ${s.hora_resumo_da_manha}` : "desligado"}; fechar o dia ${s.fechar_o_dia ? `às ${s.hora_fechar_o_dia}` : "desligado"}; ` +
      `avisos da casa: ${NOME_CASA_FAZ[s.casa_se_mexendo]}; avisar a casa quando conclui ${p.notifyDone ? "ligado" : "desligado"}.` +
      (proximos.length ? `\nPróximos lembretes:\n${proximos.map(t => `- ${dm(t.dia)} ${t.hora} ${t.titulo}${t.aviso_min_antes ? ` (avisa ${t.aviso_min_antes} min antes)` : ""}`).join("\n")}` : "\nNenhuma tarefa com hora nos próximos 7 dias.") +
      (agua.length ? `\nÁgua: ${agua.map(x => `${x.titulo} a cada ${x.a_cada_min} min das ${x.de} às ${x.ate}`).join("; ")}.` : "") +
      (planos.length ? `\nPlanos: ${planos.map(x => `${x.nome}${x.atividades ? " (atividades)" : ""}${x.checkin ? ` (check-in ${x.checkin})` : ""}`).join("; ")}.` : "") +
      "\nSe o aviso não chega no aparelho, a pessoa liga em Seu perfil › Avisos (por aqui não dá para ver os aparelhos).",
    s,
  );
}

async function mudarAvisos(c: Ctx, a: Json) {
  const pr = await c.db.rpc("get_prefs");
  if (pr.error) return texto("Não deu para ler os avisos agora.", true);
  const m = lerMudarAvisos(a, prefsDe(pr.data));
  if ("erro" in m) return texto(m.erro, true);
  if (!m.chamadas.length) return texto("Os avisos já estavam assim.");
  for (const ch of m.chamadas) {
    const { error } = await c.db.rpc(ch.fn, ch.args);
    if (error) return texto("O Homya recusou mudar os avisos.", true);
  }
  await registrar(c, "mudar_avisos", `Avisos: ${m.resumo.join(", ")}`);
  return texto(`Avisos mudados: ${m.resumo.join(", ")}.`);
}

/* ======================================================================================================================
   O despacho: o resultado no formato de chamar(), ou null quando o nome não é deste módulo
   ====================================================================================================================== */
export const NOMES_PESSOAL = new Set(FERRAMENTAS_PESSOAL.map(f => f.name));

export async function chamarPessoal(c: Ctx, nome: string, a: Json) {
  switch (nome) {
    case "criar_habito": return await criarHabito(c, a);
    case "marcar_passo": return await marcarPassoNaTarefa(c, a);
    case "ver_planos_pessoais": return await verPlanos(c, a);
    case "mudar_plano_pessoal": return await mudarPlano(c, a);
    case "ver_avisos": return await verAvisos(c);
    case "mudar_avisos": return await mudarAvisos(c, a);
    default: return null;
  }
}
