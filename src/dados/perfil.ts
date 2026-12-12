/* O perfil e o plano, com as gravações (saveProfile, saveBorder, open_gift, set_hide do PWA). O apelido, o título e a borda vão
   pela fila (members); abrir a surpresa precisa do banco (o sorteio é lá), então espera a resposta. */
import { useCallback, useMemo } from 'react';

import { hojeStr } from '@/lib/datas';
import { useLiberarTudo } from './chavesDoAdmin';
import { useDados } from './dados';
import { chamarFuncao, gravarLinha } from './fila';
import { paraComparar } from './regras/medidas';
import { novaPausa } from './regras/pontos';
import { barraDaSurpresa, GIFT_GOAL, nivel, nivelDe, usosDe, type CtxPerfil } from './regras/perfil';
import { financasLiberadas, limite, planoDe, planosLigados, usado } from './regras/planos';
import { supabase } from './supabase';

/* o nível de um morador, para o anel de luz do avatar (Homya Seda, Gus 04/12/2026: o tom segue o nível). null com Pontos
   desligado (sem anel). Lê os números do banco (house_stats) e, sem eles, soma as tarefas carregadas, como statDe. */
export function useNivelDe(uid: string | null | undefined): number | null {
  const { dados } = useDados();
  return useMemo(() => {
    if (!uid || (dados.perfil.ocultos || []).includes('game')) return null;
    const m = dados.perfil.stats?.members?.find(x => x.user_id === uid);
    const total = m ? m.total_points : dados.conclusoes.filter(x => x.user_id === uid).reduce((s, x) => s + Number(x.points || 0), 0);
    return nivelDe(total).n;
  }, [uid, dados.perfil.ocultos, dados.perfil.stats, dados.conclusoes]);
}

/* a cor do anel que a pessoa escolheu (members.border na casa de agora; bordas/anel.ts decide se ainda vale) */
export function useEscolhaDoAnel(uid: string | null | undefined): number | null {
  const { dados } = useDados();
  if (!uid) return null;
  return (dados.membros.find(m => m.user_id === uid) as { border?: number | null } | undefined)?.border ?? null;
}

/* Finanças liberada para esta pessoa (no Plus, ou com os planos desligados) e ligada em Personalizar; leve, para o Hoje, o + e as compras */
export function useFinancas() {
  const { dados, eu } = useDados();
  /* o plano vale pelo login em todo aparelho, site incluído (DEC-M-052; P0 da avaliação, Gus 12/12/2026) */
  const ligados = planosLigados(dados.perfil.flags),
    plano = eu ? planoDe(eu, dados.perfil.planos) : 'free';
  return financasLiberadas(dados.perfil.ocultos, ligados, plano);
}

