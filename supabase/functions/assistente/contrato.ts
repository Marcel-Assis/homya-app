// Homya 2.0 — contrato da intenção do assistente (versão 1). Sem dependências: o mesmo arquivo roda no app (Jest/Metro)
// e na Edge Function (Deno). A IA só preenche este formato; o planejador do app calcula e o banco aplica (ADR 0006).
// Regras: campo desconhecido, tipo desconhecido, ferramenta inexistente ou valor fora do limite = intenção recusada inteira.

export const VERSAO_INTENCAO = 1 as const;
export const MAX_INTENCOES = 5;
const MAX_TEXTO = 120;

export type Energia = 'baixa' | 'normal' | 'alta';
export type Imprevisto = { inicio: string; duracaoMin: number; titulo?: string };
// Blocos reutilizáveis: os limites refletem as opções do formulário de tarefas.
export type Recorrencia = { tipo: 'dias'; intervalo: number } | { tipo: 'semanal'; dias: number[] } | { tipo: 'mensal'; dia: number };
export const AVISOS_MIN = [0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080] as const;
export type BlocoHabito = { titulo: string } & (
  | { tipo: 'frequencia'; meta: number; periodo: 'day' | 'week' | 'month' }
  | { tipo: 'corrida'; meta: number; unidade: 'km' | 'dias'; dias?: number[] }
  | { tipo: 'contador'; meta: number; unidade: string; inicial?: number }
  | { tipo: 'medida'; meta: number; unidade: string; inicial: number }
);
export type Intencao =
  | { tipo: 'replanejar_dia'; data: string; imprevistos?: Imprevisto[]; sonoHoras?: number; energia?: Energia; semCondicoes?: boolean }
  | { tipo: 'adiar_item'; ref: string; para?: string }
  | { tipo: 'criar_tarefa'; titulo: string; data?: string; hora?: string; fim?: string; avisoMin?: number; recorrencia?: Recorrencia; ate?: string; passos?: string[] }
  | { tipo: 'criar_habito'; habito: BlocoHabito }
  | { tipo: 'adicionar_compra'; itens: { nome: string; quantidade?: number }[] }
  | { tipo: 'marcar_comprado'; ref: string }
  | { tipo: 'pausar_plano'; ref: string }
  | { tipo: 'lembrar'; categoria: CategoriaMemoria; chave: string; valor: string; ate?: string }
  | { tipo: 'orientar'; resumo: string; possibilidades: string[]; proximosPassos: string[] }
  | { tipo: 'pergunta'; texto: string }
  | { tipo: 'nao_suportado'; motivo: string };
export type Pedido = { versao: typeof VERSAO_INTENCAO; intencoes: Intencao[] };

