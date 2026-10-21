/* As gravações dos compromissos (events; js/compromissos.js do PWA): novo, mudar e excluir, tudo pela fila, com Desfazer.
   Compromisso não se conclui nem dá pontos. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import type { Compromisso } from './regras/hoje';

export type FormCompromisso = { titulo: string; dia: string; hora: string; ate: string; todoAno: boolean; soEu: boolean };
export const formDoCompromisso = (e: Compromisso | null, dia: string): FormCompromisso => ({
  titulo: e?.title ?? '',
  dia: e?.on_day.slice(0, 10) ?? dia,
  hora: e?.at_time ? e.at_time.slice(0, 5) : '',
  ate: e?.end_day ? e.end_day.slice(0, 10) : '',
  todoAno: !!e?.yearly,
  soEu: !!e?.private,
});
/* de vários dias não se repete todo ano (como no PWA); o fim antes do começo some */
export const colunasDoCompromisso = (f: FormCompromisso) => ({
  title: f.titulo.replace(/\s+/g, ' ').trim().slice(0, 120),
  on_day: f.dia,
  at_time: f.hora || null,
  end_day: f.ate && f.ate > f.dia && !f.todoAno ? f.ate : null,
  yearly: f.todoAno,
  private: f.soEu,
});

export function useCompromissos() {
  const { eu, casaId, mudar } = useDados();
  const criar = useCallback(
    (f: FormCompromisso) => {
      if (!eu || !casaId) return null;
      const id = novoId();
      const row = { household_id: casaId, ...colunasDoCompromisso(f), created_by: eu };
      mudar(d => ({ ...d, compromissos: [...d.compromissos, { ...row, id }] }));
      gravarLinha('events', { id }, { ins: row }, casaId);
      return () => {
        mudar(d => ({ ...d, compromissos: d.compromissos.filter(x => x.id !== id) }));
        gravarLinha('events', { id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const patch = useCallback(
    (id: string, p: Partial<Compromisso>) => {
      mudar(d => ({ ...d, compromissos: d.compromissos.map(x => (x.id === id ? { ...x, ...p } : x)) }));
      gravarLinha('events', { id }, { patch: p }, casaId);
    },
    [casaId, mudar],
  );
  /* grava só o que mudou; null quando nada mudou */
  const salvar = useCallback(
    (e: Compromisso, f: FormCompromisso) => {
      const novo = colunasDoCompromisso(f) as Partial<Compromisso>;
      const ks = (Object.keys(novo) as (keyof Compromisso)[]).filter(k => (novo[k] ?? null) !== (k === 'on_day' || k === 'end_day' ? (e[k]?.slice(0, 10) ?? null) : k === 'at_time' ? (e[k]?.slice(0, 5) ?? null) : (e[k] ?? (k === 'yearly' || k === 'private' ? false : null))));
      if (!ks.length) return null;
      const mudou = Object.fromEntries(ks.map(k => [k, novo[k] ?? null])) as Partial<Compromisso>;
      const antes = Object.fromEntries(ks.map(k => [k, e[k] ?? null])) as Partial<Compromisso>;
      patch(e.id, mudou);
      return () => patch(e.id, antes);
    },
    [patch],
  );
  const excluir = useCallback(
    (e: Compromisso) => {
      mudar(d => ({ ...d, compromissos: d.compromissos.filter(x => x.id !== e.id) }));
      gravarLinha('events', { id: e.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, compromissos: [...d.compromissos, e] }));
        gravarLinha('events', { id: e.id }, { ins: { ...e, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );
  return { criar, salvar, excluir };
}
