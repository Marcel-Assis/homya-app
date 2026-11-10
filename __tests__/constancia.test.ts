/* A Constância do Pessoal conta o dia em que você fez algo seu: um hábito registrado ou uma tarefa concluída (Gus 10/11: o dia em
   que ele concluiu o Hoje, só com tarefas, não aparecia no calendário). */
import { dadosDaConstancia as dadosDe } from '../src/dados/regras/habitos/constancia';
import type { Ctx, Habito } from '../src/dados/regras/habitos';

const agua = { id: 'a', kind: 'water', status: 'active', created_by: 'eu', private: true } as unknown as Habito;
const ctx = (entradas: [string, string][], feitas: [string, string][]) =>
  ({
    eu: 'eu',
    hoje: '2026-11-10',
    agora: new Date('2026-11-10T12:00:00'),
    habitos: [agua],
    entradas: entradas.map(([u, d], i) => ({ id: 'e' + i, goal_id: 'a', user_id: u, on_day: d, amount: 1, note: null, created_at: d })),
    conclusoes: feitas.map(([u, d], i) => ({ id: 'c' + i, task_id: 't', title: 'Lixo', user_id: u, completed_at: d + 'T15:00:00' })),
    idas: [],
    membros: [{ user_id: 'eu' }],
    tarefas: [],
  }) as unknown as Ctx;

test('o dia só com tarefas concluídas conta na Constância e na sequência', () => {
  const D = dadosDe([agua], ctx([['eu', '2026-11-08']], [['eu', '2026-11-09'], ['eu', '2026-11-10']]));
  expect(D.feitos('2026-11-09')).toBe(1);
  expect(D.feitos('2026-11-10')).toBe(1);
  expect(D.seq).toBe(3);
});

test('a tarefa e o hábito de outra pessoa não contam', () => {
  const D = dadosDe([agua], ctx([['ela', '2026-11-10']], [['ela', '2026-11-10']]));
  expect(D.feitos('2026-11-10')).toBe(0);
  expect(D.seq).toBe(0);
});
