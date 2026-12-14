/* As gravações do cardápio da semana (v228): a receita (recipes) e o prato de cada dia (meals), pela fila, com Desfazer.
   Funciona sem internet. As regras estão em src/dados/regras/cardapio.ts. "Comi isto" anota as kcal no registro de hoje da dieta da
   pessoa (o mesmo "fora do plano" da dieta, info.x de goal_entries), sem tabela nova. */
import { useCallback, useMemo } from 'react';

import { hojeStr, somarDias } from '@/lib/datas';
import { useCompras } from './compras';
import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import { useHabitos } from './habitos';
import { chaveProduto } from './regras/anotar';
import { emCasa } from './regras/compras';
import { comFavorita, ehFavorita, infoCasada, type InfoReceita } from './regras/receitaCompleta';
import { sabeDaCasa, trocaRecusada, type Prato, type Receita, type TipoRefeicao } from './regras/cardapio';
import { EXTRAS_MAX, extras, feitas, infoDoDia, type Extra } from './regras/habitos/dieta';
import type { Ctx } from './regras/habitos/base';

export type ReceitaNova = Pick<Receita, 'title' | 'items' | 'servings' | 'minutes' | 'kcal' | 'steps' | 'private'> & { info?: InfoReceita };

/* o que a casa sabe de cada produto (na lista, em casa, comprado nos últimos 10 dias) */
export function useSabeDaCasa() {
  const { dados } = useDados();
  return useMemo(() => {
    const desde = somarDias(hojeStr(), -10),
      recentes = new Set(dados.idas.filter(c => c.purchased_on >= desde).map(c => c.id));
    return sabeDaCasa(
      dados.compras,
      emCasa(dados.frequentes, dados.compras, dados.itensIdas, dados.idas).map(x => ({ chave: chaveProduto(x.f.title), nivel: x.nivel })),
      dados.itensIdas.filter(i => recentes.has(i.purchase_id)).map(i => i.title),
    );
  }, [dados.compras, dados.frequentes, dados.itensIdas, dados.idas]);
}

