/* Editar Hoje: grava o que a pessoa liga e desliga (set_tela, v110), por pessoa e em todos os aparelhos. As regras em regras/telas.ts. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';
import { ligadoNa, mudarNa, telaDe, type Tela } from './regras/telas';

export function useTela(t: 'hoje' | 'casa' | 'compras') {
  const { dados, casaId, mudar } = useDados();
  /* a página O que aparece nas telas saiu (Gus 27/12/2026, DEC-M-249): Casa e Compras mostram sempre o padrão, para ninguém ficar
     com algo escondido sem ter onde ligar de volta. O Hoje continua guardando o que é estado (focovisto) */
  const c = telaDe(t === 'hoje' ? dados.perfil.telas : null, t);
  const ligado = useCallback((k: string, padrao: boolean) => ligadoNa(c, k, padrao), [c]);
  /* grava a tela inteira já mudada (a ordem dos atalhos da Casa, comOrdemDosAtalhos) */
  const gravar = useCallback(
    (novo: Tela) => {
      mudar(d => ({ ...d, perfil: { ...d.perfil, telas: { ...(d.perfil.telas ?? {}), [t]: novo } } }));
      chamarFuncao('set_tela', { p_key: t, p_cfg: novo }, casaId);
    },
    [casaId, mudar, t],
  );
  const trocar = useCallback((k: string, on: boolean, padrao: boolean) => gravar(mudarNa(telaDe(dados.perfil.telas, t), k, on, padrao)), [dados.perfil.telas, gravar, t]);
  return { cfg: c, ligado, trocar, gravar };
}

/* "O que é meu" (focoEu do PWA, Editar Hoje › O Homya mostra primeiro): só com mais gente na casa. Mora aqui para Casa e Finanças
   perguntarem sem importar do Hoje */
export function useFocoEu() {
  const { dados } = useDados();
  const { ligado } = useTela('hoje');
  return dados.membros.length > 1 && ligado('foco', false);
}
