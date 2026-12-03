// Homya 2 — os blocos que a IA da pessoa pode usar (como peças de Scratch): cada um é uma ferramenta MCP com entrada tipada.
// Este arquivo é puro (sem Deno, sem rede): valida a entrada, monta a linha que vai para o banco e o texto da resposta.
// Quem grava é o index.ts, com o token da própria pessoa: o RLS de sempre decide o que ela pode ver e mudar.
// Regras: a IA nunca recebe e-mail nem ids de outras pessoas; "só minha" (private) é o padrão do que a IA cria;
// nada de dinheiro é gravado aqui (contas só são lidas); cada bloco devolve um resumo curto que vai para o registro (h2_registro).

export type Json = Record<string, unknown>;
export type Ferramenta = { name: string; title: string; description: string; inputSchema: Json; annotations: Json };
export type Erro = { erro: string };

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const texto = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);
const opcional = <T>(v: unknown, ok: (x: unknown) => x is T): T | undefined | Erro => (v === undefined || v === null ? undefined : ok(v) ? v : { erro: 'inválido' });
const ehDia = (x: unknown): x is string => typeof x === 'string' && DIA.test(x) && !Number.isNaN(Date.parse(x + 'T12:00:00Z'));
const ehHora = (x: unknown): x is string => typeof x === 'string' && HORA.test(x);
const ehErro = (x: unknown): x is Erro => typeof x === 'object' && x !== null && 'erro' in x;

