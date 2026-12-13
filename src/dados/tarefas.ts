/* As gravações de Tarefas, como saveTask, taskEditSave, deleteTask e o "pular esta vez" do PWA (js/tasks.js): tudo pela fila
   (tasks), a tela muda na hora e cada uma devolve o Desfazer. Concluir mora em dados.tsx (complete_task), igual para o Hoje. */
import { useCallback } from 'react';

import { hojeStr, somarDias } from '@/lib/datas';
import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import type { Tarefa } from './regras/hoje';
import { segundosNaTarefa } from './cronometro';
import { CAMPOS_DA_AGENDA } from './regras/habitos/agenda';
import { colunasDe, marcarComTempo, optsAoAdiar, proximaData, regraDe, type FormTarefa, type tarefaDaIdeia } from './regras/tarefas';

const CAMPOS = ['title', 'due_date', 'due_time', 'recurrence_days', 'opts', 'private', 'assigned_to', 'subtasks', 'repeat_until'] as const;
const copia = (t: Tarefa) => Object.fromEntries(CAMPOS.map(k => [k, t[k] ?? null])) as Partial<Tarefa>;
const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function useTarefas() {
  const { dados, eu, casaId, mudar, concluir } = useDados();
  const trocar = useCallback((id: string, p: Partial<Tarefa>) => mudar(d => ({ ...d, tarefas: d.tarefas.map(t => (t.id === id ? { ...t, ...p } : t)) })), [mudar]);
  const patch = useCallback(
    (id: string, p: Partial<Tarefa>) => {
      // F-027: leva o updated_at que a tela tinha; se outro morador mudou a tarefa antes, a dele fica e aparece o aviso
      const visto = (dados.tarefas.find(t => t.id === id) as { updated_at?: string | null } | undefined)?.updated_at ?? null;
      trocar(id, p);
      gravarLinha('tasks', { id }, { patch: p, visto }, casaId);
    },
    [trocar, casaId, dados.tarefas],
  );

  /* nova: toda tarefa vale 10 pontos (X9 do PWA); a só sua não tem "com quem" */
  const criar = useCallback(
    (f: FormTarefa) => {
      if (!eu || !casaId) return null;
      const id = novoId();
      const row = { household_id: casaId, ...colunasDe(f), points: 10, created_by: eu };
      /* todo dia com outros horários (o remédio de 12 em 12 h): uma tarefa por horário, cada uma com o seu aviso; o fim fica só na primeira */
      const outros = row.recurrence_days === 1 && row.due_time ? [...new Set(f.horarios.filter(h => h && h !== row.due_time))] : [];
      const semFim = (() => {
        if (!row.opts) return null;
        const { e: _e, ...x } = row.opts as Record<string, unknown>;
        return Object.keys(x).length ? x : null;
      })();
      const rows = [{ ...row, id }, ...outros.map(h => ({ ...row, id: novoId(), due_time: h, opts: semFim, subtasks: row.subtasks ? row.subtasks.map(p => ({ ...p, done: false })) : null }))];
      const agora = new Date().toISOString();
      mudar(d => ({ ...d, tarefas: [...d.tarefas, ...rows.map(r => ({ ...r, status: 'open', completed_by: null, completed_at: null, created_at: agora }) as Tarefa)] }));
      rows.forEach(({ id: rid, ...r }) => gravarLinha('tasks', { id: rid }, { ins: r }, casaId));
      /* o banco de tarefas: a que já está lá conta mais um uso (saveTplUse do PWA); a só sua não entra, a casa toda vê */
      const modelo = !row.private ? dados.modelosTarefa.find(m => m.title.toLowerCase() === row.title.toLowerCase()) : undefined;
      if (modelo) {
        mudar(d => ({ ...d, modelosTarefa: d.modelosTarefa.map(m => (m.id === modelo.id ? { ...m, uses: (m.uses ?? 0) + 1 } : m)) }));
        gravarLinha('templates', { id: modelo.id }, { patch: { uses: (modelo.uses ?? 0) + 1 } }, casaId);
      }
      return {
        tarefa: { ...row, id } as Tarefa,
        n: rows.length,
        desfazer: () => {
          const ids = new Set<string>(rows.map(r => r.id));
          mudar(d => ({ ...d, tarefas: d.tarefas.filter(t => !ids.has(t.id)) }));
          rows.forEach(r => gravarLinha('tasks', { id: r.id }, { del: true }, casaId));
        },
      };
    },
    [eu, casaId, mudar, dados.modelosTarefa],
  );

  /* mudada: grava só o que mudou; null quando nada mudou */
  /* irmas: as outras vezes da mesma tarefa da agenda de um hábito (irmasNaAgenda): o "Quem vê", o "Quem faz" e a hora valem nelas
     também; o Desfazer volta todas. n = quantas outras mudaram */
  const salvar = useCallback(
    (t: Tarefa, f: FormTarefa, irmas: Tarefa[] = []) => {
      const novo = colunasDe(f, t.opts ?? null) as Partial<Tarefa>;
      const mudou = Object.fromEntries(CAMPOS.filter(k => !igual(novo[k], t[k])).map(k => [k, novo[k] ?? null])) as Partial<Tarefa>;
      if (!Object.keys(mudou).length) return null;
      const antes = Object.fromEntries(Object.keys(mudou).map(k => [k, copia(t)[k as keyof Tarefa] ?? null])) as Partial<Tarefa>;
      patch(t.id, mudou);
      const junto = Object.fromEntries(CAMPOS_DA_AGENDA.filter(k => k in mudou).map(k => [k, mudou[k] ?? null])) as Partial<Tarefa>;
      const outras = Object.keys(junto).length
        ? irmas
            .map(o => {
              const p = Object.fromEntries(Object.entries(junto).filter(([k, v]) => !igual(v, o[k as keyof Tarefa]))) as Partial<Tarefa>;
              return [o, p, Object.fromEntries(Object.keys(p).map(k => [k, o[k as keyof Tarefa] ?? null])) as Partial<Tarefa>] as const;
            })
            .filter(([, p]) => Object.keys(p).length)
        : [];
      outras.forEach(([o, p]) => patch(o.id, p));
      return Object.assign(
        () => {
          patch(t.id, antes);
          outras.forEach(([o, , a]) => patch(o.id, a));
        },
        { n: outras.length },
      );
    },
    [patch],
  );

  /* excluir: some na hora; o Desfazer devolve a mesma linha (com o mesmo id) */
  const excluir = useCallback(
    (t: Tarefa) => {
      mudar(d => ({ ...d, tarefas: d.tarefas.filter(x => x.id !== t.id) }));
      gravarLinha('tasks', { id: t.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, tarefas: [...d.tarefas, t] }));
        const { completed_by: _, completed_at: __, ...resto } = t;
        gravarLinha('tasks', { id: t.id }, { ins: { ...resto, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* a que se repete: pular só esta vez vai para a próxima data da regra, sem pontos (askDelRepeat do PWA) */
  const pular = useCallback(
    (t: Tarefa) => {
      if (!t.recurrence_days) return null;
      const base = t.due_date > hojeStr() ? t.due_date : hojeStr();
      const prox = proximaData(t.due_date, base, t.recurrence_days, regraDe(t));
      if (t.repeat_until && prox > t.repeat_until) return null;
      const passos = t.subtasks?.length ? t.subtasks.map(p => ({ ...p, done: false })) : t.subtasks;
      const antes = { due_date: t.due_date, subtasks: t.subtasks ?? null };
      patch(t.id, { due_date: prox, subtasks: passos ?? null });
      return { prox, desfazer: () => patch(t.id, antes) };
    },
    [patch],
  );

  /* adiar para amanhã (deslizar a linha, como o "Amanhã" do Todoist e do Things): só a data muda, a regra de repetir fica */
  const adiar = useCallback(
    (t: Tarefa) => {
      const antes = { due_date: t.due_date, opts: t.opts ?? null };
      const amanha = somarDias(hojeStr(), 1);
      const opts = optsAoAdiar(t); // "a cada 15 dias" segue contando da data de antes (IA-024)
      patch(t.id, opts ? { due_date: amanha, opts } : { due_date: amanha });
      return () => patch(t.id, opts ? antes : { due_date: antes.due_date });
    },
    [patch],
  );

  /* as atrasadas de uma vez para hoje ou amanhã (moveLate do PWA): só a data muda, com um Desfazer só */
  const moverAtrasadas = useCallback(
    (ts: Tarefa[], dia: string) => {
      const antes = ts.map(t => [t.id, { due_date: t.due_date, opts: t.opts ?? null }] as const);
      ts.forEach(t => {
        const opts = optsAoAdiar(t);
        patch(t.id, opts ? { due_date: dia, opts } : { due_date: dia });
      });
      return () => antes.forEach(([id, a]) => patch(id, a));
    },
    [patch],
  );

  /* marcar um passo: grava na hora, com Desfazer */
  const marcarPasso = useCallback(
    (t: Tarefa, passoId: string) => {
      const antes = t.subtasks ?? [];
      const depois = marcarComTempo(antes, passoId, segundosNaTarefa(t.id));
      patch(t.id, { subtasks: depois });
      /* vários cômodos (r: true): o último cômodo marcado conclui a tarefa, como no PWA */
      const fecha = t.status === 'open' && depois.length > 1 && depois.every(p => p.r && p.done) ? concluir({ ...t, subtasks: depois }) : null;
      return () => (fecha?.(), patch(t.id, { subtasks: antes }));
    },
    [patch, concluir],
  );

  /* tarefas dentro (kidLink e blockMark do PWA): a de dentro guarda o id da mãe em opts.in e a mãe ganha opts.b; tirar a
     última de dentro devolve a mãe a uma tarefa comum. Cada uma continua nos dias dela */
  const opcoes = (t: Tarefa, mais: Record<string, unknown>, tirar: string[] = []) => {
    const o = { ...(t.opts ?? {}), ...mais };
    tirar.forEach(k => delete o[k]);
    return Object.keys(o).length ? o : null;
  };
  const porDentro = useCallback(
    (k: Tarefa, mae: Tarefa) => {
      const antes = { k: k.opts ?? null, m: mae.opts ?? null };
      patch(k.id, { opts: opcoes(k, { in: mae.id }) });
      if (!regraDe(mae).b) patch(mae.id, { opts: opcoes(mae, { b: true }) });
      return () => (patch(k.id, { opts: antes.k }), patch(mae.id, { opts: antes.m }));
    },
    [patch],
  );
  const tirarDeDentro = useCallback(
    (k: Tarefa) => {
      const id = regraDe(k).in;
      const mae = dados.tarefas.find(x => x.id === id);
      const antes = { k: k.opts ?? null, m: mae?.opts ?? null };
      patch(k.id, { opts: opcoes(k, {}, ['in']) });
      const sobram = dados.tarefas.filter(x => x.id !== k.id && x.status === 'open' && regraDe(x).in === id);
      if (mae && !sobram.length) patch(mae.id, { opts: opcoes(mae, {}, ['b']) });
      return () => (patch(k.id, { opts: antes.k }), mae && patch(mae.id, { opts: antes.m }));
    },
    [patch, dados.tarefas],
  );

  /* as ideias para a casa escolhidas: entram de uma vez, com um Desfazer só */
  const criarLinhas = useCallback(
    (cols: ReturnType<typeof tarefaDaIdeia>[]) => {
      if (!eu || !casaId || !cols.length) return null;
      const rows = cols.map(c => ({ id: novoId(), household_id: casaId, ...c, points: 10, created_by: eu }));
      const agora = new Date().toISOString();
      mudar(d => ({ ...d, tarefas: [...d.tarefas, ...rows.map(r => ({ ...r, status: 'open', completed_by: null, completed_at: null, created_at: agora }) as Tarefa)] }));
      rows.forEach(({ id, ...r }) => gravarLinha('tasks', { id }, { ins: r }, casaId));
      return () => {
        const ids = new Set<string>(rows.map(r => r.id));
        mudar(d => ({ ...d, tarefas: d.tarefas.filter(t => !ids.has(t.id)) }));
        rows.forEach(r => gravarLinha('tasks', { id: r.id }, { del: true }, casaId));
      };
    },
    [eu, casaId, mudar],
  );

  return { tarefas: dados.tarefas, criar, criarLinhas, salvar, excluir, pular, adiar, marcarPasso, porDentro, tirarDeDentro, moverAtrasadas };
}
