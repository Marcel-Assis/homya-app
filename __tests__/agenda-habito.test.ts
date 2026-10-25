/* A agenda dos hábitos prontos em Tarefas (kitAgenda do PWA): cria, renomeia e apaga as tarefas dos dias do plano. */
import { agendaEmTarefas, itensDaAgenda, planoDaAgenda } from '../src/dados/regras/habitos/agenda';
import type { Tarefa } from '../src/dados/regras/hoje';

const gym = (plan: { id: string; n: string; wd: number[] }[]) => ({ kind: 'gym', title: 'Treino', cfg: { plan, ex: [] } });
const T = (id: string, title: string, due_date: string): Tarefa => ({ id, household_id: 'c', title, due_date, due_time: null, status: 'open', assigned_to: null, private: true, recurrence_days: 7, created_by: 'eu' });
const hoje = '2026-10-25'; // domingo

test('o treino com dias vira uma tarefa por dia, a partir do próximo', () => {
  const novos = itensDaAgenda(gym([{ id: 'a', n: 'Pernas', wd: [2, 5] }, { id: 'b', n: 'Superiores', wd: [] }]));
  expect(novos).toEqual([{ k: 'a', t: 'Treino de pernas', wd: [2, 5], at: null }]);
  const P = planoDaAgenda(novos, [], [], 'eu', hoje);
  expect(P.entra.map(x => [x.title, x.due_date, x.recurrence_days, x.private])).toEqual([
    ['Treino de pernas', '2026-10-27', 7, true],
    ['Treino de pernas', '2026-10-30', 7, true],
  ]);
});

test('editar: dia tirado apaga, nome novo renomeia, o que já existe não duplica', () => {
  const antigos = itensDaAgenda(gym([{ id: 'a', n: 'Pernas', wd: [2, 5] }]));
  const tarefas = [T('t2', 'Treino de pernas', '2026-10-27'), T('t5', 'Treino de pernas', '2026-10-30')];
  expect(agendaEmTarefas(antigos, tarefas, 'eu')).toBe(true);
  const P = planoDaAgenda(itensDaAgenda(gym([{ id: 'a', n: 'Pernas e glúteo', wd: [2] }])), antigos, tarefas, 'eu', hoje);
  expect(P.sai).toEqual(['t5']);
  expect(P.muda).toEqual([['t2', { title: 'Treino de pernas e glúteo' }]]);
  expect(P.entra).toEqual([]);
  expect(planoDaAgenda([], antigos, tarefas, 'eu', hoje).sai).toEqual(['t2', 't5']);
});

test('corrida, luta e as matérias do estudo com dias', () => {
  expect(itensDaAgenda({ kind: 'run', title: 'Corrida', cfg: { wd: [1, 3] } })[0].t).toBe('Correr');
  expect(itensDaAgenda({ kind: 'fight', title: 'Jiu-jítsu', cfg: { wd: [4] } })[0].t).toBe('Jiu-jítsu');
  expect(itensDaAgenda({ kind: 'study', title: 'Estudo', cfg: { subj: [{ id: 's', n: 'Inglês', wd: [1] }, { id: 'x', n: 'Livre' }] } }).map(x => x.t)).toEqual(['Estudar Inglês']);
  expect(itensDaAgenda({ kind: 'study', title: 'Estudo', cfg: { mode: 'cycle', subj: [{ id: 's', n: 'Inglês', wd: [1] }] } }).map(x => [x.t, x.wd.length])).toEqual([['Ciclo de estudos', 7]]);
});
