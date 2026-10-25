/* A tarefa que um hábito pôs em Tarefas: o treino com os exercícios e a última carga, a corrida e a matéria da vez do ciclo */
import type { Ctx, Entrada, Habito } from '../src/dados/regras/habitos/base';
import { habitoDaTarefa } from '../src/dados/regras/tarefaHabito';

const hoje = '2026-10-21';
const g = (p: Partial<Habito>) => ({ id: p.kind ?? 'g', title: 'x', status: 'active', created_by: 'eu', private: true, contrib: 'me', cfg: null, period: 'week', target: 3, ...p }) as Habito;
const ctx = (hs: Habito[], es: Partial<Entrada>[] = []): Ctx =>
  ({ eu: 'eu', hoje, entradas: es as Entrada[], conclusoes: [], idas: [], membros: [{ user_id: 'eu', display_name: 'Gus' }], tarefas: [], habitos: hs, agora: new Date(hoje + 'T12:00:00') }) as unknown as Ctx;

test('o treino: os exercícios do plano com a última carga', () => {
  const gym = g({ kind: 'gym', cfg: { ex: [{ id: 'e1', n: 'Supino' }, { id: 'e2', n: 'Remada' }], plan: [{ id: 'p1', n: 'Superiores', wd: [1, 4], ex: ['e1', 'e2'] }] } });
  const e = { id: 'x', goal_id: 'gym', user_id: 'eu', amount: 40, on_day: '2026-10-19', note: 'e1|3|10', created_at: '' };
  const h = habitoDaTarefa('Treino de superiores', ctx([gym], [e]));
  expect(h?.k).toBe('treino');
  expect(h && h.k === 'treino' && h.exs.map(x => [x.n, x.ultima])).toEqual([['Supino', '3×10 · 40 kg'], ['Remada', '']]);
  expect(habitoDaTarefa('Lavar a louça', ctx([gym]))).toBeNull();
});

test('a corrida e o ciclo de estudos', () => {
  expect(habitoDaTarefa('Correr', ctx([g({ kind: 'run', cfg: { wd: [1] } })]))?.k).toBe('corrida');
  const est = g({ kind: 'study', cfg: { mode: 'cycle', subj: [{ id: 's1', n: 'Matemática' }, { id: 's2', n: 'Português' }] } });
  const h = habitoDaTarefa('Ciclo de estudos', ctx([est]));
  expect(h && h.k === 'estudo' && h.materia.n).toBe('Matemática');
  // de outra pessoa, não
  expect(habitoDaTarefa('Correr', ctx([g({ kind: 'run', created_by: 'ma' })]))).toBeNull();
});
