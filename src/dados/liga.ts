/* O lugar da casa na liga desta semana, para a capa da Casa ("Liga Ouro · 3º lugar"). Vem do ranking de casas (house_ranking, em
   src/dados/pontos.ts); sem ele, ou antes de a casa pontuar na semana, null e a capa mostra só o nome da liga. */
import { useEffect, useState } from 'react';

import { useDados } from './dados';
import { lugarNaLiga, useJogo, useRanking } from './pontos';
import { minhaCasa, resultadoDaSemana, type Resultado } from './regras/ligas';
import { gravar, ler } from '@/lib/guardado';

export function useLugarNaLiga(): number | null {
  const { liga } = useJogo();
  return lugarNaLiga(useRanking(liga).D);
}

/* o resultado da semana que fechou (Gus, 01/11), uma vez por semana, na primeira vez que a pessoa abre o app na semana nova.
   Sem mudar o banco: o aparelho guarda a liga e a posição da última vez que viu o ranking (homya-liga-visto) e, quando a semana
   do ranking muda, compara com a liga de agora. Visto o resultado, homya-liga-resultado guarda a semana, e ele não volta. */
export function useResultadoDaLiga(): [Resultado | null, () => void] {
  const { casaId } = useDados();
  const { liga } = useJogo();
  const { D } = useRanking(liga);
  const [r, setR] = useState<Resultado | null>(null);
  useEffect(() => {
    if (!casaId || !D?.public || !D.ws) return;
    const kV = `homya-liga-visto-${casaId}`,
      kR = `homya-liga-resultado-${casaId}`;
    (async () => {
      const visto = await ler<{ ws: string; league: number; pos: number | null } | null>(kV, null);
      const mostrado = await ler<string | null>(kR, null);
      if (visto && visto.ws !== D.ws && mostrado !== D.ws) {
        const res = resultadoDaSemana(visto.league, D.league, visto.pos);
        if (res && (res.tipo !== 'ficou' || res.pos)) setR(res);
      }
      const me = minhaCasa(D);
      gravar(kV, { ws: D.ws, league: D.league, pos: me && me.pts > 0 ? me.pos : null });
    })();
  }, [casaId, D?.ws, D?.league]); // eslint-disable-line react-hooks/exhaustive-deps
  const fechar = () => {
    setR(null);
    if (casaId && D?.ws) gravar(`homya-liga-resultado-${casaId}`, D.ws);
  };
  return [r, fechar];
}
