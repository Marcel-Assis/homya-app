/* A liga vista de fora, como o PWA (js/ranking.js): o detalhe de outra casa (house_detail, só o que a casa mostra no ranking).
   Lê só quando a página abre. */
import { useEffect, useState } from 'react';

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
