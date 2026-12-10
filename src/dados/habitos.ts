/* As gravações dos Hábitos, como no PWA (addGoalEntry, kitSetDay, saveGoal_, goalPauseSet e objAct em js/goals.js e js/goals-kits.js):
   a tela muda na hora e a gravação vai pela fila. Cada uma devolve o Desfazer. Água e luta somam no banco (goal_day_add), para dois
   aparelhos não se sobrescreverem. */
import { useCallback, useMemo } from 'react';

import { curto, hojeStr, somarDias } from '@/lib/datas';
import { useDados, type TudoDaCasa } from './dados';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { cadaQuantosDias, ehHabito, mesmaTarefa, pausar as pausaDe, tarefasDoHabito, type Ctx, type Entrada, type Habito } from './regras/habitos';
import { comEtiqueta, comNota, notaDa, type NotaSemana } from './regras/habitos/mes';
import { tarefasDoRegistro, tarefasParaConcluir } from './regras/habitos/tarefas';
import { paraComparar } from './regras/medidas';
import { comHora } from './regras/habitos/agua';
import type { Tarefa } from './regras/hoje';

const SOMAM = new Set(['water', 'fight']);

/* o que os cálculos dos hábitos leem, a partir do que a casa já carregou */
export function ctxDe(d: TudoDaCasa, eu: string, hoje = hojeStr(), agora = new Date()): Ctx {
  const dias = new Map(d.idas.map(i => [i.id, i.purchased_on]));
  return {
    eu,
    hoje,
    agora,
    entradas: d.entradas,
    conclusoes: d.conclusoes,
    idas: d.idas,
    membros: d.membros,
    tarefas: d.tarefas,
    habitos: d.habitos.filter(ehHabito), // sem os projetos (Tarefas › Projetos)
    precos: d.itensIdas
      .filter(i => dias.has(i.purchase_id))
      .map(i => paraComparar(i, dias.get(i.purchase_id)!))
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}
export function useCtxHabitos() {
  const { dados, eu } = useDados();
  return useMemo(() => (eu ? ctxDe(dados, eu) : null), [dados, eu]);
}

export type NovoHabito = Partial<Habito> & { kind: string; title: string };

export function useHabitos() {
  const { dados, eu, casaId, mudar, concluir } = useDados();
  const ctx = useCtxHabitos();

  const trocarHabito = useCallback((id: string, patch: Partial<Habito>) => mudar(d => ({ ...d, habitos: d.habitos.map(x => (x.id === id ? { ...x, ...patch } : x)) })), [mudar]);
  const tirarEntrada = useCallback(
    (id: string) => {
      mudar(d => ({ ...d, entradas: d.entradas.filter(x => x.id !== id) }));
      gravarLinha('goal_entries', { id }, { del: true }, casaId);
    },
    [mudar, casaId],
  );
  const porEntrada = useCallback(
    (e: Entrada) => {
      mudar(d => ({ ...d, entradas: [...d.entradas.filter(x => x.id !== e.id), e] }));
      const { id, ...row } = e;
      gravarLinha('goal_entries', { id }, { ins: { ...row, household_id: casaId } }, casaId);
    },
    [mudar, casaId],
  );

  /* anotou hoje no hábito: a tarefa dele que vence hoje ou já passou ("Treino de pernas", "Correr", "Estudar Inglês") sai do Hoje,
     concluída sem tempo, para nada somar de novo no hábito (goalTasksDone do PWA). n: quantas, para o aviso (textoDasTarefas) */
  const concluirDoRegistro = useCallback(
    (g: Habito, note: string | null | undefined, dia: string) => {
      if (!eu || dia !== hojeStr()) return { n: 0, desfazer: () => {} };
      const ts = tarefasParaConcluir(tarefasDoRegistro(g, { note }, dia), dados.tarefas, eu, dia);
      const voltas = ts.map(t => concluir(t));
      return { n: ts.length, desfazer: () => [...voltas].reverse().forEach(f => f()) };
    },
    [eu, dados.tarefas, concluir],
  );

  /* um registro novo (o dia, a nota e o resto do registro em info: o dia do ciclo, as séries do treino) */
  const registrar = useCallback(
    (g: Habito, amount: number, o: { dia?: string; note?: string | null; info?: Record<string, unknown> | null } = {}) => {
      if (!eu || !casaId) return { e: null, n: 0, desfazer: () => {} };
      const e: Entrada = {
        id: novoId(),
        goal_id: g.id,
        user_id: eu,
        amount,
        note: o.note || null,
        on_day: o.dia && o.dia <= hojeStr() ? o.dia : hojeStr(),
        created_at: new Date().toISOString(),
        ...(o.info ? { info: o.info } : {}),
      };
      porEntrada(e);
      const t = amount > 0 || String(e.note || '').startsWith('@') ? concluirDoRegistro(g, e.note, e.on_day) : { n: 0, desfazer: () => {} };
      return { e, n: t.n, desfazer: () => (t.desfazer(), tirarEntrada(e.id)) };
    },
    [eu, casaId, porEntrada, tirarEntrada, concluirDoRegistro],
  );

  /* o total do dia (água, humor, luta, respirar): muda o registro do dia, apaga com zero; água e luta somam no banco */
  const definirDia = useCallback(
    (g: Habito, amount: number, dia = hojeStr(), note?: string | null, info?: Record<string, unknown> | null) => {
      if (!eu || !casaId) return () => {};
      const e = dados.entradas.find(x => x.goal_id === g.id && x.user_id === eu && x.on_day === dia) || null;
      const volta = () => {
        if (e) porEntrada(e);
        else mudar(d => ({ ...d, entradas: d.entradas.filter(x => !(x.goal_id === g.id && x.user_id === eu && x.on_day === dia)) }));
      };
      if (SOMAM.has(g.kind) && note === undefined && info === undefined) {
        const delta = amount - (e ? Number(e.amount) : 0);
        if (!delta) return () => {};
        const id = e?.id || novoId(),
          novo = Math.max(0, amount);
        /* a água guarda a hora de cada copo de hoje (v208, lote 2 das análises): o minuto do dia vai junto e entra em info.h */
        const agora = new Date(),
          min = g.kind === 'water' && dia === hojeStr() && delta > 0 ? agora.getHours() * 60 + agora.getMinutes() : undefined,
          horas = comHora(e?.info, delta, min);
        mudar(d => ({
          ...d,
          entradas: [
            ...d.entradas.filter(x => x.id !== id),
            { id, goal_id: g.id, user_id: eu, amount: novo, note: null, on_day: dia, created_at: e?.created_at || agora.toISOString(), info: horas },
          ],
        }));
        chamarFuncao('goal_day_add', { p_goal: g.id, p_day: dia, p_delta: delta, p_id: id, p_op: novoId(), ...(min !== undefined ? { p_min: min } : {}) }, casaId);
        /* o primeiro treino de luta do dia conclui a tarefa de luta de hoje */
        const t = g.kind === 'fight' && !(e && Number(e.amount) > 0) && novo > 0 ? concluirDoRegistro(g, null, dia) : null;
        return () => {
          t?.desfazer();
          mudar(d => ({ ...d, entradas: e ? d.entradas.map(x => (x.id === id ? e : x)) : d.entradas.filter(x => x.id !== id) }));
          /* desfazer um "tirar um copo" devolve também a hora que saiu (a última de info.h), senão o banco a perde */
          const h = Array.isArray(e?.info?.h) ? (e!.info!.h as number[]) : [],
            volta = delta < 0 && h.length ? h[h.length - 1] : undefined;
          chamarFuncao('goal_day_add', { p_goal: g.id, p_day: dia, p_delta: -delta, p_id: id, p_op: novoId(), ...(volta !== undefined ? { p_min: volta } : {}) }, casaId);
        };
      }
      if (e && amount <= 0 && !info) {
        tirarEntrada(e.id);
        return volta;
      }
      if (e) {
        const patch = { amount, ...(note !== undefined ? { note } : {}), ...(info !== undefined ? { info } : {}) };
        mudar(d => ({ ...d, entradas: d.entradas.map(x => (x.id === e.id ? { ...x, ...patch } : x)) }));
        gravarLinha('goal_entries', { id: e.id }, { patch }, casaId);
        return () => {
          mudar(d => ({ ...d, entradas: d.entradas.map(x => (x.id === e.id ? e : x)) }));
          gravarLinha('goal_entries', { id: e.id }, { patch: { amount: e.amount, note: e.note, info: e.info ?? null } }, casaId);
        };
      }
      if (amount > 0 || info) return registrar(g, amount, { dia, note, info }).desfazer;
      return () => {};
    },
    [eu, casaId, dados.entradas, mudar, porEntrada, tirarEntrada, registrar, concluirDoRegistro],
  );

  const apagarRegistro = useCallback(
    (e: Entrada) => {
      tirarEntrada(e.id);
      return () => porEntrada(e);
    },
    [tirarEntrada, porEntrada],
  );

  /* o exercício do dia, série a série (gymPut do PWA): um registro por exercício por dia; sem séries, apaga o do dia */
  const anotarExercicio = useCallback(
    (g: Habito, ex: string, dia: string, s: [number, number][], p: number[], extra: { e?: number; i?: string } = {}) => {
      const e = dados.entradas.find(x => x.goal_id === g.id && x.user_id === eu && x.on_day === dia && String(x.note || '').startsWith(ex + '|')) || null;
      if (!s.length) return e ? apagarRegistro(e) : () => {};
      /* o esforço (1 leve a 4 no limite) e a hora da 1ª série (para o tempo do treino): os dois opcionais; editar mantém o que já tinha */
      const antes = (e?.info || {}) as { e?: number; i?: string },
        esf = extra.e ?? antes.e,
        ini = antes.i && extra.i ? (antes.i < extra.i ? antes.i : extra.i) : (antes.i ?? extra.i);
      const top = s.reduce((m, y) => (y[0] > m[0] || (y[0] === m[0] && y[1] > m[1]) ? y : m), s[0]),
        note = `${ex}|${s.length}|${top[1]}`,
        info = { s, p, ...(esf ? { e: esf } : {}), ...(ini ? { i: ini } : {}) };
      if (!e) return registrar(g, top[0], { dia, note, info }).desfazer;
      const patch = { amount: top[0], note, info };
      mudar(d => ({ ...d, entradas: d.entradas.map(x => (x.id === e.id ? { ...x, ...patch } : x)) }));
      gravarLinha('goal_entries', { id: e.id }, { patch }, casaId);
      return () => {
        mudar(d => ({ ...d, entradas: d.entradas.map(x => (x.id === e.id ? e : x)) }));
        gravarLinha('goal_entries', { id: e.id }, { patch: { amount: e.amount, note: e.note, info: e.info ?? null } }, casaId);
      };
    },
    [eu, casaId, dados.entradas, mudar, registrar, apagarRegistro],
  );

  /* muda um registro que já existe (o "Como foi" do pomodoro anota o assunto e as questões no registro do estudo) */
  const mudarRegistro = useCallback(
    (e: Entrada, patch: Partial<Pick<Entrada, 'amount' | 'note' | 'info'>>) => {
      mudar(d => ({ ...d, entradas: d.entradas.map(x => (x.id === e.id ? { ...x, ...patch } : x)) }));
      gravarLinha('goal_entries', { id: e.id }, { patch }, casaId);
    },
    [mudar, casaId],
  );

  /* o check do hábito: marca hoje; de novo, desfaz. Ligado a uma tarefa, conclui a de hoje (ela já conta no hábito) */
  const marcar = useCallback(
    (g: Habito, dia = hojeStr()): { texto: string; desfazer?: () => void } => {
      if (!eu || !ctx) return { texto: '' };
      const hoje = dia,
        outroDia = dia !== hojeStr(),
        quando = outroDia ? (dia === somarDias(hojeStr(), -1) ? 'ontem' : curto(dia)) : 'hoje';
      if (g.kind === 'habit') {
        const meu = dados.entradas.find(e => e.goal_id === g.id && e.user_id === eu && e.on_day === hoje);
        if (meu) return { texto: 'Desfeito', desfazer: apagarRegistro(meu) };
        if (outroDia) return { texto: `Marcado ${quando}`, desfazer: registrar(g, 1, { dia }).desfazer };
        if (g.task_title && g.task_title !== '@mercado') {
          const feita = dados.conclusoes.find(c => c.user_id === eu && mesmaTarefa(c.title, g.task_title!) && c.completed_at.slice(0, 10) >= hoje);
          if (feita) return { texto: `Já conta hoje: “${g.task_title}” foi concluída` };
          const t = dados.tarefas.find(x => x.status === 'open' && mesmaTarefa(x.title, g.task_title!) && x.due_date <= hoje && (!x.assigned_to || x.assigned_to === eu));
          if (t) return { texto: `Marcado hoje · ${t.title}`, desfazer: concluir(t) };
        }
        return { texto: 'Marcado hoje', desfazer: registrar(g, 1).desfazer };
      }
      const { desfazer } = registrar(g, 1, outroDia ? { dia } : {});
      const n = dados.entradas.filter(e => e.goal_id === g.id && e.user_id === eu && e.on_day === hoje).reduce((a, e) => a + Number(e.amount), 0) + 1;
      return { texto: `+1 em ${g.title} · ${n} ${quando}`, desfazer };
    },
    [eu, ctx, dados.entradas, dados.conclusoes, dados.tarefas, apagarRegistro, registrar, concluir],
  );

  /* criar: o hábito e, com "@nova", a tarefa que se repete no ritmo dele (só sua quando o hábito é só seu) */
  const criar = useCallback(
    (row: NovoHabito, tarefa?: { nome: string; hora?: string | null } | null): { g: Habito | null; desfazer: () => void } => {
      if (!eu || !casaId) return { g: null, desfazer: () => {} };
      const feitas: Tarefa[] = [];
      let task_title = row.task_title ?? null,
        cfg = row.cfg ?? null;
      if (row.kind === 'habit' && tarefa?.nome) {
        const ex = dados.tarefas.find(t => t.status === 'open' && mesmaTarefa(t.title, tarefa.nome));
        if (!ex) {
          const priv = !!row.private;
          const t = {
            id: novoId(),
            household_id: casaId,
            title: tarefa.nome.slice(0, 80),
            due_date: hojeStr(),
            due_time: tarefa.hora || null,
            recurrence_days: cadaQuantosDias(Number(row.target || 1), (row.period as string) || 'week'),
            points: 10,
            created_by: eu,
            private: priv,
            assigned_to: priv ? null : eu,
            opts: null,
          };
          feitas.push({ ...t, status: 'open', completed_by: null, completed_at: null });
          cfg = { ...(cfg || {}), mk: [t.title] };
        }
        task_title = ex ? ex.title : tarefa.nome.slice(0, 80);
      }
      const g: Habito = {
        target: null,
        start_value: null,
        unit: null,
        period: null,
        due: null,
        private: false,
        contrib: 'me',
        contributors: [],
        bill_id: null,
        steps: null,
        sleep: null,
        emoji: null,
        ...row,
        task_title,
        cfg,
        id: novoId(),
        created_by: eu,
        status: 'active',
        done_at: null,
        created_at: new Date().toISOString(),
      } as Habito;
      mudar(d => ({ ...d, habitos: [...d.habitos, g], tarefas: [...d.tarefas, ...feitas] }));
      const { id, ...ins } = g;
      gravarLinha('goals', { id }, { ins: { ...ins, household_id: casaId } }, casaId);
      feitas.forEach(t => {
        const { id: tid, status: _s, completed_by: _c, completed_at: _a, ...tr } = t;
        gravarLinha('tasks', { id: tid }, { ins: tr }, casaId);
      });
      return {
        g,
        desfazer: () => {
          mudar(d => ({ ...d, habitos: d.habitos.filter(x => x.id !== g.id), tarefas: d.tarefas.filter(x => !feitas.some(t => t.id === x.id)) }));
          gravarLinha('goals', { id: g.id }, { del: true }, casaId);
          feitas.forEach(t => gravarLinha('tasks', { id: t.id }, { del: true }, casaId));
        },
      };
    },
    [eu, casaId, dados.tarefas, mudar],
  );

  /* mudar: só o que mudou; o Desfazer volta os valores de antes */
  const salvar = useCallback(
    (g: Habito, patch: Partial<Habito>) => {
      if (!casaId) return () => {};
      const antes = Object.fromEntries(Object.keys(patch).map(k => [k, (g as Record<string, unknown>)[k] ?? null])) as Partial<Habito>;
      trocarHabito(g.id, patch);
      gravarLinha('goals', { id: g.id }, { patch }, casaId);
      return () => {
        trocarHabito(g.id, antes);
        gravarLinha('goals', { id: g.id }, { patch: antes }, casaId);
      };
    },
    [casaId, trocarHabito],
  );
  const mudarCfg = useCallback((g: Habito, cfg: Record<string, unknown>) => salvar(g, { cfg: { ...(g.cfg || {}), ...cfg } }), [salvar]);

  /* pausar por n dias (0 = sem data) ou retomar (null): sai de Hoje e a sequência fica guardada */
  const pausar = useCallback((g: Habito, n: number | null) => salvar(g, pausaDe(g, n, hojeStr())), [salvar]);
  const conquistar = useCallback((g: Habito) => salvar(g, { status: 'done', done_at: new Date().toISOString() }), [salvar]);
  const reabrir = useCallback((g: Habito) => salvar(g, { status: 'active', done_at: null }), [salvar]);

  /* excluir: some na hora, com os registros e (sem `soOHabito`) as tarefas que ele pôs em Tarefas; o Desfazer traz tudo de volta */
  const excluir = useCallback(
    (g: Habito, soOHabito = false) => {
      if (!casaId || !ctx) return { n: 0, desfazer: () => {} };
      const ents = dados.entradas.filter(e => e.goal_id === g.id),
        ts = soOHabito ? [] : tarefasDoHabito(g, ctx);
      mudar(d => ({
        ...d,
        habitos: d.habitos.filter(x => x.id !== g.id),
        entradas: d.entradas.filter(e => e.goal_id !== g.id),
        tarefas: d.tarefas.filter(t => !ts.includes(t)),
      }));
      gravarLinha('goals', { id: g.id }, { del: true }, casaId);
      ts.forEach(t => gravarLinha('tasks', { id: t.id }, { del: true }, casaId));
      return {
        n: ts.length,
        desfazer: () => {
          mudar(d => ({ ...d, habitos: [...d.habitos, g], entradas: [...d.entradas, ...ents], tarefas: [...d.tarefas, ...ts] }));
          const { id, ...ins } = g;
          gravarLinha('goals', { id }, { ins: { ...ins, household_id: casaId } }, casaId);
          ents.forEach(({ id: eid, ...e }) => gravarLinha('goal_entries', { id: eid }, { ins: { ...e, household_id: casaId } }, casaId));
          ts.forEach(({ id: tid, ...t }) => gravarLinha('tasks', { id: tid }, { ins: t }, casaId));
        },
      };
    },
    [casaId, ctx, dados.entradas, mudar],
  );

  /* Sua semana: a nota (uma linha por pessoa e semana) e o que atrapalhou */
  const gravarNota = useCallback(
    (n: NotaSemana) => {
      if (!casaId) return;
      const row = { ...n, household_id: casaId, updated_at: new Date().toISOString() };
      mudar(d => ({ ...d, notasSemana: [...d.notasSemana.filter(x => !(x.user_id === n.user_id && x.week === n.week)), row] }));
      gravarLinha(
        'week_checks',
        { user_id: n.user_id, week: n.week },
        { ins: { household_id: casaId, rating: n.rating, tags: n.tags, updated_at: row.updated_at }, up: 'user_id,week' },
        casaId,
      );
    },
    [casaId, mudar],
  );
  const notaDaSemana = useCallback(
    (w: string, v: number) => {
      if (!eu) return;
      gravarNota(comNota(notaDa(dados.notasSemana, eu, w), eu, w, v));
    },
    [eu, dados.notasSemana, gravarNota],
  );
  const etiquetaDaSemana = useCallback(
    (w: string, t: string) => {
      const cur = eu ? notaDa(dados.notasSemana, eu, w) : null;
      if (cur) gravarNota(comEtiqueta(cur, t));
    },
    [eu, dados.notasSemana, gravarNota],
  );

  return { ctx, registrar, definirDia, anotarExercicio, mudarRegistro, apagarRegistro, marcar, criar, salvar, mudarCfg, pausar, conquistar, reabrir, excluir, notaDaSemana, etiquetaDaSemana };
}