export const CATEGORIAS_MEMORIA = ['rotina', 'preferencia', 'restricao', 'objetivo', 'recurso', 'outro'] as const;
export type CategoriaMemoria = (typeof CATEGORIAS_MEMORIA)[number];

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const texto = (v: unknown, max = MAX_TEXTO) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const data = (v: unknown) => {
  if (typeof v !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const hora = (v: unknown) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const ref = (v: unknown) => typeof v === 'string' && /^r[0-9]{1,3}$/.test(v); // id efêmero dado pelo app: nunca o id real
const inteiro = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const so = (o: Obj, permitidos: string[], obrigatorios: string[]) =>
  Object.keys(o).every(k => permitidos.includes(k)) && obrigatorios.every(k => Object.prototype.hasOwnProperty.call(o, k));

const numeroHabito = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e8 && Math.round(v * 100) / 100 === v;
export function blocoHabitoValido(b: unknown): b is BlocoHabito {
  if (!ehObj(b) || !texto(b.titulo, 60) || !numeroHabito(b.meta)) return false;
  switch (b.tipo) {
    case 'frequencia':
      return so(b, ['tipo','titulo','meta','periodo'], ['tipo','titulo','meta','periodo']) && inteiro(b.meta,1,9999) && ['day','week','month'].includes(b.periodo as string);
    case 'corrida': {
      if (!so(b, ['tipo','titulo','meta','unidade','dias'], ['tipo','titulo','meta','unidade']) || !['km','dias'].includes(b.unidade as string)) return false;
      const dias = b.dias === undefined ? [] : b.dias;
      if (!Array.isArray(dias) || dias.length > 7 || new Set(dias).size !== dias.length || !dias.every(d => inteiro(d,0,6))) return false;
      return b.meta > 0 && (b.unidade === 'km' ? b.meta <= 300 : inteiro(b.meta,1,7) && (!dias.length || b.meta === dias.length));
    }
    case 'contador':
      return so(b,['tipo','titulo','meta','unidade','inicial'],['tipo','titulo','meta','unidade']) && texto(b.unidade,20) && b.meta > 0 && (b.inicial === undefined || numeroHabito(b.inicial) && b.inicial >= 0);
    case 'medida':
      return so(b,['tipo','titulo','meta','unidade','inicial'],['tipo','titulo','meta','unidade','inicial']) && texto(b.unidade,20) && numeroHabito(b.inicial);
    default: return false;
  }
}

function recorrenciaValida(v: unknown): v is Recorrencia {
  if (!ehObj(v)) return false;
  switch (v.tipo) {
    case 'dias': return so(v, ['tipo', 'intervalo'], ['tipo', 'intervalo']) && inteiro(v.intervalo, 1, 90);
    case 'semanal': return so(v, ['tipo', 'dias'], ['tipo', 'dias']) && Array.isArray(v.dias) && v.dias.length > 0 && v.dias.length <= 7 && new Set(v.dias).size === v.dias.length && v.dias.every(d => inteiro(d, 0, 6));
    case 'mensal': return so(v, ['tipo', 'dia'], ['tipo', 'dia']) && (v.dia === -1 || inteiro(v.dia, 1, 31));
    default: return false;
  }
}

function intencaoValida(i: unknown): i is Intencao {
  if (!ehObj(i)) return false;
  switch (i.tipo) {
    case 'replanejar_dia': {
      if (!so(i, ['tipo', 'data', 'imprevistos', 'sonoHoras', 'energia', 'semCondicoes'], ['tipo', 'data']) || !data(i.data)) return false;
      if (i.sonoHoras !== undefined && !(typeof i.sonoHoras === 'number' && i.sonoHoras >= 0 && i.sonoHoras <= 24)) return false;
      if (i.energia !== undefined && !['baixa', 'normal', 'alta'].includes(i.energia as string)) return false;
      if (i.semCondicoes !== undefined && typeof i.semCondicoes !== 'boolean') return false;
      if (i.imprevistos === undefined) return true;
      return Array.isArray(i.imprevistos) && i.imprevistos.length <= 5 && i.imprevistos.every(p =>
        ehObj(p) && so(p, ['inicio', 'duracaoMin', 'titulo'], ['inicio', 'duracaoMin']) && hora(p.inicio) &&
        inteiro(p.duracaoMin, 5, 16 * 60) && (p.titulo === undefined || texto(p.titulo)));
    }
    case 'adiar_item':
      return so(i, ['tipo', 'ref', 'para'], ['tipo', 'ref']) && ref(i.ref) && (i.para === undefined || data(i.para));
    case 'criar_tarefa':
      return so(i, ['tipo', 'titulo', 'data', 'hora', 'fim', 'avisoMin', 'recorrencia', 'ate', 'passos'], ['tipo', 'titulo']) && texto(i.titulo) &&
        (i.data === undefined || data(i.data)) && (i.hora === undefined || hora(i.hora)) &&
        (i.fim === undefined || (hora(i.fim) && typeof i.hora === 'string' && String(i.fim) > i.hora)) &&
        (i.avisoMin === undefined || (hora(i.hora) && AVISOS_MIN.some(a => a === i.avisoMin))) &&
        (i.recorrencia === undefined || recorrenciaValida(i.recorrencia)) &&
        (i.passos === undefined || (Array.isArray(i.passos) && i.passos.length > 0 && i.passos.length <= 12 && i.passos.every(p => texto(p, 80)))) &&
        (i.ate === undefined || (i.recorrencia !== undefined && data(i.ate) && (i.data === undefined || String(i.ate) >= String(i.data))));
    case 'criar_habito':
      return so(i, ['tipo','habito'], ['tipo','habito']) && blocoHabitoValido(i.habito);
    case 'adicionar_compra':
      return so(i, ['tipo', 'itens'], ['tipo', 'itens']) && Array.isArray(i.itens) && i.itens.length > 0 && i.itens.length <= 20 &&
        i.itens.every(x => ehObj(x) && so(x, ['nome', 'quantidade'], ['nome']) && texto(x.nome, 80) &&
          (x.quantidade === undefined || inteiro(x.quantidade, 1, 999)));
    case 'marcar_comprado':
    case 'pausar_plano':
      return so(i, ['tipo', 'ref'], ['tipo', 'ref']) && ref(i.ref);
    case 'lembrar':
      return so(i, ['tipo', 'categoria', 'chave', 'valor', 'ate'], ['tipo', 'categoria', 'chave', 'valor']) &&
        CATEGORIAS_MEMORIA.includes(i.categoria as CategoriaMemoria) && texto(i.chave, 60) && texto(i.valor, 280) &&
        (i.ate === undefined || data(i.ate));
    case 'orientar':
      return so(i, ['tipo','resumo','possibilidades','proximosPassos'], ['tipo','resumo','possibilidades','proximosPassos']) && texto(i.resumo, 400) &&
        Array.isArray(i.possibilidades) && i.possibilidades.length <= 3 && i.possibilidades.every(p => texto(p, 220)) &&
        Array.isArray(i.proximosPassos) && i.proximosPassos.length >= 1 && i.proximosPassos.length <= 5 && i.proximosPassos.every(p => texto(p, 220));
    case 'pergunta':
      return so(i, ['tipo', 'texto'], ['tipo', 'texto']) && texto(i.texto, 200);
    case 'nao_suportado':
      return so(i, ['tipo', 'motivo'], ['tipo', 'motivo']) && texto(i.motivo, 200);
    default:
      return false;
  }
}

/** Valida a saída da IA (já em JSON). Tudo ou nada: um item inválido recusa o pedido. */
export function validarPedido(v: unknown): { ok: true; pedido: Pedido } | { ok: false; motivo: string } {
  if (!ehObj(v) || !so(v, ['versao', 'intencoes'], ['versao', 'intencoes'])) return { ok: false, motivo: 'formato' };
  if (v.versao !== VERSAO_INTENCAO) return { ok: false, motivo: 'versao' };
  if (!Array.isArray(v.intencoes) || v.intencoes.length === 0 || v.intencoes.length > MAX_INTENCOES) return { ok: false, motivo: 'quantidade' };
  if (!v.intencoes.every(intencaoValida)) return { ok: false, motivo: 'intencao' };
  return { ok: true, pedido: { versao: VERSAO_INTENCAO, intencoes: v.intencoes as Intencao[] } };
}

/* Política (§6): o modelo não decide risco nem autorização. Toda operação do MVP é interna e reversível,
   e pede aprovação por padrão. Não há ferramenta externa (compra, pagamento, mensagem) no MVP. */
export type Risco = 'consulta' | 'interna_reversivel' | 'sensivel_externa' | 'bloqueada';
export const FERRAMENTAS = {
  'tarefa.reagendar': 'interna_reversivel',
  'tarefa.criar': 'interna_reversivel',
  'habito.criar': 'interna_reversivel',
  'atividade.reagendar': 'interna_reversivel',
  'compromisso.criar': 'interna_reversivel',
  'compra.adicionar': 'interna_reversivel',
  'compra.marcar_comprado': 'interna_reversivel',
  'plano.pausar': 'interna_reversivel',
  'memoria.salvar': 'interna_reversivel',
} as const satisfies Record<string, Risco>;
export type Ferramenta = keyof typeof FERRAMENTAS;

// Capacidade implementada não se confunde com operação apenas prevista.
export const DISPONIBILIDADE_FERRAMENTAS = {
  'tarefa.reagendar': 'executavel',
  'tarefa.criar': 'executavel',
  'habito.criar': 'executavel',
  'atividade.reagendar': 'executavel',
  'compromisso.criar': 'executavel',
  'compra.adicionar': 'executavel',
  'compra.marcar_comprado': 'executavel',
  'plano.pausar': 'executavel',
  'memoria.salvar': 'executavel',
} as const satisfies Record<Ferramenta, 'executavel' | 'planejada'>;

export const ferramentaAplicavel = (f: string): f is Ferramenta =>
  Object.prototype.hasOwnProperty.call(DISPONIBILIDADE_FERRAMENTAS, f) &&
  DISPONIBILIDADE_FERRAMENTAS[f as Ferramenta] === 'executavel';

export const ferramentasAplicaveis = () => (Object.keys(FERRAMENTAS) as Ferramenta[]).filter(ferramentaAplicavel);

export const riscoDe = (f: string): Risco => (Object.prototype.hasOwnProperty.call(FERRAMENTAS, f) ? FERRAMENTAS[f as Ferramenta] : 'bloqueada');
export const precisaAprovar = (f: string, autorizadas: readonly string[] = []) =>
  riscoDe(f) !== 'interna_reversivel' || !autorizadas.includes(f);

/** O transporte de qualquer fornecedor termina na mesma validação, sem confiar no schema remoto. */
export function lerRespostaIA(texto: string): Pedido | null {
  try { const v = validarPedido(JSON.parse(texto)); return v.ok ? v.pedido : null; }
  catch { return null; }
}
