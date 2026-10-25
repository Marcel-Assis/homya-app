/* Pôr a agenda do hábito em Tarefas (kitAgenda do PWA): grava pela fila e devolve o Desfazer. As regras em regras/habitos/agenda.ts */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import { planoDaAgenda, type ItemAgenda } from './regras/habitos/agenda';
import type { Tarefa } from './regras/hoje';

export function useAgendaDoHabito() {
  const { dados, eu, casaId, mudar } = useDados();
  return useCallback(
    (novos: ItemAgenda[], antigos: ItemAgenda[]) => {
      if (!eu || !casaId) return { n: 0, desfazer: () => {} };
      const P = planoDaAgenda(novos, antigos, dados.tarefas, eu, hojeStr());
      const antes = dados.tarefas.filter(t => P.sai.includes(t.id) || P.muda.some(([id]) => id === t.id));
      const novas: Tarefa[] = P.entra.map(x => ({ ...x, id: novoId(), household_id: casaId, status: 'open', points: 10, created_by: eu, created_at: new Date().toISOString(), opts: null }));
      if (!novas.length && !P.sai.length && !P.muda.length) return { n: 0, desfazer: () => {} };
      mudar(d => ({
        ...d,
        tarefas: [...d.tarefas.filter(t => !P.sai.includes(t.id)).map(t => (m => (m ? { ...t, ...m[1] } : t))(P.muda.find(([id]) => id === t.id))), ...novas],
      }));
      novas.forEach(({ id, status: _s, created_at: _c, ...t }) => gravarLinha('tasks', { id }, { ins: t }, casaId));
      P.sai.forEach(id => gravarLinha('tasks', { id }, { del: true }, casaId));
      P.muda.forEach(([id, patch]) => gravarLinha('tasks', { id }, { patch }, casaId));
      return {
        n: novas.length,
        desfazer: () => {
          mudar(d => ({ ...d, tarefas: [...d.tarefas.filter(t => !novas.some(x => x.id === t.id) && !antes.some(x => x.id === t.id)), ...antes] }));
          novas.forEach(t => gravarLinha('tasks', { id: t.id }, { del: true }, casaId));
          antes.forEach(({ id, status: _s, created_at: _c, completed_by: _b, completed_at: _a, ...t }) =>
            P.sai.includes(id) ? gravarLinha('tasks', { id }, { ins: t }, casaId) : gravarLinha('tasks', { id }, { patch: { title: t.title, due_time: t.due_time } }, casaId),
          );
        },
      };
    },
    [dados.tarefas, eu, casaId, mudar],
  );
}
