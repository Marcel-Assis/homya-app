/* Fazer um hábito junto (v224, DEC-M-121): as gravações da dupla. Como o resto do app, a tela muda na hora e a gravação vai pela
   fila (chamarFuncao), que funciona sem internet. O resumo da pessoa (o que o outro vê) é montado aqui no aparelho e só é mandado
   quando muda. Regras em regras/habitos/dupla.ts. */
import { useCallback, useEffect, useMemo } from 'react';

import { useDados } from './dados';
import { chamarFuncao, novoId } from './fila';
import { useCtxHabitos } from './habitos';
import { duplaDoHabito, lados, mesmoResumo, resumoParaDupla, viva, type Dupla, type ResumoDupla } from './regras/habitos/dupla';

export function useDuplas() {
  const { dados, eu, casaId, mudar } = useDados();
  const duplas = useMemo(() => (eu ? dados.duplas.filter(d => d.created_by === eu || d.partner === eu) : []), [dados.duplas, eu]);
  const trocar = useCallback((d: Dupla) => mudar(x => ({ ...x, duplas: [...x.duplas.filter(y => y.id !== d.id), d] })), [mudar]);

  const convidar = useCallback(
    (g: { id: string; kind: string; title: string }, com: string) => {
      if (!eu || !casaId) return null;
      const d: Dupla = {
        id: novoId(),
        household_id: casaId,
        created_by: eu,
        partner: com,
        goal_a: g.id,
        goal_b: null,
        kind: g.kind,
        title: g.title.slice(0, 80),
        status: 'open',
        view_a: null,
        view_b: null,
        cheer_a: null,
        cheer_b: null,
        created_at: new Date().toISOString(),
        accepted_at: null,
      };
      trocar(d);
      chamarFuncao('dupla_convidar', { p_goal: g.id, p_partner: com, p_id: d.id }, casaId);
      return d;
    },
    [eu, casaId, trocar],
  );
  const responder = useCallback(
    (d: Dupla, sim: boolean, goal: string | null) => {
      trocar({ ...d, status: sim ? 'active' : 'no', goal_b: sim ? goal : null, accepted_at: sim ? new Date().toISOString() : null });
      chamarFuncao('dupla_responder', { p_id: d.id, p_sim: sim, p_goal: sim ? goal : null }, casaId);
    },
    [casaId, trocar],
  );
  const sair = useCallback(
    (d: Dupla) => {
      trocar({ ...d, status: d.status === 'open' && d.partner === eu ? 'no' : 'left' });
      chamarFuncao('dupla_sair', { p_id: d.id }, casaId);
    },
    [eu, casaId, trocar],
  );
  /* "Dar força": uma vez por dia (o banco confere de novo); devolve se deu */
  const darForca = useCallback(
    (d: Dupla, hoje: string) => {
      const L = lados(d, eu ?? '');
      if (L.minhaForca === hoje) return false;
      trocar(d.created_by === eu ? { ...d, cheer_a: hoje } : { ...d, cheer_b: hoje });
      chamarFuncao('dupla_forca', { p_id: d.id }, casaId);
      return true;
    },
    [eu, casaId, trocar],
  );
  const mostrar = useCallback(
    (d: Dupla, r: ResumoDupla) => {
      trocar(d.created_by === eu ? { ...d, view_a: r } : { ...d, view_b: r });
      chamarFuncao('dupla_mostrar', { p_id: d.id, p_resumo: r }, casaId);
    },
    [eu, casaId, trocar],
  );
  return { duplas, convidar, responder, sair, darForca, mostrar };
}

/* manda o meu resumo de cada dupla viva quando ele muda (montado no Pessoal e na página do hábito; o mesmo resumo não sai de novo) */
export function useResumosDaDupla() {
  const { eu } = useDados();
  const ctx = useCtxHabitos();
  const { duplas, mostrar } = useDuplas();
  useEffect(() => {
    if (!ctx || !eu) return;
    for (const d of duplas) {
      if (!viva(d)) continue;
      const L = lados(d, eu);
      const g = L.meuGoal ? ctx.habitos.find(x => x.id === L.meuGoal && x.created_by === eu) : null;
      if (!g || duplaDoHabito(g, duplas)?.id !== d.id) continue;
      const r = resumoParaDupla(g, ctx);
      if (!mesmoResumo(L.minhaVista, r)) mostrar(d, r);
    }
  }, [ctx, eu, duplas, mostrar]);
}