export const FERRAMENTAS: Ferramenta[] = [
  {
    name: 'ver_dia',
    title: 'Ver o dia',
    description:
      'Mostra o dia da pessoa no Homya: tarefas abertas até a data (as atrasadas também), compromissos e a lista de compras. Use antes de planejar ou mudar algo.',
    inputSchema: { type: 'object', properties: { dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'criar_tarefa',
    title: 'Criar tarefa',
    description: 'Cria uma tarefa no Homya. Por padrão só a pessoa vê (só minha); com so_minha=false a casa toda vê.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        hora: { type: 'string', description: 'HH:MM, opcional' },
        repetir_a_cada_dias: { type: 'integer', minimum: 1, maximum: 90 },
        so_minha: { type: 'boolean', default: true },
      },
      required: ['titulo'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'concluir_tarefa',
    title: 'Concluir tarefa',
    description: 'Marca uma tarefa como feita hoje (dá os pontos e, se repete, cria a próxima). Pegue o id em ver_dia.',
    inputSchema: { type: 'object', properties: { tarefa_id: { type: 'string' } }, required: ['tarefa_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'criar_compromisso',
    title: 'Criar compromisso',
    description: 'Põe um compromisso na agenda do Homya (consulta, reunião, aniversário). Por padrão só a pessoa vê.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        hora: { type: 'string', description: 'HH:MM, opcional' },
        hora_fim: { type: 'string', description: 'HH:MM, opcional' },
        local: { type: 'string', maxLength: 120 },
        so_minha: { type: 'boolean', default: true },
      },
      required: ['titulo', 'dia'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'adicionar_compras',
    title: 'Adicionar à lista de compras',
    description: 'Acrescenta itens à lista de compras da casa (a casa toda vê). Até 20 itens por vez; não repete o que já está na lista.',
    inputSchema: {
      type: 'object',
      properties: {
        itens: {
          type: 'array',
          minItems: 1,
          maxItems: 20,
          items: { type: 'object', properties: { nome: { type: 'string', maxLength: 60 }, quantidade: { type: 'string', maxLength: 20 } }, required: ['nome'], additionalProperties: false },
        },
      },
      required: ['itens'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'anotar',
    title: 'Anotar',
    description: 'Guarda uma anotação pessoal no Homya (só a pessoa vê). Bom para ideias, listas soltas e lembretes sem data.',
    inputSchema: { type: 'object', properties: { texto: { type: 'string', maxLength: 2000 } }, required: ['texto'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'ver_contas',
    title: 'Ver contas do mês',
    description: 'Lista as contas da casa no mês, com vencimento, valor e se já foram pagas. Só leitura.',
    inputSchema: { type: 'object', properties: { mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
];

/* Quem tem mais de uma casa diz em qual (o app guarda a escolha só no aparelho; o conector não sabe qual está aberta). */
const CAMPO_CASA = { type: 'string', maxLength: 80, description: 'Nome da casa. Obrigatório se a pessoa tiver mais de uma (veja ver_casas).' };
for (const f of FERRAMENTAS) (f.inputSchema.properties as Json).casa = CAMPO_CASA;
FERRAMENTAS.unshift({
  name: 'ver_casas',
  title: 'Ver as casas',
  description: 'Lista as casas da pessoa no Homya. Com mais de uma, pergunte em qual mexer e passe o nome em "casa" nos outros blocos.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
});

export const NOMES = new Set(FERRAMENTAS.map(f => f.name));

export type Casa = { id: string; name: string };
/** A casa em que o bloco mexe: a única, ou a que a IA nomeou. Nunca adivinha entre duas. */
export function escolherCasa(casas: Casa[], pedido: unknown): Casa | Erro {
  if (!casas.length) return { erro: 'Esta conta ainda não tem casa no Homya. Abra o app uma vez para criar.' };
  const nomes = casas.map(c => `"${c.name}"`).join(', ');
  if (pedido === undefined || pedido === null || pedido === '') {
    return casas.length === 1 ? casas[0] : { erro: `A pessoa tem ${casas.length} casas (${nomes}). Pergunte em qual mexer e passe o nome em "casa".` };
  }
  if (typeof pedido !== 'string') return { erro: 'casa: mande o nome da casa.' };
  const k = normalizar(pedido);
  const achadas = casas.filter(c => normalizar(c.name) === k || c.id === pedido.trim().toLowerCase());
  return achadas.length === 1 ? achadas[0] : { erro: `Não achei uma casa só com esse nome. As casas são: ${nomes}.` };
}

/* ---------- as mesmas regras do app (src/dados/regras/hoje.ts), conferidas lado a lado no teste ---------- */

/** compromissoHoje: o anual cai todo ano no mesmo dia (a partir do primeiro); o de vários dias vale do início ao fim. */
export function compromissoNoDia(e: { on_day: string; end_day?: string | null; yearly?: boolean | null }, dia: string): boolean {
  if (e.yearly) return e.on_day.slice(5, 10) === dia.slice(5, 10) && e.on_day.slice(0, 10) <= dia;
  const fim = (e.end_day ?? e.on_day).slice(0, 10);
  return e.on_day.slice(0, 10) <= dia && dia <= fim;
}

export type ContaVigencia = {
  id: string; recurring?: boolean | null; month?: string | null; active?: boolean | null; installments?: number | null;
  start_month?: string | null; created_at?: string | null; yearly?: boolean | null;
};
const mesDeDataHora = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};
/** contaNoMes: a conta vale neste mês? (avulsa no mês dela, parcelada dentro das parcelas, anual no mês dela, desde o início; inativa só se tem pagamento no mês) */
export function contaValeNoMes(c: ContaVigencia, mes: string, pagamentos: { bill_id: string; month?: string | null }[]): boolean {
  const temPg = pagamentos.some(p => p.bill_id === c.id && String(p.month ?? mes).slice(0, 10) === mes);
  if (!c.recurring) return String(c.month ?? '').slice(0, 10) === mes && (c.active !== false || temPg);
  const ini = c.start_month ? String(c.start_month).slice(0, 10) : mesDeDataHora(c.created_at);
  if (c.installments) {
    const n = (Number(mes.slice(0, 4)) - Number(ini.slice(0, 4))) * 12 + Number(mes.slice(5, 7)) - Number(ini.slice(5, 7)) + 1;
    return n >= 1 && n <= c.installments && (!!c.active || temPg);
  }
  if (c.yearly && mes.slice(5, 7) !== ini.slice(5, 7)) return false;
  return mes >= ini && (!!c.active || temPg);
}

/* ---------- entradas ---------- */

export type NovaTarefa = { titulo: string; dia: string; hora: string | null; repetir: number | null; soMinha: boolean };
export function lerNovaTarefa(a: Json, hoje: string): NovaTarefa | Erro {
  const titulo = texto(a.titulo, 80);
  if (!titulo) return { erro: 'Dê um título de até 80 letras.' };
  const dia = opcional(a.dia, ehDia), hora = opcional(a.hora, ehHora);
  if (ehErro(dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
  if (ehErro(hora)) return { erro: 'Hora no formato HH:MM.' };
  const r = a.repetir_a_cada_dias;
  if (r !== undefined && r !== null && !(Number.isInteger(r) && (r as number) >= 1 && (r as number) <= 90)) return { erro: 'Repetir: de 1 a 90 dias.' };
  return { titulo, dia: dia ?? hoje, hora: hora ?? null, repetir: (r as number | undefined) ?? null, soMinha: a.so_minha !== false };
}

export type NovoCompromisso = { titulo: string; dia: string; hora: string | null; fim: string | null; local: string | null; soMinha: boolean };
export function lerNovoCompromisso(a: Json): NovoCompromisso | Erro {
  const titulo = texto(a.titulo, 80);
  if (!titulo) return { erro: 'Dê um título de até 80 letras.' };
  if (!ehDia(a.dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
  const hora = opcional(a.hora, ehHora), fim = opcional(a.hora_fim, ehHora);
  if (ehErro(hora) || ehErro(fim)) return { erro: 'Hora no formato HH:MM.' };
  if (fim && !hora) return { erro: 'Para ter hora de fim, diga a hora de início.' };
  if (fim && hora && fim <= hora) return { erro: 'A hora de fim vem depois da de início.' };
  const local = a.local === undefined || a.local === null ? null : texto(a.local, 120);
  if (a.local && !local) return { erro: 'Local de até 120 letras.' };
  return { titulo, dia: a.dia, hora: hora ?? null, fim: fim ?? null, local, soMinha: a.so_minha !== false };
}

export type ItemCompra = { nome: string; quantidade: string | null };
export function lerCompras(a: Json, naLista: string[]): { novos: ItemCompra[]; repetidos: string[] } | Erro {
  if (!Array.isArray(a.itens) || !a.itens.length || a.itens.length > 20) return { erro: 'Mande de 1 a 20 itens.' };
  const ja = new Set(naLista.map(normalizar));
  const novos: ItemCompra[] = [], repetidos: string[] = [];
  for (const i of a.itens) {
    const nome = texto((i as Json)?.nome, 60);
    if (!nome) return { erro: 'Cada item precisa de um nome de até 60 letras.' };
    const q = (i as Json).quantidade;
    const quantidade = q === undefined || q === null || q === '' ? null : texto(q, 20);
    if (q && !quantidade) return { erro: 'Quantidade de até 20 letras.' };
    const k = normalizar(nome);
    if (ja.has(k)) { repetidos.push(nome); continue; }
    ja.add(k);
    novos.push({ nome, quantidade });
  }
  return { novos, repetidos };
}

export const lerId = (v: unknown): string | null => (typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : null);
export const lerDia = (v: unknown, hoje: string): string | null => (v === undefined || v === null || v === '' ? hoje : ehDia(v) ? v : null);
export const lerMes = (v: unknown, hoje: string): string | null =>
  v === undefined || v === null || v === '' ? hoje.slice(0, 7) + '-01' : typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v + '-01' : null;

/* ---------- linhas para o banco (colunas reais de produção) ---------- */

export const linhaTarefa = (t: NovaTarefa, casa: string, eu: string) => ({
  household_id: casa,
  title: t.titulo,
  due_date: t.dia,
  due_time: t.hora,
  recurrence_days: t.repetir,
  private: t.soMinha,
  assigned_to: null, // "só minha" fica sem responsável, como no app (colunasDe)
  points: 10,
  created_by: eu,
});

export const linhaCompromisso = (c: NovoCompromisso, casa: string, eu: string) => ({
  household_id: casa,
  title: c.titulo,
  on_day: c.dia,
  at_time: c.hora,
  end_time: c.fim,
  place: c.local,
  private: c.soMinha,
  created_by: eu,
});

export const linhaCompra = (i: ItemCompra, casa: string, eu: string) => ({
  household_id: casa,
  title: i.nome,
  quantity: i.quantidade,
  added_by: eu,
  checked: false,
  checked_at: null,
  price: null,
});

export const linhaNota = (t: string, casa: string, eu: string) => ({ household_id: casa, body: t, private: true, created_by: eu });

/* ---------- respostas ---------- */

type TarefaLida = { id: string; title: string; due_date: string; due_time: string | null; private: boolean | null; recurrence_days: number | null };
type CompromissoLido = { id: string; title: string; on_day: string; at_time: string | null; end_time: string | null; place: string | null };
type CompraLida = { title: string; quantity: string | null };

const hm = (t: string | null) => (t ? t.slice(0, 5) : null);
/** AAAA-MM-DD → DD/MM, para as respostas e o registro. */
export const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export function textoDoDia(dia: string, tarefas: TarefaLida[], compromissos: CompromissoLido[], compras: CompraLida[]): string {
  const ord = (a: TarefaLida, b: TarefaLida) => (a.due_date + (a.due_time ?? '99')).localeCompare(b.due_date + (b.due_time ?? '99'));
  const atrasadas = tarefas.filter(t => t.due_date < dia).sort(ord);
  const doDia = tarefas.filter(t => t.due_date === dia).sort(ord);
  const linhaT = (t: TarefaLida) =>
    `- ${hm(t.due_time) ? hm(t.due_time) + ' ' : ''}${t.title}${t.due_date < dia ? ` (desde ${dm(t.due_date)})` : ''}${t.recurrence_days ? ` (repete a cada ${t.recurrence_days} d)` : ''}${t.private ? ' [só minha]' : ''} · id ${t.id}`;
  const partes = [`Dia ${dm(dia)}`];
  partes.push(doDia.length ? `Tarefas do dia:\n${doDia.map(linhaT).join('\n')}` : 'Tarefas do dia: nenhuma.');
  if (atrasadas.length) partes.push(`Atrasadas:\n${atrasadas.slice(0, 20).map(linhaT).join('\n')}${atrasadas.length > 20 ? `\n(+${atrasadas.length - 20})` : ''}`);
  const cs = [...compromissos].sort((a, b) => (a.at_time ?? '99').localeCompare(b.at_time ?? '99'));
  partes.push(
    cs.length
      ? `Compromissos:\n${cs.map(c => `- ${hm(c.at_time) ? hm(c.at_time) + (hm(c.end_time) ? '–' + hm(c.end_time) : '') + ' ' : ''}${c.title}${c.place ? ` (${c.place})` : ''}`).join('\n')}`
      : 'Compromissos: nenhum.',
  );
  partes.push(
    compras.length
      ? `Lista de compras (${compras.length}): ${compras.slice(0, 30).map(c => c.title + (c.quantity ? ` (${c.quantity})` : '')).join(', ')}${compras.length > 30 ? '…' : ''}`
      : 'Lista de compras: vazia.',
  );
  return partes.join('\n\n');
}

type Conta = { id: string; title: string; amount: number | null; due_day: number; variable: boolean | null; currency: string | null };
type Pagamento = { bill_id: string; amount: number; paid: boolean | null };
const reais = (v: number, moeda: string | null) =>
  (moeda && moeda !== 'BRL' ? moeda + ' ' : 'R$ ') + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function textoDasContas(mes: string, contas: Conta[], pagamentos: Pagamento[]): string {
  if (!contas.length) return `Nenhuma conta cadastrada para ${mes.slice(5, 7)}/${mes.slice(0, 4)}.`;
  const pago = new Map(pagamentos.filter(p => p.paid !== false).map(p => [p.bill_id, p]));
  const linhas = [...contas]
    .sort((a, b) => a.due_day - b.due_day)
    .map(c => {
      const p = pago.get(c.id);
      const valor = p ? reais(Number(p.amount), c.currency) : c.amount !== null ? reais(Number(c.amount), c.currency) + (c.variable ? ' (varia)' : '') : 'sem valor';
      return `- dia ${String(c.due_day).padStart(2, '0')}: ${c.title}, ${valor}, ${p ? 'paga' : 'a pagar'}`;
    });
  const falta = contas.filter(c => !pago.has(c.id)).length;
  return `Contas de ${mes.slice(5, 7)}/${mes.slice(0, 4)} (${falta} a pagar):\n${linhas.join('\n')}`;
}

/** Comparar itens da lista sem diferença de maiúscula, acento ou espaço. */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** A data de hoje no fuso da casa (padrão São Paulo). */
export function hojeNoFuso(tz: string | null | undefined, agora = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
  }
}
