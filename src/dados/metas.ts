/* Metas: as fontes que cada parte lê (hábitos, projetos, tarefas e os objetivos de Dinheiro), as metas que esta pessoa vê e as
   gravações. Criar pelo modelo grava a meta e cria cada parte nova na aba dela (o objetivo em Dinheiro, o projeto em Tarefas,
   o hábito em Pessoal), tudo pela fila e com um Desfazer só; o que já existe só fica ligado. */
import { useCallback, useMemo } from 'react';

import { diasEntre, hojeStr, somarDias } from '@/lib/datas';
import { useDados } from './dados';
import { useDadosDinheiro, useDinheiro } from './dinheiro';
import { novoId } from './fila';
import { useHabitos } from './habitos';
import { useTarefas } from './tarefas';
import { useAgendaDoHabito } from './agendaHabito';
import { itensDaAgenda } from './regras/habitos/agenda';
import { formDe as formTarefaDe } from './regras/tarefas';
import type { Habito } from './regras/habitos/base';
import { dietaDaMeta } from './regras/habitos/dieta';
import { montarHabito, PADRAO_FORM } from './regras/habitos/form';
import { mesDinheiro } from './regras/dinheiro';
import { pagamentosQueContam } from './regras/guardar';
import { TIPOS } from './regras/habitos/tipos';
import { destinoDa, DIVIDE, ehMeta, formDaParte, NIVEIS, partesDe, passosDe, notasLigadas, type CfgMeta, type Fontes, type Parte, type ParteNova, type Passo } from './regras/metas';

/* a verba do mercado num mês, pelo período dela (por ida não vira mês) */
const VERBA_NO_MES: Record<string, number> = { month: 1, fortnight: 2, week: 52 / 12 };

/* o peso da parte só se grava quando não é o normal (1) */
const comPeso = (x: Parte, peso?: number): Parte => (peso && peso !== 1 ? { ...x, peso } : x);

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
        .filter(g => g.status === 'active' && g.created_by === eu && g.kind !== 'meta' && g.kind !== 'rotina')
        .map(g =>
          g.kind === 'steps'
            ? { id: g.id, k: 'projeto' as const, kind: g.kind, titulo: g.title, onde: 'projeto' }
            : { id: g.id, k: 'habito' as const, kind: g.kind, titulo: g.title, onde: TIPOS[g.kind]?.l ?? 'hábito' },
        ),
      ...dados.objetivos
        .filter(o => o.status === 'active' && (!o.private || o.created_by === eu))
        .map(o => ({ id: o.id, k: 'objetivo' as const, kind: o.kind, titulo: o.title, onde: 'objetivo' })),
      /* as contas a pagar (para a parte "Pagar uma conta") */
      ...dados.contas.filter(c => c.active && (!c.private || c.created_by === eu)).map(c => ({ id: c.id, k: 'conta' as const, kind: 'conta', titulo: c.title, onde: 'conta' })),
    ],
    [dados.habitos, dados.objetivos, dados.contas, eu],
  );
}

/* passos: a trilha, em ordem; cada parte nova diz o passo dela (ParteNova.passo) */
export type NovaMeta = { titulo: string; due: string | null; porque: string; priv: boolean; partes: ParteNova[]; passos?: Passo[] };

