/* Editar Hoje: grava o que a pessoa liga e desliga (set_tela, v110), por pessoa e em todos os aparelhos. As regras em regras/telas.ts. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';
import { ligadoNa, mudarNa, telaDe } from './regras/telas';

export function useTela(t: 'hoje' | 'casa' | 'compras') {
  const { dados, casaId, mudar } = useDados();
  const c = telaDe(dados.perfil.telas, t);
  const ligado = useCallback((k: string, padrao: boolean) => ligadoNa(c, k, padrao), [c]);
  const trocar = useCallback(
    (k: string, on: boolean, padrao: boolean) => {
      const novo = mudarNa(telaDe(dados.perfil.telas, t), k, on, padrao);
      mudar(d => ({ ...d, perfil: { ...d.perfil, telas: { ...(d.perfil.telas ?? {}), [t]: novo } } }));
      chamarFuncao('set_tela', { p_key: t, p_cfg: novo }, casaId);
    },
    [casaId, dados.perfil.telas, mudar, t],
  );
  return { ligado, trocar };
}
