/* As dicas de uma vez: se a pessoa ainda não viu (perfil.guias) e marcar como vista, na tela na hora e na conta pela fila.
   As regras ficam em src/dados/regras/dicas.ts. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';
import { CHAVE_DICA, mostraDica, type ParaQuem } from './regras/dicas';

export function useDicas() {
  const { dados, doBanco, casaId, mudar } = useDados();
  const guias = dados.perfil.guias || [];
  const mostra = useCallback((chave: string, so?: ParaQuem) => mostraDica(chave, guias, doBanco, so), [guias, doBanco]);
  const marcar = useCallback(
    (chave: string) => {
      if (!casaId || !CHAVE_DICA.test(chave)) return;
      mudar(d => (d.perfil.guias?.includes(chave) ? d : { ...d, perfil: { ...d.perfil, guias: [...(d.perfil.guias || []), chave] } }));
      chamarFuncao('mark_guide_done', { p_id: chave }, casaId);
    },
    [casaId, mudar],
  );
  return { mostra, marcar, guias };
}
