/* Core: autorização local de uma proposta já revisada. Sem rede, IA ou persistência. */
import { ferramentaAplicavel } from '../../../../supabase/functions/assistente/contrato';
import type { Operacao } from './operacoes';

export type EscopoRevisao = { pessoa: string | null; casa: string | null; dia: string };
type Pendente = { execucao: string; escopo: EscopoRevisao; operacoes: Operacao[] };
const mesmoEscopo = (a: EscopoRevisao, b: EscopoRevisao) => a.pessoa === b.pessoa && a.casa === b.casa && a.dia === b.dia;

/** Controle local da proposta emitida. A revisão entrega IDs; os argumentos vêm da cópia canônica, não do chamador.
 * Uma proposta é consumida antes da primeira gravação. Não substitui RLS nem idempotência durável entre aparelhos. */
export function criarControleRevisao() {
  let pendente: Pendente | null = null;
  let emExecucao: string | null = null;
  return {
    publicar(execucao: string, escopo: EscopoRevisao, operacoes: readonly Operacao[]) {
      pendente = { execucao, escopo: { ...escopo }, operacoes: operacoes.map(o => ({ ...o, args: { ...o.args } })) };
    },
    consumir(execucao: string, escopo: EscopoRevisao, ids: readonly string[]): Operacao[] | null {
      if (emExecucao || !pendente || !escopo.pessoa || pendente.execucao !== execucao || !mesmoEscopo(pendente.escopo, escopo)) return null;
      const selecionadas = new Set(ids);
      if (!ids.length || selecionadas.size !== ids.length) return null;
      const ops = pendente.operacoes.filter(o => selecionadas.has(o.id));
      if (ops.length !== ids.length || !ops.every(o => ferramentaAplicavel(o.ferramenta))) return null;
      pendente = null;
      emExecucao = execucao;
      return ops;
    },
    finalizar(execucao: string) {
      if (emExecucao === execucao) emExecucao = null;
    },
  };
}
