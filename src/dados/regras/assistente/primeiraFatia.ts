// Contrato candidato H2, independente de UI, rede e banco. Não é ferramenta anunciada à IA.
export const VERSAO_PRIMEIRA_FATIA = 1;
type Base = { versao: 1 };
type Mutacao = Base & { operacaoId: string };
type Alteracao = Mutacao & { ref: string; revisao: number };
type Periodo = Base & { tipo: 'consultar'; inicio: string; fim: string; fuso: string };
export type PedidoPrimeiraFatia =
  | Periodo
  | (Mutacao & { tipo: 'criar'; titulo: string; dia: string; hora: string | null })
  | (Alteracao & { tipo: 'concluir' })
  | (Alteracao & { tipo: 'reabrir' })
  | (Alteracao & { tipo: 'reagendar'; dia: string; hora: string | null });

export type ReferenciaPrimeiraFatia = {
  tipo: 'tarefa' | 'compromisso';
  revisao: number;
  estado?: 'aberta' | 'concluida';
};

// Confirmação de persistência só pode ser produzida pelo adaptador que a verificou.
export type ResultadoMutacaoPrimeiraFatia =
  | { estado: 'confirmado'; operacaoId: string; revisao: number }
  | { estado: 'pendente' | 'indeterminado'; operacaoId: string }
  | { estado: 'conflito' | 'recusado'; operacaoId: string };

type Validacao = { ok: true; pedido: PedidoPrimeiraFatia } | { ok: false; motivo: 'versao' | 'formato' };
const formato = { ok: false, motivo: 'formato' } as const;
const versao = { ok: false, motivo: 'versao' } as const;
function objeto(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function chaves(v: Record<string, unknown>, esperadas: string[]): boolean {
  const ks = Object.keys(v);
  return ks.length === esperadas.length && esperadas.every(k => Object.prototype.hasOwnProperty.call(v,k));
}
function diaValido(v: unknown): v is string {
  if (typeof v !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v) || v.startsWith('0000')) return false;
  const d = new Date(v + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === v;
}
function horaValida(v: unknown): v is string | null {
  return v === null || typeof v === 'string' && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
}
function fusoValido(v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 100 || !/^(?:UTC|[A-Za-z_+-]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(v)) return false;
  try { new Intl.DateTimeFormat('pt-BR',{ timeZone:v }); return true; } catch { return false; }
}
function operacaoValida(v: unknown): v is string {
  return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
}
function referenciaValida(v: unknown): v is string {
  return typeof v === 'string' && /^t[1-9][0-9]{0,8}$/.test(v);
}
function revisaoValida(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}
function tituloNormalizado(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 120) return null;
  const titulo = v.trim().replace(/\s+/g,' ');
  return titulo.length ? titulo : null;
}

/** Validação do envelope, não autorização. O proprietário nunca é parâmetro do pedido. */
export function validarPedidoPrimeiraFatia(entrada: unknown): Validacao {
  if (!objeto(entrada)) return formato;
  if (entrada.versao !== VERSAO_PRIMEIRA_FATIA) return versao;
  const { tipo } = entrada;
  if (tipo === 'consultar') {
    const { inicio,fim,fuso } = entrada;
    if (!chaves(entrada,['versao','tipo','inicio','fim','fuso']) || !diaValido(inicio) || !diaValido(fim) || !fusoValido(fuso)) return formato;
    const dias = (Date.parse(fim+'T00:00:00Z')-Date.parse(inicio+'T00:00:00Z'))/86400000;
    if (dias < 0 || dias > 30) return formato;
    return { ok:true,pedido:{ versao:1,tipo,inicio,fim,fuso } };
  }
  const { operacaoId,dia,hora,ref,revisao } = entrada;
  if (!operacaoValida(operacaoId)) return formato;
  if (tipo === 'criar') {
    const titulo = tituloNormalizado(entrada.titulo);
    if (!chaves(entrada,['versao','tipo','operacaoId','titulo','dia','hora']) || titulo === null || !diaValido(dia) || !horaValida(hora)) return formato;
    return { ok:true,pedido:{ versao:1,tipo,operacaoId,titulo,dia,hora } };
  }
  if (!referenciaValida(ref) || !revisaoValida(revisao)) return formato;
  if (tipo === 'reagendar') {
    if (!chaves(entrada,['versao','tipo','operacaoId','ref','revisao','dia','hora']) || !diaValido(dia) || !horaValida(hora)) return formato;
    return { ok:true,pedido:{ versao:1,tipo,operacaoId,ref,revisao,dia,hora } };
  }
  if ((tipo === 'concluir' || tipo === 'reabrir') && chaves(entrada,['versao','tipo','operacaoId','ref','revisao'])) {
    return { ok:true,pedido:{ versao:1,tipo,operacaoId,ref,revisao } };
  }
  return formato;
}

type Edicao = Extract<PedidoPrimeiraFatia, { ref: string }>;