export function useGravarMeta() {
  const { dados } = useDados();
  const { criar, salvar, excluir } = useHabitos();
  const { salvarObjetivo, salvarConta, excluirObjetivo, tirarConta } = useDinheiro();
  const { criar: criarTarefa, excluir: excluirTarefa } = useTarefas();
  const porNaAgenda = useAgendaDoHabito();
  const sozinho = dados.membros.length < 2;

  /* a parte nova na aba dela; devolve a parte da meta e o Desfazer (null quando não deu para criar). Com o rascunho (o formulário
     completo que a pessoa montou), cria com ele; sem, com os valores mais comuns do pronto */
  const criarParte = useCallback(
    (p: ParteNova, due: string | null, quem?: string | null): { parte: Parte; desfazer: () => void; onde: string | null } | null => {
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
      const r = p.rascunho;
      if (d.k === 'dinheiro') return { parte: { k: 'dinheiro', id: p.liga, ...base }, desfazer: () => {}, onde: null };
      if (d.k === 'marco') return { parte: { k: 'marco', id: novoId(), feito: null, t }, desfazer: () => {}, onde: null };
      if (d.k === 'tarefa') {
        /* a tarefa: a do formulário de Tarefas, ou uma só sua para hoje (o primeiro passo, como marcar o check-up) */
        /* no passo com quem faz (meta da casa), a tarefa vai para essa pessoa */
        const x = criarTarefa(r?.tarefa ?? { ...formTarefaDe(null, hoje), titulo: t, ...(quem && !sozinho ? { soEu: false, quem } : { soEu: true }) });
        return x ? { parte: { k: 'tarefa', id: x.tarefa.id, t: r?.tarefa?.titulo.trim().slice(0, 60) || t }, desfazer: x.desfazer, onde: 'Tarefas' } : null;
      }
      if (d.k === 'conta') {
        /* a conta nova da meta (a taxa do visto, a inscrição): uma vez, neste mês, só sua; o alvo da parte é o valor */
        const c = salvarConta({
          titulo: t,
          valor: p.alvo ?? null,
          varia: p.alvo == null,
          dia: Number(hoje.slice(8, 10)),
          repete: '0',
          parcelas: null,
          mes: hoje.slice(0, 8) + '01',
          soEu: true,
          quemPaga: null,
        });
        return 'id' in c && c.id ? { parte: { k: 'conta', id: c.id, t }, desfazer: c.desfazer, onde: 'Dinheiro' } : null;
      }
      if (d.k === 'objetivo') {
        /* o alvo é o do objetivo, em Dinheiro: a parte não guarda outro */
        const o = salvarObjetivo(
          r?.objetivo ?? { titulo: t, tipo: d.kind as 'save' | 'debt', alvo: p.alvo ?? 0, prazo: due, soEu: true, criarConta: false, porMes: null, conta: null },
        );
        return o.id ? { parte: { k: 'objetivo', id: o.id, t: r?.objetivo?.titulo || t }, desfazer: o.desfazer, onde: 'Dinheiro' } : null;
      }
      if (d.k === 'projeto') {
        const nomes = r?.etapas ?? (p.liga === 'niveis' ? NIVEIS : []);
        const steps = nomes.filter(n => n.trim()).map(n => ({ id: novoId().slice(0, 8), t: n.trim().slice(0, 80) }));
        const { g, desfazer } = criar({ kind: 'steps', title: t, emoji: '📋', steps, private: true, contrib: 'me' });
        return g ? { parte: { k: 'projeto', id: g.id, t }, desfazer, onde: 'Tarefas' } : null;
      }
      /* o hábito nasce do formulário que a pessoa montou, ou com os valores mais comuns do pronto (os mesmos do formulário) e os
         da parte (formDaParte), só seu; se ainda assim o pronto pedir algo que a meta não sabe, vira um hábito de marcar o dia */
      const kind = d.kind!;
      if (kind === 'diet' && !r?.habito) {
        const { g, desfazer } = criar(r?.dieta ? ({ ...r.dieta, title: t } as Parameters<typeof criar>[0]) : dietaDaMeta(t), null);
        return g ? { parte: { k: 'habito', id: g.id, ...base }, desfazer, onde: 'Pessoal' } : null;
      }
      const titulo = r?.habito?.title?.trim() || t;
      let m = r?.habito
        ? montarHabito({ ...r.habito, kind }, null, sozinho)
        : montarHabito(
            { kind, title: t, priv: true, why: '', ...PADRAO_FORM[kind], ...p.form, ...formDaParte(kind, p), ...(kind === 'quit' ? { title: t } : {}) },
            null,
            sozinho,
          );
      if ('erro' in m) m = montarHabito({ kind: 'habit', title: titulo, priv: true, why: '', ...PADRAO_FORM.habit }, null, sozinho);
      if ('erro' in m) return null;
      const { g, desfazer } = criar(m.row, m.tarefa);
      if (!g) return null;
      /* o "Pôr em Tarefas" do formulário: a agenda do treino, da corrida e do estudo */
      const A =
        r?.agenda && ['gym', 'run', 'fight', 'study'].includes(kind)
          ? porNaAgenda(itensDaAgenda({ kind, title: String(m.row.title ?? titulo), cfg: (m.row.cfg as Habito['cfg']) ?? null }), [])
          : null;
      /* o nome da parte acompanha o do hábito que a pessoa escreveu ("Parar de fumar"); a parte que lê outra medida fica com o dela */
      const nomeParte = r?.habito && !p.junto ? titulo.slice(0, 60) : t;
      return { parte: { k: 'habito', id: g.id, ...base, t: nomeParte }, desfazer: () => (A?.desfazer(), desfazer()), onde: 'Pessoal' };
    },
    [criar, salvarObjetivo, salvarConta, sozinho, criarTarefa, porNaAgenda],
  );

  /* criar: as partes primeiro (para a meta já nascer ligada a elas) e a meta; onde: as abas em que algo novo apareceu */
  const criarMeta = useCallback(
    (n: NovaMeta) => {
      const voltas: (() => void)[] = [];
      const partes: Parte[] = [];
      const onde = new Set<string>();
      /* o hábito novo que duas partes dividem (Treino e Carga máxima): a primeira cria, a outra só liga */
      const feitos = new Map<string, { k: Parte['k']; id: string }>();
      for (const p0 of n.partes) {
        const ja = !p0.usa && DIVIDE(p0.liga) ? feitos.get(p0.liga) : undefined;
        const p = ja ? { ...p0, usa: ja } : p0;
        const x = criarParte(p, n.due, n.passos?.find(y => y.id === p.passo)?.quem);
        if (x && !p.usa && DIVIDE(p.liga)) feitos.set(p.liga, { k: x.parte.k, id: x.parte.id });
        if (!x) continue;
        partes.push({ ...comPeso(x.parte, p.peso), ...(p.passo ? { passo: p.passo } : {}) });
        voltas.push(x.desfazer);
        if (x.onde) onde.add(x.onde);
      }
      /* só os passos que têm nome; a parte de um passo que não ficou vira um passo sozinha */
      const passos = (n.passos ?? [])
        .filter(x => x.t.trim())
        .map(x => ({ id: x.id, t: x.t.trim().slice(0, 60), feito: null, ...(x.quem && !n.priv ? { quem: x.quem } : {}) }));
      const cfg: CfgMeta = { partes, ...(passos.length ? { passos } : {}), ...(n.porque.trim() ? { porque: n.porque.trim().slice(0, 140) } : {}) };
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
    (m: Habito, p: ParteNova, passo?: string) => {
      const x = criarParte(p, m.due, passo ? passosDe(m).find(y => y.id === passo)?.quem : null);
      if (!x) return null;
      const volta = trocarPartes(m, [...partesDe(m), { ...comPeso(x.parte, p.peso), ...(passo ? { passo } : {}) }]);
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

  /* a trilha: trocar os passos (criar, renomear, mudar a ordem, tirar) e, junto, as partes (mudar de passo) */
  const mudarTrilha = useCallback(
    (m: Habito, passos: Passo[], partes?: Parte[]) => salvar(m, { cfg: { ...(m.cfg || {}), passos, ...(partes ? { partes } : {}) } }),
    [salvar],
  );
  /* o passo sem itens se marca como feito na própria trilha */
  const marcarPasso = useCallback(
    (m: Habito, id: string) => mudarTrilha(m, passosDe(m).map(p => (p.id === id ? { ...p, feito: p.feito ? null : hojeStr() } : p))),
    [mudarTrilha],
  );

  /* quem faz o passo (meta da casa); null = qualquer pessoa */
  const quemDoPasso = useCallback(
    (m: Habito, id: string, quem: string | null) => mudarTrilha(m, passosDe(m).map(p => (p.id === id ? { ...p, quem } : p))),
    [mudarTrilha],
  );
  /* ligar a anotação à meta (passo '' = a meta toda) ou soltar (a anotação continua em Anotações) */
  const ligarNota = useCallback(
    (m: Habito, nota: string, passo: string) => salvar(m, { cfg: { ...(m.cfg || {}), notas: { ...notasLigadas(m), [nota]: passo } } }),
    [salvar],
  );
  const soltarNota = useCallback(
    (m: Habito, nota: string) => {
      const { [nota]: _, ...resto } = notasLigadas(m);
      return salvar(m, { cfg: { ...(m.cfg || {}), notas: resto } });
    },
    [salvar],
  );

  /* excluir a meta; com `junto`, os itens escolhidos (itensDaMeta: os seus que nenhuma outra meta usa) saem também, cada um como
     sairia na aba dele (o objetivo leva os lançamentos, a conta com pagamento é encerrada). Um Desfazer traz tudo de volta */
  const excluirMeta = useCallback(
    (m: Habito, junto: string[] = []) => {
      const voltas = [excluir(m).desfazer];
      let tarefas = 0; // as tarefas que os hábitos da meta tinham posto em Tarefas, que saem junto (o aviso diz quantas)
      for (const p of partesDe(m)) {
        if (!junto.includes(p.id)) continue;
        if (p.k === 'habito' || p.k === 'projeto') {
          const g = dados.habitos.find(x => x.id === p.id);
          if (g) {
            const r = excluir(g);
            tarefas += r.n;
            voltas.push(r.desfazer);
          }
        } else if (p.k === 'objetivo') {
          const o = dados.objetivos.find(x => x.id === p.id);
          if (o) voltas.push(excluirObjetivo(o).desfazer);
        } else if (p.k === 'tarefa') {
          const t = dados.tarefas.find(x => x.id === p.id);
          if (t) voltas.push(excluirTarefa(t));
        } else if (p.k === 'conta') {
          const c = dados.contas.find(x => x.id === p.id);
          if (c) voltas.push(tirarConta(c).desfazer);
        }
      }
      return Object.assign(() => [...voltas].reverse().forEach(v => v()), { tarefas });
    },
    [excluir, excluirObjetivo, excluirTarefa, tirarConta, dados.habitos, dados.objetivos, dados.tarefas, dados.contas],
  );

  return { criarMeta, mudarMeta, trocarPartes, adicionarParte, marcarMarco, mudarTrilha, marcarPasso, quemDoPasso, ligarNota, soltarNota, excluirMeta };
}
