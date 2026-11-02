/* Os bugs do treino da usuária (02/11): o "Registrar treino" da tarefa, as tarefas da agenda que mudam juntas, o exercício anotado
   fora do dia, a semanal da agenda que aparece como "Toda semana" e as tarefas que saem com o hábito. */
import { irmasNaAgenda } from '../src/dados/regras/habitos/agenda';
import { tarefasDoHabito, type Ctx, type Habito } from '../src/dados/regras/habitos/base';
import { tarefasDoRegistro } from '../src/dados/regras/habitos/tarefas';
import { treinou } from '../src/dados/regras/habitos/treino';
import { colunasDe, formDe } from '../src/dados/regras/tarefas';
import type { Tarefa } from '../src/dados/regras/hoje';

const plan = [
  { id: 'k', n: 'Karatê', ex: [], wd: [1, 3] },
  { id: 's', n: 'Superiores', ex: ['sup', 'rem'], wd: [4] },
];
const treino = { id: 'g', kind: 'gym', title: 'Treino', status: 'active', private: true, created_by: 'eu', created_at: '2026-10-09T12:55:18Z', cfg: { plan, ex: [] } } as unknown as Habito;
const T = (id: string, title: string, due_date: string, o: Partial<Tarefa> = {}): Tarefa =>
  ({ id, household_id: 'c', title, due_date, due_time: null, status: 'open', assigned_to: null, private: true, recurrence_days: 7, created_by: 'eu', created_at: '2026-10-28T00:00:00Z', ...o }) as Tarefa;
const ctx = (o: Partial<Ctx>): Ctx => ({ eu: 'eu', hoje: '2026-11-02', entradas: [], conclusoes: [], idas: [], membros: [], tarefas: [], habitos: [treino], agora: new Date(), ...o }) as Ctx;

test('mudar uma tarefa da agenda leva junto as outras vezes dela (e só elas)', () => {
  const seg = T('a', 'Treino de karatê', '2026-11-02'),
    qua = T('b', 'Treino de karatê', '2026-11-04'),
    sup = T('c', 'Treino de superiores', '2026-11-05'),
    deOutro = T('d', 'Treino de karatê', '2026-11-04', { created_by: 'ana' });
  const L = [seg, qua, sup, deOutro];
  expect(irmasNaAgenda(seg, L, [treino], 'eu').map(t => t.id)).toEqual(['b']);
  /* tarefa solta com o mesmo jeito, sem hábito: nada muda junto */
  expect(irmasNaAgenda(T('x', 'Lavar o carro', '2026-11-02'), [T('y', 'Lavar o carro', '2026-11-09')], [treino], 'eu')).toEqual([]);
});

test('o exercício de superiores anotado na segunda (dia do karatê) não conclui o karatê', () => {
  expect(tarefasDoRegistro(treino, { note: 'sup|3|10' }, '2026-11-02')).toEqual(['Treino de superiores']);
  expect(tarefasDoRegistro(treino, { note: '@k' }, '2026-11-02')).toEqual(['Treino de karatê']);
});

test('o treino único (sem treinos) conta como feito depois de anotar um exercício', () => {
  const unico = { ...treino, cfg: { ex: [{ id: 'sup', n: 'Supino' }] } } as unknown as Habito;
  const e = { id: 'e', goal_id: 'g', user_id: 'eu', on_day: '2026-11-02', amount: 40, note: 'sup|3|10', info: null };
  const c = ctx({ entradas: [e] as Ctx['entradas'], habitos: [unico] });
  expect(treinou(unico, c, { id: 'all', n: 'Treino', wd: [], ex: ['sup'] }, '2026-11-02')).toBe(true);
});

test('a semanal da agenda (sem regra) abre como "Toda semana" e fechar sem mudar não grava nada', () => {
  const t = T('a', 'Treino de superiores', '2026-11-05');
  const f = formDe(t, '2026-11-02');
  expect(f.repete).toBe('w');
  const c = colunasDe(f, null);
  expect([c.recurrence_days, c.opts, c.due_date]).toEqual([7, null, '2026-11-05']);
});

test('excluir o hábito leva as tarefas da agenda, mesmo com o nome já usado antes dele, e mesmo mudadas para a casa', () => {
  const velha = { title: 'Treino de karatê', completed_at: '2026-10-01T10:00:00Z' };
  const casa = T('a', 'Treino de karatê', '2026-11-02', { private: false, assigned_to: 'eu' });
  const solta = T('b', 'Treino de karatê', '2026-11-03', { recurrence_days: null }); // num dia fora da agenda e feita antes do hábito: fica
  const c = ctx({ tarefas: [casa, solta], conclusoes: [velha] as Ctx['conclusoes'] });
  expect(tarefasDoHabito(treino, c).map(t => t.id)).toEqual(['a']);
});
