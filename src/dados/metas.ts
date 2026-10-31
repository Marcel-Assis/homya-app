/* Metas: as fontes que cada parte lê (hábitos, projetos, tarefas e os objetivos de Dinheiro), as metas que esta pessoa vê e as
   gravações. Criar pelo modelo grava a meta e cria cada parte nova na aba dela (o objetivo em Dinheiro, o projeto em Tarefas,
   o hábito em Eu), tudo pela fila e com um Desfazer só; o que já existe só fica ligado. */
import { useCallback, useMemo } from 'react';

import { diasEntre, hojeStr, somarDias } from '@/lib/datas';
import { useDados } from './dados';
import { useDadosDinheiro, useDinheiro } from './dinheiro';
import { novoId } from './fila';
import { useHabitos } from './habitos';
import type { Habito } from './regras/habitos/base';
import { dietaDaMeta } from './regras/habitos/dieta';
import { montarHabito, PADRAO_FORM } from './regras/habitos/form';
import { mesDinheiro } from './regras/dinheiro';
import { pagamentosQueContam } from './regras/guardar';
import { TIPOS } from './regras/habitos/tipos';
import { destinoDa, ehMeta, formDaParte, NIVEIS, partesDe, type CfgMeta, type Fontes, type Parte, type ParteNova } from './regras/metas';

/* a verba do mercado num mês, pelo período dela (por ida não vira mês) */
const VERBA_NO_MES: Record<string, number> = { month: 1, fortnight: 2, week: 52 / 12 };

export function useMetas() {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const fontes: Fontes = useMemo(() => {
    /* o que saiu (tudo o que você vê da casa, sem o Guardar) e o mercado de cada mês, calculados uma vez por mês pedido */
    const cache = new Map<string, { saiu: number; mercado: number }>(),
      hoje = hojeStr();
    const mes = (k: string) => {
      if (!cache.has(k)) {
        const M = mesDinheiro(d, k, eu ?? '', hoje, true, 'tudo');
        cache.set(k, { saiu: Math.round((M.saiu - M.guardado) * 100) / 100, mercado: M.mercado });
      }
      return cache.get(k)!;
    };
    const v = Number(dados.mercado.valor) || 0,
      x = VERBA_NO_MES[dados.mercado.periodo || ''];
    return {
      habitos: dados.habitos,
      entradas: dados.entradas,
      conclusoes: dados.conclusoes,
      tarefas: dados.tarefas,
      objetivos: dados.objetivos,
      lancamentos: dados.lancamentos,
      pagamentos: pagamentosQueContam(dados.pagamentos, dados.pagamentosGuardar),
      contas: dados.contas,
      dinheiro: { mes, verbaMes: v > 0 && x ? Math.round(v * x) : null },
    };
  }, [dados, d, eu]);
  const metas = useMemo(() => dados.habitos.filter(g => ehMeta(g) && g.status === 'active' && (!g.private || g.created_by === eu)), [dados.habitos, eu]);
  return { metas, fontes };
}

/* o que a pessoa já usa e uma parte pode ligar: os hábitos e projetos dela e os objetivos de Dinheiro que ela vê */
export function useMeus() {
  const { dados, eu } = useDados();
  return useMemo(
    () => [
      ...dados.habitos
        .filter(g => g.status === 'active' && g.created_by === eu && g.kind !== 'meta')
        .map(g =>
          g.kind === 'steps'
            ? { id: g.id, k: 'projeto' as const, kind: g.kind, titulo: g.title, onde: 'projeto' }
            : { id: g.id, k: 'habito' as const, kind: g.kind, titulo: g.title, onde: TIPOS[g.kind]?.l ?? 'hábito' },
        ),
      ...dados.objetivos
        .filter(o => o.status === 'active' && (!o.private || o.created_by === eu))
        .map(o => ({ id: o.id, k: 'objetivo' as const, kind: o.kind, titulo: o.title, onde: 'objetivo' })),
    ],
    [dados.habitos, dados.objetivos, eu],
  );
}

export type NovaMeta = { titulo: string; due: string | null; porque: string; priv: boolean; partes: ParteNova[] };

