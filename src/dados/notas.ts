/* As gravações das Anotações, como noteCommit, notearch, notedel e noteto do PWA (js/notas.js): tudo pela fila (notes), a tela
   muda na hora e cada uma devolve o Desfazer. Só quem escreveu muda ou apaga; as da casa os outros leem e podem transformar. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import { diaDaTarefa, ITENS_MAX, passosDaTarefa, tituloDa, type ItemNota, type Nota } from './regras/notas';

/* o que a janela grava */
export type NotaNova = {
  body: string;
  folder: string | null;
  items: ItemNota[] | null;
  private: boolean;
  pinned: boolean;
  remind_at: string | null;
  due_on: string | null;
};
const CAMPOS = ['body', 'folder', 'items', 'private', 'pinned', 'remind_at', 'reminded_at', 'due_on', 'due_warned', 'archived', 'updated_at'] as const;
const copia = (n: Nota) => Object.fromEntries(CAMPOS.map(k => [k, (n as Record<string, unknown>)[k] ?? null])) as Partial<Nota>;

export function useNotas() {
  const { dados, eu, casaId, mudar } = useDados();
  const trocar = useCallback((id: string, patch: Partial<Nota>) => mudar(d => ({ ...d, notas: d.notas.map(n => (n.id === id ? { ...n, ...patch } : n)) })), [mudar]);
  const patch = useCallback(
    (id: string, p: Partial<Nota>) => {
      trocar(id, p);
      gravarLinha('notes', { id }, { patch: p }, casaId);
    },
    [trocar, casaId],
  );

  /* nova ou mudada; null quando nada mudou. O lembrete novo avisa de novo (reminded_at volta a nulo), e a data nova do "Vence em" também */
  const salvar = useCallback(
    (id: string | null, x: NotaNova): { id: string; desfazer: () => void } | null => {
      if (!eu || !casaId) return null;
      const n0 = id ? dados.notas.find(n => n.id === id) : null;
      const agora = new Date().toISOString();
      const row: Partial<Nota> = { ...x, body: x.body.trim() ? x.body : 'Lista' };
      if (!n0 || (n0.due_on || null) !== x.due_on) row.due_warned = null;
      if (!n0 || (n0.remind_at || null) !== x.remind_at) row.reminded_at = null;
      if (n0) {
        const igual = (['body', 'folder', 'private', 'pinned', 'due_on', 'remind_at'] as const).every(k => (n0[k] ?? null) === (row[k] ?? null)) && JSON.stringify(n0.items || null) === JSON.stringify(row.items || null);
        if (igual) return null;
        const antes = copia(n0);
        row.updated_at = agora;
        patch(n0.id, row);
        return { id: n0.id, desfazer: () => patch(n0.id, antes) };
      }
      const n: Nota = { id: novoId(), ...(row as NotaNova), reminded_at: null, archived: false, created_by: eu, created_at: agora, updated_at: agora };
      mudar(d => ({ ...d, notas: [...d.notas, n] }));
      gravarLinha('notes', { id: n.id }, { ins: { ...n, household_id: casaId } }, casaId);
      return {
        id: n.id,
        desfazer: () => {
          mudar(d => ({ ...d, notas: d.notas.filter(y => y.id !== n.id) }));
          gravarLinha('notes', { id: n.id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, dados.notas, mudar, patch],
  );
  /* marcar uma caixinha grava na hora (como os passos da tarefa) */
  const itens = useCallback((n: Nota, lista: ItemNota[]) => patch(n.id, { items: lista.length ? lista.slice(0, ITENS_MAX) : null }), [patch]);
  const arquivar = useCallback(
    (n: Nota) => {
      const era = !!n.archived;
      patch(n.id, { archived: !era });
      return () => patch(n.id, { archived: era });
    },
    [patch],
  );
  const excluir = useCallback(
    (n: Nota) => {
      mudar(d => ({ ...d, notas: d.notas.filter(x => x.id !== n.id) }));
      gravarLinha('notes', { id: n.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, notas: [...d.notas, n] }));
        gravarLinha('notes', { id: n.id }, { ins: { ...n, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );
  /* vira tarefa: o título, o dia do lembrete (ou do "Vence em"), as caixinhas por marcar como passos; a pessoal vira tarefa só sua */
  const paraTarefa = useCallback(
    (n: Nota) => {
      if (!eu || !casaId) return () => {};
      const id = novoId(),
        passos = passosDaTarefa(n, novoId);
      const row = {
        household_id: casaId,
        title: tituloDa(n).slice(0, 120),
        due_date: diaDaTarefa(n),
        due_time: null,
        recurrence_days: null,
        points: 10,
        created_by: eu,
        private: !!n.private && dados.membros.length > 1,
        opts: null,
        subtasks: passos.length ? passos : null,
      };
      mudar(d => ({ ...d, tarefas: [...d.tarefas, { ...row, id, status: 'open', assigned_to: null, completed_by: null, completed_at: null }] }));
      gravarLinha('tasks', { id }, { ins: row }, casaId);
      return () => {
        mudar(d => ({ ...d, tarefas: d.tarefas.filter(t => t.id !== id) }));
        gravarLinha('tasks', { id }, { del: true }, casaId);
      };
    },
    [eu, casaId, dados.membros.length, mudar],
  );
  return { notas: dados.notas, eu, salvar, itens, arquivar, excluir, paraTarefa };
}
