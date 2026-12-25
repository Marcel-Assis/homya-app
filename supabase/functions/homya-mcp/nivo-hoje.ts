// Hoje junto com o Nivo (Gus 24/12/2026; DEC-M-241; combinado integracao-homya v9, seção 10). Quem liga os dois apps vê no Hoje do
// Nivo as tarefas da casa que são dela hoje e as contas que ela paga hoje (sem o valor), e vê no Hoje do Homya os passos e hábitos de
// hoje do Nivo, só ela. O Nivo é quem conversa: com o token do Entrar com o Homya (a mesma trava do client_id de nivo.ts) ele chama as
// portas /nivo/* desta função, sempre por POST. As regras sem rede moram aqui (testadas em __tests__/nivo-hoje.test.ts).
// Nunca sai: tarefa de outro morador, tarefa "Só eu" (é do Nivo), lista de compras, valores, acerto, household_id, nome de ninguém.

export const FORMATO_HOJE = "homya.hoje-para-nivo";
export const VERSAO_HOJE = 1;
export const MAX_DO_NIVO = 40;

/* as portas do Nivo (todas por POST); o nome é o que index.ts usa para escolher o que fazer */
export const ROTAS_DO_NIVO = {
  "/nivo/levar": "levar",
  "/nivo/ligar": "ligar",
  "/nivo/hoje": "hoje",
  "/nivo/feito": "feito",
  "/nivo/do-nivo": "do-nivo",
  "/nivo/feitos-no-homya": "feitos-no-homya",
  "/nivo/escolha": "escolha",
  "/nivo/desligar": "desligar",
} as const;
export type RotaDoNivo = (typeof ROTAS_DO_NIVO)[keyof typeof ROTAS_DO_NIVO];
export const ONDE = ["homya", "nivo", "dois"] as const;
export type Onde = (typeof ONDE)[number];

