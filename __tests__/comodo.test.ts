/* A página do cômodo: o feito ali (o mês atual no Grátis), a última vez de cada tarefa, quem cuida e o mais esquecido */
import { INFO_VAZIA, type CtxCasa, type Feita } from '../src/dados/regras/casa';
import { divisaoDoComodo, feitasDoComodo, maisEsquecido, ultimaDaTarefa } from '../src/dados/regras/comodo';

const hoje = '2026-10-25';
const membros = [
  { user_id: 'eu', display_name: 'Gus', avatar: null, role: 'adult' },
  { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult' },
];
const t = (id: string, c: string, o = {}) => ({ id, household_id: 'c', title: id, due_date: hoje, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: 7, opts: { c }, ...o });
const f = (id: string, task: string, user_id: string, dia: string, o = {}): Feita => ({ id, task_id: task, title: task, user_id, completed_at: `${dia}T15:00:00Z`, on_time: true, private: false, ...o });
const ctx = (o: Partial<CtxCasa> = {}): CtxCasa => ({ eu: 'eu', hoje, agora: new Date(hoje + 'T12:00:00'), info: INFO_VAZIA, membros, tarefas: [], conclusoes: [], metas: {}, votos: [], ...o });

const C = ctx({
  tarefas: [t('louca', 'cozinha'), t('fogao', 'cozinha'), t('box', 'banheiro'), t('regar', 'varanda')],
  conclusoes: [f('1', 'louca', 'eu', '2026-10-24'), f('2', 'louca', 'ma', '2026-10-20'), f('3', 'fogao', 'ma', '2026-09-28'), f('4', 'box', 'eu', '2026-10-10'), f('5', 'louca', 'eu', '2026-10-22', { private: true })],
});

test('o feito no cômodo, o mais novo primeiro; o Grátis vê o mês atual e conta o de antes', () => {
  expect(feitasDoComodo(C, 'cozinha').lista.map(x => x.id)).toEqual(['1', '2', '3']);
  const G = feitasDoComodo(C, 'cozinha', '2026-10-01');
  expect([G.lista.map(x => x.id), G.antes]).toEqual([['1', '2'], 1]);
});

test('a última vez da tarefa: quem fez e há quantos dias', () => {
  expect(ultimaDaTarefa(C, { id: 'louca', title: 'louca' })).toEqual({ quem: 'eu', n: 1 });
  expect(ultimaDaTarefa(C, { id: 'regar', title: 'regar' })).toBeNull();
});

test('quem cuida: a parte de cada um, do maior para o menor', () => {
  expect(divisaoDoComodo(feitasDoComodo(C, 'cozinha').lista, membros).map(x => [x.m, x.n, Math.round(x.p * 100)])).toEqual([
    ['ma', 2, 67],
    ['eu', 1, 33],
  ]);
});

test('o mais esquecido: o cômodo com tarefa que nunca foi cuidado vem antes do que está há mais tempo', () => {
  expect(maisEsquecido(C)).toMatchObject({ r: { id: 'varanda' }, n: null });
  expect(maisEsquecido(ctx({ ...C, tarefas: C.tarefas.filter(x => x.id !== 'regar') }))).toMatchObject({ r: { id: 'banheiro' }, n: 15 });
});

test('o mais esquecido vê a tarefa de mais de um cômodo (opts.cs), como a página do cômodo', () => {
  const tarefas = [...C.tarefas.filter(x => x.id !== 'regar'), t('plantas', 'sala', { opts: { cs: ['sala', 'varanda'] } })];
  expect(maisEsquecido(ctx({ ...C, tarefas }))).toMatchObject({ r: { id: 'sala' }, n: null });
});

