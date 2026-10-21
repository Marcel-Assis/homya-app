/* A liga vista de fora e o fechamento da semana, como o PWA (js/ranking.js): o detalhe de outra casa (house_detail, só o que a
   casa mostra no ranking) e o resultado da semana passada (house_trophies da sua casa). Leem só quando a página abre. */
import { useEffect, useState } from 'react';

import { hojeStr, somarDias } from '@/lib/datas';
import { useDados } from './dados';
import { inicioDaSemana } from './regras/casa';
import { supabase } from './supabase';

export type MoradorDeFora = { name: string; avatar: string | null; title: string | null; border: number | null; total: number };
export type CasaDeFora = {
  name: string;
  avatar: string | null;
  frame: string | null;
  title: string | null;
  harmony: number | null;
  league: number | null;
  gold: number;
  silver: number;
  bronze: number;
  hits: number;
  last: { ws: string; pos: number; league: number; houses: number } | null;
  members: MoradorDeFora[] | null;
};
/* carregando: undefined; fora do ranking ou sem internet: null */
export function useCasaDaLiga(id: string | null) {
  const [d, setD] = useState<{ id: string; casa: CasaDeFora | null } | undefined>();
  useEffect(() => {
    if (!id) return;
    let vivo = true;
    supabase.rpc('house_detail', { p_id: id }).then(
      r => (vivo ? setD({ id, casa: r.error ? null : (r.data as CasaDeFora | null) }) : undefined),
      () => (vivo ? setD({ id, casa: null }) : undefined),
    );
    return () => {
      vivo = false;
    };
  }, [id]);
  return d?.id === id ? d.casa : undefined;
}

export type Resultado = { ws: string; league: number; pos: number; houses: number; pts: number; hit: boolean; moved: number | null; mvp: string | null; mvp_pts: number | null };
/* o resultado da semana que fechou no domingo (null: a casa não pontuou na liga ou sem internet) */
export function useResultadoDaSemana(ligada = true) {
  const { casaId } = useDados();
  const ws = somarDias(inicioDaSemana(hojeStr()), -7);
  const [r, setR] = useState<{ k: string; t: Resultado | null } | undefined>();
  const k = `${casaId}|${ws}`;
  useEffect(() => {
    if (!casaId || !ligada) return;
    let vivo = true;
    supabase
      .from('house_trophies')
      .select('ws,league,pos,houses,pts,hit,moved,mvp,mvp_pts')
      .eq('household_id', casaId)
      .eq('ws', ws)
      .maybeSingle()
      .then(
        x => (vivo ? setR({ k, t: x.error ? null : ((x.data as Resultado | null) ?? null) }) : undefined),
        () => (vivo ? setR({ k, t: null }) : undefined),
      );
    return () => {
      vivo = false;
    };
  }, [casaId, ligada, ws, k]);
  return r?.k === k ? r.t : undefined;
}