/**
 * Pré-condição sobre recorte autorizado, não substitui RLS nem a transação.
 * O mapa é montado pelo executor de confiança, nunca por dados vindos da IA.
 * O adaptador deve resolver replay idempotente antes desta verificação e revalidá-la na escrita.
 */
export function verificarEdicaoPrimeiraFatia(pedido: Edicao, autorizadas: ReadonlyMap<string, ReferenciaPrimeiraFatia>): 'permitida' | 'recusada' | 'conflito' {
  const atual = autorizadas.get(pedido.ref);
  if (!atual || atual.tipo !== 'tarefa') return 'recusada';
  if (atual.revisao !== pedido.revisao) return 'conflito';
  const esperada = pedido.tipo === 'reabrir' ? 'concluida' : 'aberta';
  return atual.estado === esperada ? 'permitida' : 'recusada';
}


type Consulta = Extract<PedidoPrimeiraFatia, { tipo: 'consultar' }>;
type Comando = Exclude<PedidoPrimeiraFatia, Consulta>;
type ItemBase = { ref: string; titulo: string; dia: string; hora: string | null; revisao: number };
export type ItemPrimeiraFatia =
  | (ItemBase & { tipo: 'tarefa'; estado: 'aberta' | 'concluida' })
  | (ItemBase & { tipo: 'compromisso'; fim: string | null });
export type ResultadoConsultaPrimeiraFatia =
  | { estado: 'completo' | 'limite'; itens: ItemPrimeiraFatia[] }
  | { estado: 'indisponivel' };

function validarItem(v: unknown, pedido: Consulta): ItemPrimeiraFatia | null {
  if (!objeto(v)) return null;
  const { ref,titulo,dia,hora,revisao,tipo } = v;
  const nome = tituloNormalizado(titulo);
  if (nome === null || !diaValido(dia) || dia < pedido.inicio || dia > pedido.fim || !horaValida(hora) || !revisaoValida(revisao)) return null;
  const base = { titulo:nome,dia,hora,revisao };
  if (tipo === 'tarefa' && referenciaValida(ref) && (v.estado === 'aberta' || v.estado === 'concluida') && chaves(v,['tipo','ref','titulo','dia','hora','revisao','estado'])) {
    return { ...base,tipo,ref,estado:v.estado };
  }
  if (tipo === 'compromisso' && typeof ref === 'string' && /^c[1-9][0-9]{0,8}$/.test(ref) && horaValida(v.fim) &&
      (v.fim === null || hora !== null && v.fim > hora) && chaves(v,['tipo','ref','titulo','dia','hora','revisao','fim'])) {
    return { ...base,tipo,ref,fim:v.fim };
  }
  return null;
}

/** Valida a projeção do adaptador confiável. Não concede autorização, nem comprova completude da consulta no banco. */
export function validarConsultaPrimeiraFatia(pedido: Consulta, entrada: unknown): ResultadoConsultaPrimeiraFatia {
  if (!objeto(entrada) || !chaves(entrada,['versao','inicio','fim','fuso','estado','itens']) ||
      entrada.versao !== VERSAO_PRIMEIRA_FATIA || entrada.inicio !== pedido.inicio || entrada.fim !== pedido.fim || entrada.fuso !== pedido.fuso ||
      (entrada.estado !== 'completo' && entrada.estado !== 'limite') || !Array.isArray(entrada.itens) || entrada.itens.length > 200) return { estado:'indisponivel' };
  const itens: ItemPrimeiraFatia[] = [], refs = new Set<string>();
  for (const valor of entrada.itens) {
    const item = validarItem(valor,pedido);
    if (!item || refs.has(item.ref)) return { estado:'indisponivel' };
    itens.push(item);refs.add(item.ref);
  }
  return { estado:entrada.estado,itens };
}

/** Resposta inválida após tentativa de escrita é indeterminada, nunca sucesso nem autorização para repetir com novo UUID. */
export function validarResultadoPrimeiraFatia(pedido: Comando, entrada: unknown): ResultadoMutacaoPrimeiraFatia {
  return validarReciboMutacaoH2(pedido.operacaoId,pedido.tipo==='criar'?0:pedido.revisao+1,entrada);
}

/** Validador compartilhado de recibo terminal, sem conceder autorização. */
export function validarReciboMutacaoH2(operacaoId:string,esperada:number,entrada:unknown):ResultadoMutacaoPrimeiraFatia {
  const incerto = { estado:'indeterminado',operacaoId } as const;
  if (!objeto(entrada) || entrada.versao !== VERSAO_PRIMEIRA_FATIA || entrada.operacaoId !== operacaoId) return incerto;
  const { estado,revisao } = entrada;
  if (estado === 'confirmado') {
    if (!chaves(entrada,['versao','operacaoId','estado','revisao']) || !revisaoValida(revisao) || revisao !== esperada) return incerto;
    return { estado,operacaoId,revisao };
  }
  if (!chaves(entrada,['versao','operacaoId','estado'])) return incerto;
  if (estado === 'pendente' || estado === 'indeterminado' || estado === 'conflito' || estado === 'recusado') return { estado,operacaoId };
  return incerto;
}
