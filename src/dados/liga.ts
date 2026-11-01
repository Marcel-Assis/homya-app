/* O lugar da casa na liga do mês, para a capa da Casa ("Liga Ouro · 3º lugar"), e o fechamento do mês que passou. Vêm do ranking de
   casas (house_ranking, em src/dados/pontos.ts) e de house_seasons (v169). */
import { useEffect, useState } from 'react';

import { nomeMes } from '@/lib/datas';
import { useDados } from './dados';
import { lugarNaLiga, useJogo, useRanking } from './pontos';
import { textoDoMes, type ResultadoDoMes } from './regras/ligas';
import { supabase } from './supabase';
import { gravar, ler } from '@/lib/guardado';

export function useLugarNaLiga(): number | null {
  const { liga } = useJogo();
  return lugarNaLiga(useRanking(liga).D);
}

/* o mês que fechou (Gus, 01/11), uma vez, na primeira abertura dos 7 primeiros dias do mês novo: a liga a que a casa chegou e o
   lugar. Visto, homya-liga-mes guarda o mês, e ele não volta. Sem pontos no mês passado (sem linha em house_seasons), nada. */
export type MesDaLiga = ResultadoDoMes & { titulo: string; frase: string };
export function useResultadoDaLiga(): [MesDaLiga | null, () => void] {
  const { casaId } = useDados();
  const { liga } = useJogo();
  const [r, setR] = useState<MesDaLiga | null>(null);
  const hoje = new Date();
  const mes = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
  const k = `${mes.getFullYear()}-${String(mes.getMonth() + 1).padStart(2, '0')}-01`;
  const cedo = hoje.getDate() <= 7;
  useEffect(() => {
    if (!casaId || !liga || !cedo) return;
    let vivo = true;
    (async () => {
      if ((await ler<string | null>(`homya-liga-mes-${casaId}`, null)) === k) return;
      const x = await supabase.from('house_seasons').select('month,league,pos,houses,pts').eq('household_id', casaId).eq('month', k).maybeSingle().then(
        y => y,
        () => ({ data: null, error: true }),
      );
      const t = !x.error ? (x.data as ResultadoDoMes | null) : null;
      if (!vivo || !t) return;
      const [titulo, frase] = textoDoMes(t, nomeMes(k));
      setR({ ...t, titulo, frase });
    })();
    return () => {
      vivo = false;
    };
  }, [casaId, liga, cedo, k]);
  const fechar = () => {
    setR(null);
    if (casaId) gravar(`homya-liga-mes-${casaId}`, k);
  };
  return [r, fechar];
}
