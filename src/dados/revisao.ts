/* Pedir para outra pessoa ver um gasto ou uma conta: a tela muda na hora e a gravação vai pela fila (money_review, security definer:
   quem responde não é dono da linha). Regras em regras/revisao.ts. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';
import { revisaoDepois, type OpRev, type TipoRev } from './regras/revisao';

export function useRevisao() {
  const { eu, casaId, mudar } = useDados();
  return useCallback(
    (t: TipoRev, id: string, op: OpRev, x: { to?: string; m?: string | null; note?: string } = {}) => {
      if (!eu || !casaId) return;
      mudar(d =>
        t === 'g'
          ? { ...d, gastos: d.gastos.map(g => (g.id === id ? { ...g, review: revisaoDepois(g.review, op, eu, x) } : g)) }
          : { ...d, contas: d.contas.map(c => (c.id === id ? { ...c, review: revisaoDepois(c.review, op, eu, x) } : c)) },
      );
      chamarFuncao('money_review', { p_t: t, p_id: id, p_op: op, p_to: x.to ?? null, p_note: x.note ?? null, p_month: x.m ?? null }, casaId);
    },
    [eu, casaId, mudar],
  );
}