export function useCardapio() {
  const { dados, eu, casaId, mudar } = useDados();
  const { anotarItem } = useCompras();
  const { definirDia } = useHabitos();

  const salvarReceita = useCallback(
    (nova: ReceitaNova, antiga?: Receita | null): { r?: Receita; desfazer?: () => void } => {
      if (!eu || !casaId) return {};
      /* o detalhe de cada ingrediente e passo segue a linha pelo texto (a linha mudada ganha id novo) */
      if (nova.info) nova = { ...nova, info: infoCasada({ items: nova.items, steps: nova.steps, info: nova.info }, novoId) };
      if (antiga) {
        const patch = { ...nova };
        const antes: ReceitaNova = { title: antiga.title, items: antiga.items, servings: antiga.servings, minutes: antiga.minutes, kcal: antiga.kcal, steps: antiga.steps, private: antiga.private, ...(nova.info ? { info: antiga.info ?? {} } : {}) };
        mudar(d => ({ ...d, receitas: d.receitas.map(x => (x.id === antiga.id ? { ...x, ...patch } : x)) }));
        gravarLinha('recipes', { id: antiga.id }, { patch, visto: antiga.updated_at ?? null }, casaId);
        return {
          r: { ...antiga, ...patch },
          desfazer: () => {
            mudar(d => ({ ...d, receitas: d.receitas.map(x => (x.id === antiga.id ? { ...x, ...antes } : x)) }));
            gravarLinha('recipes', { id: antiga.id }, { patch: antes }, casaId);
          },
        };
      }
      const r: Receita = { id: novoId(), ...nova, created_by: eu, created_at: new Date().toISOString(), updated_at: null };
      mudar(d => ({ ...d, receitas: [...d.receitas, r] }));
      const { updated_at: _, ...linha } = r;
      gravarLinha('recipes', { id: r.id }, { ins: { ...linha, household_id: casaId } }, casaId);
      return {
        r,
        desfazer: () => {
          mudar(d => ({ ...d, receitas: d.receitas.filter(x => x.id !== r.id) }));
          gravarLinha('recipes', { id: r.id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, mudar],
  );

  /* favorita é de cada um (info.fav guarda quem marcou): tocar na estrela marca ou tira só a da pessoa */
  const favoritar = useCallback(
    (r: Receita): { sim: boolean; desfazer: () => void } | null => {
      if (!eu || !casaId) return null;
      const antes = r.info ?? {},
        sim = !ehFavorita(antes, eu),
        info = comFavorita(infoCasada(r, novoId), eu, sim);
      mudar(d => ({ ...d, receitas: d.receitas.map(x => (x.id === r.id ? { ...x, info } : x)) }));
      gravarLinha('recipes', { id: r.id }, { patch: { info }, visto: r.updated_at ?? null }, casaId);
      return {
        sim,
        desfazer: () => {
          mudar(d => ({ ...d, receitas: d.receitas.map(x => (x.id === r.id ? { ...x, info: antes } : x)) }));
          gravarLinha('recipes', { id: r.id }, { patch: { info: antes } }, casaId);
        },
      };
    },
    [eu, casaId, mudar],
  );

  /* apagar a receita: os pratos dela ficam com o nome (o banco solta a ligação) */
  const excluirReceita = useCallback(
    (r: Receita) => {
      if (!casaId) return () => {};
      const pratos = dados.pratos.filter(p => p.recipe_id === r.id);
      mudar(d => ({ ...d, receitas: d.receitas.filter(x => x.id !== r.id), pratos: d.pratos.map(p => (p.recipe_id === r.id ? { ...p, recipe_id: null } : p)) }));
      gravarLinha('recipes', { id: r.id }, { del: true }, casaId);
      return () => {
        const { updated_at: _, ...linha } = r;
        mudar(d => ({ ...d, receitas: [...d.receitas, r], pratos: d.pratos.map(p => (pratos.some(x => x.id === p.id) ? { ...p, recipe_id: r.id } : p)) }));
        gravarLinha('recipes', { id: r.id }, { ins: { ...linha, household_id: casaId } }, casaId);
        pratos.forEach(p => gravarLinha('meals', { id: p.id }, { patch: { recipe_id: r.id } }, casaId));
      };
    },
    [casaId, dados.pratos, mudar],
  );

  /* escolher o prato de um dia: troca o que já estava naquela refeição (ou cria) */
  const escolherPrato = useCallback(
    (dia: string, meal: TipoRefeicao, o: { receita?: Receita; titulo?: string; cook?: string | null; ja?: Prato | null }): (() => void) | null => {
      if (!eu || !casaId) return () => {};
      if (trocaRecusada(o.ja, o.receita, eu)) return null;
      const title = (o.receita?.title ?? o.titulo ?? '').trim().slice(0, 80);
      if (!title) return () => {};
      const recipe_id = o.receita?.id ?? null,
        priv = !!o.receita?.private;
      if (o.ja) {
        const ja = o.ja,
          patch = { title, recipe_id, private: priv, eaten: false, ...(o.cook !== undefined ? { cook: o.cook } : {}) },
          antes = { title: ja.title, recipe_id: ja.recipe_id, private: ja.private, eaten: ja.eaten, cook: ja.cook };
        mudar(d => ({ ...d, pratos: d.pratos.map(p => (p.id === ja.id ? { ...p, ...patch } : p)) }));
        gravarLinha('meals', { id: ja.id }, { patch }, casaId);
        return () => {
          mudar(d => ({ ...d, pratos: d.pratos.map(p => (p.id === ja.id ? { ...p, ...antes } : p)) }));
          gravarLinha('meals', { id: ja.id }, { patch: antes }, casaId);
        };
      }
      const p: Prato = { id: novoId(), day: dia, meal, recipe_id, title, cook: o.cook ?? eu, eaten: false, private: priv, created_by: eu, created_at: new Date().toISOString(), updated_at: null };
      mudar(d => ({ ...d, pratos: [...d.pratos, p] }));
      const { updated_at: _, ...linha } = p;
      gravarLinha('meals', { id: p.id }, { ins: { ...linha, household_id: casaId } }, casaId);
      return () => {
        mudar(d => ({ ...d, pratos: d.pratos.filter(x => x.id !== p.id) }));
        gravarLinha('meals', { id: p.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  const mudarPrato = useCallback(
    (p: Prato, patch: Partial<Pick<Prato, 'eaten' | 'cook'>>) => {
      if (!casaId) return () => {};
      const antes = Object.fromEntries(Object.keys(patch).map(k => [k, (p as Record<string, unknown>)[k] ?? null])) as Partial<Prato>;
      mudar(d => ({ ...d, pratos: d.pratos.map(x => (x.id === p.id ? { ...x, ...patch } : x)) }));
      gravarLinha('meals', { id: p.id }, { patch }, casaId);
      return () => {
        mudar(d => ({ ...d, pratos: d.pratos.map(x => (x.id === p.id ? { ...x, ...antes } : x)) }));
        gravarLinha('meals', { id: p.id }, { patch: antes }, casaId);
      };
    },
    [casaId, mudar],
  );

  const tirarPrato = useCallback(
    (p: Prato) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, pratos: d.pratos.filter(x => x.id !== p.id) }));
      gravarLinha('meals', { id: p.id }, { del: true }, casaId);
      return () => {
        const { updated_at: _, ...linha } = p;
        mudar(d => ({ ...d, pratos: [...d.pratos, p] }));
        gravarLinha('meals', { id: p.id }, { ins: { ...linha, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* pôr na lista do mercado (o que já está não entra de novo); devolve quantos entraram e o Desfazer */
  const porNaLista = useCallback(
    (itens: { titulo: string; qtd: string | null }[]) => {
      const feitos = itens.map(i => anotarItem(i.titulo, i.qtd)).filter(x => x.titulo);
      return { n: feitos.length, desfazer: () => feitos.forEach(f => f.desfazer?.()) };
    },
    [anotarItem],
  );

  /* a dieta ativa da pessoa (a dela, não a de outra pessoa da casa) */
  const dieta = useMemo(() => dados.habitos.find(h => h.kind === 'diet' && h.status === 'active' && h.created_by === eu) ?? null, [dados.habitos, eu]);

  /* "Comi isto": as kcal da porção vezes quantas porções, no "fora do plano" de hoje da dieta. null: sem dieta ou dia cheio */
  const comiIsto = useCallback(
    (nome: string, m: { k: number; p: number; c: number; g: number }, q: number, u: 'un' | 'g'): { desfazer: () => void } | { erro: 'sem-dieta' | 'cheio' } => {
      if (!dieta || !eu) return { erro: 'sem-dieta' };
      const c = { eu, hoje: hojeStr(), entradas: dados.entradas } as unknown as Ctx;
      const L = extras(dieta, c),
        d = feitas(dieta, c);
      if (L.length >= EXTRAS_MAX) return { erro: 'cheio' };
      const x: Extra = { id: Math.random().toString(36).slice(2, 7), n: nome.slice(0, 30), q, u, k: m.k, p: m.p, c: m.c, g: m.g };
      return { desfazer: definirDia(dieta, d.length, c.hoje, null, infoDoDia(d, [...L, x])) };
    },
    [dieta, eu, dados.entradas, definirDia],
  );

  return { salvarReceita, favoritar, excluirReceita, escolherPrato, mudarPrato, tirarPrato, porNaLista, comiIsto, dieta };
}
