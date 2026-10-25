/* Os pontos que esperam o ok (approveDone do PWA, js/tasks.js): um responsável aprova (os pontos entram) ou deixa sem pontos
   (a tarefa continua feita). Pela fila, a tela muda na hora; approve_completion no banco confere que é um responsável. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';

export function useAprovarPontos() {
  const { dados, casaId, mudar } = useDados();
  return useCallback(
    (id: string, ok: boolean) => {
      const c = dados.conclusoes.find(x => x.id === id);
      if (!c?.held) return null;
      const pts = c.held;
      mudar(d => ({ ...d, conclusoes: d.conclusoes.map(x => (x.id === id ? { ...x, points: ok ? pts : 0, held: null } : x)) }));
      chamarFuncao('approve_completion', { p_id: id, p_ok: ok }, casaId);
      const nome = dados.membros.find(m => m.user_id === c.user_id)?.display_name.split(' ')[0] ?? 'quem fez';
      return ok ? `Aprovado: +${pts} pts para ${nome}` : 'Ficou sem pontos (a tarefa continua feita)';
    },
    [dados.conclusoes, dados.membros, casaId, mudar],
  );
}
