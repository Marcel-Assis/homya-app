/* O lugar da casa na liga da semana, para a capa da Casa ("Liga Ouro · 3º lugar"), e o fechamento da semana que passou. Vêm do ranking de
   casas (house_ranking, em src/dados/pontos.ts) e de house_seasons (v169). */
import { useEffect, useState } from 'react';

import { useDados } from './dados';
import { lugarNaLiga, useJogo, useRanking } from './pontos';
import { semanaPassada, textoDoMes, type ResultadoDoMes } from './regras/ligas';
import { supabase } from './supabase';
import { gravar, ler } from '@/lib/guardado';

/* a semana em que a pessoa abriu a Liga (pela página ou pelo pedido do sino): o pedido da liga sai do número do sino e do Hoje
   (Gus 25/12/2026: tocava no aviso da liga e o número não saía). Guardada no aparelho, por casa; avisa quem lê na hora. */
const kVista = (casa: string) => `homya-liga-vista-${casa}`;
let vista: { casa: string; ws: string | null } | null = null;
const ouvintesDaVista = new Set<() => void>();
export function marcarLigaVista(casa: string, ws: string) {
  if (vista?.casa === casa && vista.ws === ws) return;
  vista = { casa, ws };
  ouvintesDaVista.forEach(f => f());
  void gravar(kVista(casa), ws);
}
export function useLigaVista(): string | null {
  const { casaId } = useDados();
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(n => n + 1);
    ouvintesDaVista.add(f);
    if (casaId && vista?.casa !== casaId)
      void ler<string | null>(kVista(casaId), null).then(ws => {
        if (vista?.casa === casaId) return;
        vista = { casa: casaId, ws };
        ouvintesDaVista.forEach(g => g());
      });
    return () => void ouvintesDaVista.delete(f);
  }, [casaId]);
  return vista?.casa === casaId ? vista.ws : null;
}

export function useLugarNaLiga(): number | null {
  const { liga } = useJogo();
  return lugarNaLiga(useRanking(liga).D);
}

/* a semana que fechou (v236, DEC-M-207; antes o mês, Gus 01/11), uma vez, na primeira abertura de segunda a quarta: a liga a que a
   casa chegou e o lugar. Visto, homya-liga-mes guarda a segunda-feira, e ela não volta. Sem pontos na semana passada (sem linha em
   house_seasons), nada. */
export type MesDaLiga = ResultadoDoMes & { titulo: string; frase: string };
export function useResultadoDaLiga(): [MesDaLiga | null, () => void] {
  const { casaId } = useDados();
  const { liga } = useJogo();
  const [r, setR] = useState<MesDaLiga | null>(null);
  const hoje = new Date();
  const k = semanaPassada(hoje);
  const cedo = hoje.getDay() >= 1 && hoje.getDay() <= 3;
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
      const [titulo, frase] = textoDoMes(t, 'Na semana passada');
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