export function usePerfil() {
  const { dados, eu, casaId, mudar } = useDados();
  const hoje = hojeStr();
  const tudo = useLiberarTudo().ligado;
  const ctx: CtxPerfil | null = useMemo(() => {
    if (!eu) return null;
    const dia = new Map(dados.idas.map(x => [x.id, x.purchased_on]));
    return {
      eu,
      hoje,
      stats: dados.perfil.stats,
      presente: dados.perfil.presente,
      membros: dados.membros,
      conclusoes: dados.conclusoes,
      idas: dados.idas,
      precos: dados.itensIdas.map(i => paraComparar(i, dia.get(i.purchase_id) || hoje)),
      pagamentos: dados.pagamentos,
      usos: usosDe(eu, { conclusoes: dados.conclusoes, entradas: dados.entradas, compras: dados.compras, idas: dados.idas, pagamentos: dados.pagamentos }),
      tudo,
    };
  }, [eu, hoje, dados, tudo]);

  /* o plano vale pelo login em todo aparelho, site incluído (DEC-M-052; P0 da avaliação, Gus 12/12/2026) */
  const ligados = planosLigados(dados.perfil.flags),
    plano = eu ? planoDe(eu, dados.perfil.planos) : 'free';
  /* o limite já chegou? (só com os planos ligados) */
  const cheio = useCallback((k: string) => !!eu && usado(k, eu, dados, hoje) >= limite(k, ligados, plano), [eu, dados, hoje, ligados, plano]);
  /* "Pontos e ranking" desligado em Ajustes esconde nível, títulos, bordas e a surpresa */
  const jogo = !(dados.perfil.ocultos || []).includes('game');

  const trocarMembro = useCallback(
    (patch: { display_name?: string; avatar?: string | null; title?: string | null; border?: number | null }) => {
      if (!eu || !casaId) return () => {};
      const antes = dados.membros.find(m => m.user_id === eu);
      const volta = antes ? Object.fromEntries(Object.keys(patch).map(k => [k, (antes as Record<string, unknown>)[k] ?? null])) : null;
      mudar(d => ({ ...d, membros: d.membros.map(m => (m.user_id === eu ? { ...m, ...patch } : m)) }));
      gravarLinha('members', { user_id: eu, household_id: casaId }, { patch }, casaId);
      return () => {
        if (!volta) return;
        mudar(d => ({ ...d, membros: d.membros.map(m => (m.user_id === eu ? { ...m, ...volta } : m)) }));
        gravarLinha('members', { user_id: eu, household_id: casaId }, { patch: volta }, casaId);
      };
    },
    [eu, casaId, dados.membros, mudar],
  );
  /* título do nível atual grava null: acompanha os próximos níveis. A borda só grava quando muda de verdade: a cor do anel que a pessoa
     escolheu (members.border, bordas/anel.ts) não some ao trocar o título */
  const salvarTituloBorda = useCallback(
    (titulo: string | null, borda: number | null) => {
      if (!ctx) return () => {};
      const L = nivel(ctx, ctx.eu);
      return trocarMembro({ title: titulo && titulo !== L.nome ? titulo : null, ...(borda && borda !== L.n ? { border: borda } : {}) });
    },
    [ctx, trocarMembro],
  );
  const usarBorda = useCallback((k: number) => trocarMembro({ border: k }), [trocarMembro]);

  /* pausar por uns dias (set_away): ate = o último dia, null encerra; a tela muda na hora e o Desfazer volta a lista de antes */
  const pausarDias = useCallback(
    (ate: string | null) => {
      const antes = dados.perfil.pausas ?? [];
      const por = (L: [string, string][], ate2: string | null) => {
        mudar(d => ({ ...d, perfil: { ...d.perfil, pausas: L } }));
        chamarFuncao('set_away', { p_until: ate2 }, casaId);
      };
      por(novaPausa(antes, hojeStr(), ate), ate);
      return () => por(antes, null);
    },
    [dados.perfil.pausas, casaId, mudar],
  );
  /* abrir a surpresa: o banco sorteia; a barra recomeça hoje com o que passou de 150 */
  const abrirSurpresa = useCallback(async (): Promise<{ k: number; rar: string } | { erro: string }> => {
    if (!ctx) return { erro: 'Entre na sua conta para abrir.' };
    const r = await supabase.rpc('open_gift').then(
      x => x,
      () => ({ data: null, error: { message: 'sem internet' } }),
    );
    const k = (r.data as { border?: number; rarity?: string } | null)?.border;
    if (r.error || !k) {
      const m = String((r.error as { message?: string } | null)?.message || '');
      return { erro: /internet|fetch|network/i.test(m) || !m ? 'Precisa de internet para abrir a surpresa.' : m };
    }
    const p = barraDaSurpresa(ctx);
    mudar(d => ({
      ...d,
      perfil: {
        ...d.perfil,
        presente: d.perfil.presente
          ? { ...d.perfil.presente, owned: [...d.perfil.presente.owned, k], today: true, day: hoje, from: hoje, carry: p.pts - GIFT_GOAL - p.hoje }
          : d.perfil.presente,
      },
    }));
    return { k, rar: String((r.data as { rarity?: string }).rarity || '') };
  }, [ctx, hoje, mudar]);

  /* Ajustes › O que você usa: a parte some do app (por pessoa, em todos os aparelhos) */
  const ocultar = useCallback(
    (k: string, on: boolean) => {
      if (!casaId) return;
      const atual = dados.perfil.ocultos || [];
      const novo = on ? atual.filter(x => x !== k) : [...new Set([...atual, k])];
      mudar(d => ({ ...d, perfil: { ...d.perfil, ocultos: novo } }));
      chamarFuncao('set_hide', { p_hide: novo }, casaId);
    },
    [casaId, dados.perfil.ocultos, mudar],
  );

  return { ctx, plano, ligados, cheio, jogo, ocultos: dados.perfil.ocultos || [], pausas: dados.perfil.pausas ?? [], pausarDias, salvarTituloBorda, usarBorda, abrirSurpresa, ocultar, trocarMembro };
}
