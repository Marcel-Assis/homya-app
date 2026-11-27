/* As gravações do remédio: criar, salvar e excluir os horários juntos, pela fila (tasks), cada uma com o Desfazer.
   As regras (os horários, o prazo, a marca opts.rem) moram em regras/remedios.ts. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import type { Tarefa } from './regras/hoje';
import { hojeStr } from '@/lib/datas';
import { errosDoRemedio, linhasDoRemedio, type FormRemedio } from './regras/remedios';

const CAMPOS = ['title', 'due_date', 'due_time', 'recurrence_days', 'opts', 'private', 'assigned_to', 'subtasks', 'repeat_until'] as const;
const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/* a regra da repetição (dias da semana, a cada N dias): mudou, o dia da próxima vez muda junto */
const regra = (o: unknown) => {
  const x = (o ?? {}) as { w?: unknown; fix?: unknown };
  return [x.w ?? null, x.fix ?? null];
};

export function useRemedios() {
  const { eu, casaId, mudar } = useDados();

  const pôr = useCallback(
    (rows: Tarefa[]) => {
      mudar(d => ({ ...d, tarefas: [...d.tarefas, ...rows] }));
      rows.forEach(({ id, status: _s, completed_by: _c, completed_at: _a, created_at: _ca, ...r }) => gravarLinha('tasks', { id }, { ins: r }, casaId));
    },
    [mudar, casaId],
  );
  const tirar = useCallback(
    (ids: string[]) => {
      const s = new Set(ids);
      mudar(d => ({ ...d, tarefas: d.tarefas.filter(t => !s.has(t.id)) }));
      ids.forEach(id => gravarLinha('tasks', { id }, { del: true }, casaId));
    },
    [mudar, casaId],
  );
  const patch = useCallback(
    (id: string, p: Partial<Tarefa>) => {
      mudar(d => ({ ...d, tarefas: d.tarefas.map(t => (t.id === id ? { ...t, ...p } : t)) }));
      gravarLinha('tasks', { id }, { patch: p }, casaId);
    },
    [mudar, casaId],
  );

  const novas = useCallback(
    (f: FormRemedio, g: string) => {
      const agora = new Date().toISOString();
      return linhasDoRemedio(f, g).map(
        r => ({ ...r, id: novoId(), household_id: casaId!, points: 10, created_by: eu, status: 'open', completed_by: null, completed_at: null, created_at: agora }) as Tarefa,
      );
    },
    [casaId, eu],
  );

  /* novo: um horário = uma tarefa; devolve o Desfazer */
  const criar = useCallback(
    (f: FormRemedio) => {
      if (!eu || !casaId || Object.keys(errosDoRemedio(f)).length) return null;
      const rows = novas(f, novoId());
      if (!rows.length) return null;
      pôr(rows);
      return { n: rows.length, desfazer: () => tirar(rows.map(r => r.id)) };
    },
    [eu, casaId, novas, pôr, tirar],
  );

  /* mudado: os horários que continuam mudam no lugar (a história de cada um fica), os novos entram e os que saíram vão embora;
     null quando nada mudou */
  const salvar = useCallback(
    (antes: Tarefa[], f: FormRemedio, g: string) => {
      if (!eu || !casaId || !antes.length || Object.keys(errosDoRemedio(f)).length) return null;
      const vem = novas(f, g);
      if (!vem.length) return null; // formulário inválido nunca exclui horários existentes
      const fica = antes.slice(0, vem.length);
      const mudancas = fica
        .map((t, i) => {
          const p = Object.fromEntries(CAMPOS.filter(k => !igual(vem[i][k], t[k])).map(k => [k, vem[i][k] ?? null])) as Partial<Tarefa>;
          /* o dia só muda quando o começo ou a repetição mudou: o que já foi tomado hoje não volta para hoje */
          if ('due_date' in p && f.inicio === antes.map(x => x.due_date).sort()[0] && !('recurrence_days' in p) && igual(regra(vem[i].opts), regra(t.opts))) delete p.due_date;
          return [t, p, Object.fromEntries(Object.keys(p).map(k => [k, t[k as keyof Tarefa] ?? null])) as Partial<Tarefa>] as const;
        })
        .filter(([, p]) => Object.keys(p).length);
      const entram = vem.slice(fica.length);
      const saem = antes.slice(vem.length);
      if (!mudancas.length && !entram.length && !saem.length) return null;
      mudancas.forEach(([t, p]) => patch(t.id, p));
      if (entram.length) pôr(entram);
      if (saem.length) tirar(saem.map(t => t.id));
      return () => {
        mudancas.forEach(([t, , a]) => patch(t.id, a));
        if (entram.length) tirar(entram.map(t => t.id));
        if (saem.length) pôr(saem);
      };
    },
    [eu, casaId, novas, patch, pôr, tirar],
  );

  /* excluir: todos os horários de uma vez, com o Desfazer */
  const excluir = useCallback(
    (hs: Tarefa[]) => {
      tirar(hs.map(t => t.id));
      return () => pôr(hs);
    },
    [tirar, pôr],
  );

  /* parar o tratamento: os horários saem do Hoje a partir de agora e o fim vira hoje; nada se apaga, então as doses tomadas
     (completions, ligadas pelo task_id) continuam ligadas a ele; com o Desfazer */
  const parar = useCallback(
    (hs: Tarefa[]) => {
      const hoje = hojeStr();
      const agora = new Date().toISOString();
      const abertos = hs.filter(t => t.status === 'open');
      abertos.forEach(t => patch(t.id, { status: 'done', completed_at: agora, repeat_until: hoje } as Partial<Tarefa>));
      return () => abertos.forEach(t => patch(t.id, { status: 'open', completed_at: t.completed_at ?? null, repeat_until: t.repeat_until ?? null } as Partial<Tarefa>));
    },
    [patch],
  );

  return { criar, salvar, excluir, parar };
}