export function useGravarMeta() {
  const { dados } = useDados();
  const { criar, salvar, excluir } = useHabitos();
  const { salvarObjetivo } = useDinheiro();
  const sozinho = dados.membros.length < 2;

  /* a parte nova na aba dela; devolve a parte da meta e o Desfazer (null quando não deu para criar) */
  const criarParte = useCallback(
    (p: ParteNova, due: string | null): { parte: Parte; desfazer: () => void; onde: string | null } | null => {
      const t = p.t.trim().slice(0, 60);
      /* "vezes por semana" sem número: 3 por semana até a data (ou por um ano), para a parte já andar */
      const hoje = hojeStr();
      const alvo =
        p.alvo && p.alvo > 0 ? p.alvo : p.como === 'frequencia' ? 3 * Math.max(1, Math.round(diasEntre(hoje, due ?? somarDias(hoje, 364)) / 7)) : null;
      const base: Omit<Parte, 'k' | 'id'> = {
        t,
        como: p.como,
        ...(alvo ? { alvo } : {}),
        ...(p.un.trim() ? { un: p.un.trim().slice(0, 20) } : {}),
      };
      if (p.usa) return { parte: { k: p.usa.k, id: p.usa.id, ...base }, desfazer: () => {}, onde: null };
      const d = destinoDa(p.liga);
      if (d.k === 'dinheiro') return { parte: { k: 'dinheiro', id: p.liga, ...base }, desfazer: () => {}, onde: null };
      if (d.k === 'marco') return { parte: { k: 'marco', id: novoId(), feito: null, t }, desfazer: () => {}, onde: null };
      if (d.k === 'objetivo') {
        /* o alvo é o do objetivo, em Dinheiro: a parte não guarda outro */
        const o = salvarObjetivo({
          titulo: t,
          tipo: d.kind as 'save' | 'debt',
          alvo: p.alvo ?? 0,
          prazo: due,
          soEu: true,
          criarConta: false,
          porMes: null,
          conta: null,
        });
        return o.id ? { parte: { k: 'objetivo', id: o.id, t }, desfazer: o.desfazer, onde: 'Dinheiro' } : null;
      }
      if (d.k === 'projeto') {
        const steps = p.liga === 'niveis' ? NIVEIS.map(n => ({ id: novoId().slice(0, 8), t: n })) : [];
        const { g, desfazer } = criar({ kind: 'steps', title: t, emoji: '📋', steps, private: true, contrib: 'me' });
        return g ? { parte: { k: 'projeto', id: g.id, t }, desfazer, onde: 'Tarefas' } : null;
      }
      /* o hábito nasce com os valores mais comuns do pronto (os mesmos do formulário) e os da parte (formDaParte), só seu; se
         ainda assim o pronto pedir algo que a meta não sabe, vira um hábito de marcar o dia com o mesmo nome */
      const kind = d.kind!;
      if (kind === 'diet') {
        const { g, desfazer } = criar(dietaDaMeta(t), null);
        return g ? { parte: { k: 'habito', id: g.id, ...base }, desfazer, onde: 'Eu' } : null;
      }
      let r = montarHabito({ kind, title: t, priv: true, why: '', ...PADRAO_FORM[kind], ...formDaParte(kind, p), ...(kind === 'quit' ? { title: t } : {}) }, null, sozinho);
      if ('erro' in r) r = montarHabito({ kind: 'habit', title: t, priv: true, why: '', ...PADRAO_FORM.habit }, null, sozinho);
      if ('erro' in r) return null;
      const { g, desfazer } = criar(r.row, null);
      return g ? { parte: { k: 'habito', id: g.id, ...base }, desfazer, onde: 'Eu' } : null;
    },
    [criar, salvarObjetivo, sozinho],
  );

  /* criar: as partes primeiro (para a meta já nascer ligada a elas) e a meta; onde: as abas em que algo novo apareceu */
  const criarMeta = useCallback(
    (n: NovaMeta) => {
      const voltas: (() => void)[] = [];
      const partes: Parte[] = [];
      const onde = new Set<string>();
      for (const p of n.partes) {
        const x = criarParte(p, n.due);
        if (!x) continue;
        partes.push(x.parte);
        voltas.push(x.desfazer);
        if (x.onde) onde.add(x.onde);
      }
      const cfg: CfgMeta = { partes, ...(n.porque.trim() ? { porque: n.porque.trim().slice(0, 140) } : {}) };
      const { g, desfazer } = criar({ kind: 'meta', title: n.titulo.trim().slice(0, 60), due: n.due, private: n.priv || sozinho, contrib: 'me', cfg });
      voltas.push(desfazer);
      return { g, onde: [...onde], desfazer: () => [...voltas].reverse().forEach(f => f()) };
    },
    [criar, criarParte, sozinho],
  );

  /* mudar o nome, a data, o porquê ou quem vê */
  const mudarMeta = useCallback(
    (m: Habito, x: { titulo: string; due: string | null; porque: string; priv: boolean }) =>
      salvar(m, {
        title: x.titulo.trim().slice(0, 60),
        due: x.due,
        private: x.priv || sozinho,
        cfg: { ...(m.cfg || {}), porque: x.porque.trim().slice(0, 140) || undefined },
      }),
    [salvar, sozinho],
  );

  /* as partes: trocar a lista toda (tirar, mudar, marcar o marco); o item ligado continua na aba dele */
  const trocarPartes = useCallback((m: Habito, partes: Parte[]) => salvar(m, { cfg: { ...(m.cfg || {}), partes } }), [salvar]);

  /* uma parte nova numa meta que já existe */
  const adicionarParte = useCallback(
    (m: Habito, p: ParteNova) => {
      const x = criarParte(p, m.due);
      if (!x) return null;
      const volta = trocarPartes(m, [...partesDe(m), x.parte]);
      return { onde: x.onde, desfazer: () => (volta(), x.desfazer()) };
    },
    [criarParte, trocarPartes],
  );

  /* marcar o marco (ou desmarcar): o dia em que foi feito entra no ritmo */
  const marcarMarco = useCallback(
    (m: Habito, id: string) =>
      trocarPartes(
        m,
        partesDe(m).map(p => (p.k === 'marco' && p.id === id ? { ...p, feito: p.feito ? null : hojeStr() } : p)),
      ),
    [trocarPartes],
  );

  /* excluir a meta: as partes continuam nas abas delas */
  const excluirMeta = useCallback((m: Habito) => excluir(m).desfazer, [excluir]);

  return { criarMeta, mudarMeta, trocarPartes, adicionarParte, marcarMarco, excluirMeta };
}
