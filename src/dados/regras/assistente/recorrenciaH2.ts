import { validarPedido } from '../../../../supabase/functions/assistente/contrato';
import { caiNoDia, colunasDe } from '../tarefas';
import { somarDias } from '../../../lib/datas';
import { formTarefaDaOperacao, operacoesDiretas } from './operacoes';
import { validarPedidoPrimeiraFatia } from './primeiraFatia';

type Excecao = { origem: string } & (
  | { estado: 'concluida' | 'pulada' }
  | { estado: 'reagendada'; destino: string }
);
type Ocorrencia = {
  origem: string; dia: string; estado: 'prevista' | 'concluida' | 'pulada' | 'reagendada';
};
type Projecao =
  | { estado: 'invalida'; motivo: 'entrada' | 'serie' | 'excecao' }
  | { estado: 'projetada'; primeira: string; ocorrencias: Ocorrencia[]; transferidas: Ocorrencia[] };

function diaCivil(v: unknown): v is string {
  // O cálculo civil legado usa Date local e não formata anos com menos de quatro dígitos.
  return typeof v === 'string' && v >= '1001-01-01' && v <= '9998-12-31' &&
    validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;
}

function lerExcecao(v: unknown): Excecao | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v) ||
      !('origem' in v) || !diaCivil(v.origem) || !('estado' in v)) return null;
  const chaves = Object.keys(v);
  if (!chaves.includes('origem') || !chaves.includes('estado')) return null;
  if ((v.estado === 'concluida' || v.estado === 'pulada') && chaves.length === 2) {
    return {origem:v.origem,estado:v.estado};
  }
  if (v.estado === 'reagendada' && chaves.length === 3 && chaves.includes('destino') &&
      'destino' in v && diaCivil(v.destino) && v.destino !== v.origem) {
    return {origem:v.origem,estado:v.estado,destino:v.destino};
  }
  return null;
}

/** Projeção candidata de uma série sintética, sem dados H1, UUID real ou persistência.
 * Reutiliza a regra civil e a normalização da primeira ocorrência do formulário existente.
 * A chave lógica dentro de uma série é a data original, não a data exibida.
 * Exceções fornecidas devem ser completas para a janela e incluir transferências de fora.
 * Não é uma nova ferramenta anunciada à IA nem uma migração do banco.
 */
export function projetarSerieH2(entrada: unknown, periodo: unknown, excecoes: unknown): Projecao {
  const p = validarPedido(entrada);
  const q = validarPedidoPrimeiraFatia(periodo);
  if (!p.ok || p.pedido.intencoes.length !== 1 || !q.ok || q.pedido.tipo !== 'consultar' ||
      !diaCivil(q.pedido.inicio) || !diaCivil(q.pedido.fim)) return {estado:'invalida',motivo:'entrada'};
  const i = p.pedido.intencoes[0];
  if (i.tipo !== 'criar_tarefa' || !i.recorrencia || !diaCivil(i.data) ||
      (i.ate !== undefined && !diaCivil(i.ate))) return {estado:'invalida',motivo:'serie'};
  const r = operacoesDiretas([i], new Map(), i.data);
  const op = r.operacoes[0];
  if (r.operacoes.length !== 1 || op?.ferramenta !== 'tarefa.criar') return {estado:'invalida',motivo:'serie'};
  const cols = colunasDe(formTarefaDaOperacao(op.args,i.data));
  const primeira = cols.due_date;
  if (!diaCivil(primeira) || !cols.recurrence_days ||
      (cols.repeat_until && primeira > cols.repeat_until)) return {estado:'invalida',motivo:'serie'};
  const prevista = (d: string) => (!cols.repeat_until || d <= cols.repeat_until) && caiNoDia(cols,d);

  if (!Array.isArray(excecoes) || excecoes.length > 200) return {estado:'invalida',motivo:'excecao'};
  const porOrigem = new Map<string,Excecao>();
  for (const bruto of excecoes) {
    const e = lerExcecao(bruto);
    if (!e || porOrigem.has(e.origem) || !prevista(e.origem)) return {estado:'invalida',motivo:'excecao'};
    porOrigem.set(e.origem,e);
  }
  const {inicio,fim} = q.pedido;
  const dentro = (dia: string) => dia >= inicio && dia <= fim;
  const origens = new Set<string>();
  for (let d = inicio; d <= fim; d = somarDias(d,1)) {
    if (prevista(d)) origens.add(d);
  }
  for (const e of porOrigem.values()) {
    if (e.estado === 'reagendada' && dentro(e.destino)) origens.add(e.origem);
  }
  const ocorrencias: Ocorrencia[] = [], transferidas: Ocorrencia[] = [];
  for (const origem of origens) {
    const e = porOrigem.get(origem);
    const o: Ocorrencia = {origem,dia:e?.estado === 'reagendada' ? e.destino : origem,estado:e?.estado ?? 'prevista'};
    (dentro(o.dia) ? ocorrencias : transferidas).push(o);
  }
  const ordenar = (a: Ocorrencia,b: Ocorrencia) => a.dia.localeCompare(b.dia) || a.origem.localeCompare(b.origem);
  ocorrencias.sort(ordenar);
  transferidas.sort(ordenar);
  return {estado:'projetada',primeira,ocorrencias,transferidas};
}