type Linha = Record<string, unknown>;
export type ItemDaCasa =
  | { id: string; tipo: "tarefa"; titulo: string; hora: string | null; atrasada: boolean }
  | { id: string; tipo: "conta"; titulo: string; mes: string; atrasada: boolean; pode_pagar: boolean };

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const deYmd = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00Z`);
export const somarDias = (s: string, n: number) => ymd(new Date(deYmd(s).getTime() + n * 86400000));
const diasNoMes = (k: string) => new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7), 0)).getUTCDate();
/* "Guardar: Viagem" → "Viagem" (a conta que o objetivo cria), como no app */
const semGuardar = (t: string) => (/^Guardar:\s*/i.test(t) ? t.replace(/^Guardar:\s*/i, "") || t : t);
const texto = (v: unknown) => (typeof v === "string" ? v : "");

/** A tarefa é da casa e da pessoa: aberta, não "Só eu" (essa é do Nivo), com ela ou sem ninguém, sem ser remédio nem a mãe de outras. */
export function tarefaDaPessoa(t: Linha, eu: string): boolean {
  const o = (t.opts ?? {}) as Linha;
  return t.status === "open" && t.private !== true && (t.assigned_to == null || t.assigned_to === eu) && !o.rem && !o.b && texto(t.title).trim() !== "";
}

/** As tarefas da casa que são da pessoa hoje: as de hoje e as atrasadas desde ontem. */
export function tarefasParaONivo(tarefas: Linha[], eu: string, hoje: string): ItemDaCasa[] {
  const ontem = somarDias(hoje, -1);
  return tarefas
    .filter(t => {
      const dia = texto(t.due_date).slice(0, 10);
      return tarefaDaPessoa(t, eu) && dia >= ontem && dia <= hoje;
    })
    .sort((a, b) => texto(a.due_date).localeCompare(texto(b.due_date)) || (texto(a.due_time) || "99").localeCompare(texto(b.due_time) || "99"))
    .map(t => ({
      id: String(t.id), tipo: "tarefa" as const, titulo: texto(t.title).slice(0, 120),
      hora: texto(t.due_time).slice(0, 5) || null, atrasada: texto(t.due_date).slice(0, 10) < hoje,
    }));
}

/** A conta vale neste mês? (o contaNoMes do app, sem o "já tem pagamento", que aqui não importa: paga já sai) */
export function contaNoMes(c: Linha, k: string): boolean {
  const criada = texto(c.created_at).slice(0, 7) + "-01";
  const ini = texto(c.start_month).slice(0, 10) || criada;
  if (c.recurring === false) return texto(c.month).slice(0, 10) === k && c.active !== false;
  if (c.active === false) return false;
  if (typeof c.installments === "number" && c.installments > 0) {
    const n = (+k.slice(0, 4) - +ini.slice(0, 4)) * 12 + +k.slice(5, 7) - +ini.slice(5, 7) + 1;
    return n >= 1 && n <= c.installments;
  }
  if (c.yearly === true && k.slice(5, 7) !== ini.slice(5, 7)) return false;
  return k >= ini;
}

/** As contas que a pessoa paga e vencem hoje (ou venceram ontem) neste mês e ainda não foram pagas nem deixadas no mês. Sem valor. */
export function contasParaONivo(contas: Linha[], pagamentos: Linha[], eu: string, hoje: string): ItemDaCasa[] {
  const k = hoje.slice(0, 8) + "01";
  const ontem = somarDias(hoje, -1);
  const out: ItemDaCasa[] = [];
  for (const c of contas) {
    if (c.private === true || c.assigned_to !== eu || !contaNoMes(c, k)) continue;
    const venc = `${k.slice(0, 8)}${String(Math.min(Number(c.due_day) || 1, diasNoMes(k))).padStart(2, "0")}`;
    if (venc > hoje || venc < ontem) continue;
    const pg = pagamentos.find(p => p.bill_id === c.id && texto(p.month).slice(0, 10) === k);
    if (pg && (pg.paid !== false || pg.left_unpaid === true)) continue;
    const partes = (c.split as { parts?: unknown[] } | null)?.parts;
    // a fatura do cartão soma os gastos do mês: o valor certo só o app calcula (valorDoMes), então paga-se pelo Homya
    const podePagar = !c.variable && c.amount != null && !c.currency && c.category !== "Cartão" && !(Array.isArray(partes) && partes.length > 1);
    out.push({ id: String(c.id), tipo: "conta", titulo: semGuardar(texto(c.title)).slice(0, 120), mes: k, atrasada: venc < hoje, pode_pagar: podePagar });
  }
  return out;
}

export type ItemDoNivo = { id: string; titulo: string; area: string | null; minutos: number | null; tipo: "passo" | "habito"; feito: boolean };

/** O valor que o "Paguei" do Nivo grava, como o valorDoMes do app para a conta fixa: o já anotado no mês vale primeiro; senão o valor
 *  da conta naquele mês (amount_hist guarda os valores de antes de uma mudança, como o fixoEm do app). */
export function valorParaPagar(c: Linha, anotado: Linha | null, mes: string): number {
  if (anotado && anotado.amount != null && Number.isFinite(Number(anotado.amount))) return Number(anotado.amount);
  const hist = (Array.isArray(c.amount_hist) ? c.amount_hist : []) as Linha[];
  const h = hist.filter(x => mes < texto(x.to).slice(0, 10)).sort((x, y) => texto(x.to).localeCompare(texto(y.to)))[0];
  return h ? Number(h.v) : Number(c.amount);
}

/** A lista de hoje que o Nivo manda: confere cada item (o banco confere de novo). Erro em texto simples para o Nivo mostrar no log. */
export function lerDoNivo(corpo: unknown, hoje: string): { dia: string; itens: ItemDoNivo[] } | { erro: string } {
  const b = (corpo ?? {}) as Linha;
  const dia = texto(b.dia);
  if (!/^\d{4}-\d\d-\d\d$/.test(dia)) return { erro: "dia no formato AAAA-MM-DD" };
  // o fuso do Nivo pode estar um dia na frente ou atrás do Homya na virada
  if (dia < somarDias(hoje, -1) || dia > somarDias(hoje, 1)) return { erro: "só a lista de hoje" };
  if (!Array.isArray(b.itens) || b.itens.length > MAX_DO_NIVO) return { erro: `itens: uma lista de até ${MAX_DO_NIVO}` };
  const itens: ItemDoNivo[] = [];
  const vistos = new Set<string>();
  for (const x of b.itens as Linha[]) {
    const id = texto(x?.id).slice(0, 80), titulo = texto(x?.titulo).trim().slice(0, 120);
    if (!id || !titulo || vistos.has(id)) return { erro: "cada item precisa de id único e titulo" };
    if (x.tipo !== "passo" && x.tipo !== "habito") return { erro: "tipo: passo ou habito" };
    const min = typeof x.minutos === "number" && Number.isFinite(x.minutos) ? Math.max(0, Math.min(1440, Math.round(x.minutos))) : null;
    vistos.add(id);
    itens.push({ id, titulo, area: texto(x.area).trim().slice(0, 40) || null, minutos: min, tipo: x.tipo, feito: x.feito === true });
  }
  return { dia, itens };
}

/** O que o Nivo pede para marcar no Homya: uma tarefa ou uma conta. */
export function lerFeito(corpo: unknown): { id: string; tipo: "tarefa" | "conta" } | { erro: string } {
  const b = (corpo ?? {}) as Linha;
  const id = texto(b.id);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { erro: "id inválido" };
  if (b.tipo !== "tarefa" && b.tipo !== "conta") return { erro: "tipo: tarefa ou conta" };
  return { id, tipo: b.tipo };
}

export const lerOnde = (corpo: unknown): Onde | null => {
  const v = ((corpo ?? {}) as Linha).onde;
  return (ONDE as readonly unknown[]).includes(v) ? (v as Onde) : null;
};
