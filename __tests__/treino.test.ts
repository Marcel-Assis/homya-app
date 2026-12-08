/* Treino série a série (gymRows e gymRowsRead do PWA): as linhas vêm da última vez, o lido confere peso e repetições,
   o recorde ignora o registro que está sendo mudado e a evolução segue o maior peso de cada dia. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { lerNumero } from '../src/dados/regras/habitos';
import { evolucao, lerSeries, linhasDoExercicio, previstoDe, recordeDe, relogio, textoPrevisto, todosDoTreino, ultimaVez } from '../src/dados/regras/habitos/treino';

const g = { id: 't', title: 'Treino', kind: 'gym', target: 3, created_by: 'eu', created_at: '2026-10-01T10:00:00Z', status: 'active', cfg: { ex: [{ id: 'sup', n: 'Supino' }] } } as unknown as Habito;
const ent = (id: string, on_day: string, s: [number, number][], p?: number[]) => ({
  id,
  goal_id: 't',
  user_id: 'eu',
  amount: Math.max(...s.map(y => y[0])),
  note: `sup|${s.length}|${s[0][1]}`,
  on_day,
  created_at: on_day + 'T10:00:00Z',
  info: { s, p: p || s.map(y => y[1]) },
});
const ctx = (entradas: ReturnType<typeof ent>[]) => ({ eu: 'eu', hoje: '2026-10-22', entradas, habitos: [g], membros: [{ user_id: 'eu' }], tarefas: [], conclusoes: [], idas: [] }) as unknown as Ctx;

test('as linhas vêm preenchidas com a última vez; sem nada, 3 séries de 10', () => {
  expect(linhasDoExercicio(null, null)).toEqual(Array.from({ length: 3 }, () => ({ kg: '', r: '10', p: 10, feita: false })));
  const c = ctx([ent('a', '2026-10-20', [[40, 10], [42.5, 8]])]);
  const L = linhasDoExercicio(ultimaVez(g, c, 'sup', c.hoje), null);
  expect(L.map(y => [y.kg, y.r, y.feita])).toEqual([['40', '10', false], ['42,5', '8', false]]);
});

test('séries previstas (4x10 no plano): o número de séries e as repetições alvo vêm delas; o peso, da última vez', () => {
  const gp = { ...g, cfg: { ...g.cfg, sr: { sup: [4, 12] } } } as unknown as Habito;
  expect(previstoDe(gp, 'sup')).toEqual([4, 12]);
  expect(previstoDe(g, 'sup')).toBeNull();
  expect(textoPrevisto([4, 12])).toBe('4×12');
  expect(linhasDoExercicio(null, null, [4, 12]).map(y => [y.kg, y.r, y.p])).toEqual(Array.from({ length: 4 }, () => ['', '12', 12]));
  const c = ctx([ent('a', '2026-10-20', [[40, 10], [42.5, 8]])]);
  const L = linhasDoExercicio(ultimaVez(gp, c, 'sup', c.hoje), null, previstoDe(gp, 'sup'));
  expect(L.map(y => [y.kg, y.r, y.p])).toEqual([['40', '12', 12], ['42,5', '12', 12], ['42,5', '12', 12], ['42,5', '12', 12]]);
});

test('o que já foi anotado hoje volta marcado', () => {
  const c = ctx([ent('a', '2026-10-22', [[40, 10]], [10, 10, 10])]);
  const hj = todosDoTreino(g, c)[0];
  expect(linhasDoExercicio(null, hj).map(y => y.feita)).toEqual([true, false, false]);
});

test('lê as séries e aponta a linha com erro', () => {
  const L = [
    { kg: '40', r: '10', p: 10, feita: true },
    { kg: '', r: '8', p: 10, feita: false },
  ];
  expect(lerSeries(L, lerNumero)).toEqual({ s: [[40, 10], [0, 8]] });
  expect(lerSeries(L, lerNumero, y => y.feita)).toEqual({ s: [[40, 10]] });
  expect(lerSeries([{ kg: '40', r: '', p: 10, feita: false }], lerNumero)).toMatchObject({ i: 0, campo: 'r' });
});

test('recorde e evolução', () => {
  const c = ctx([ent('a', '2026-10-15', [[40, 10]]), ent('b', '2026-10-20', [[45, 8]]), ent('c', '2026-10-22', [[50, 6]])]);
  expect(recordeDe(g, c, 'sup')).toBe(50);
  expect(recordeDe(g, c, 'sup', 'c')).toBe(45);
  expect(evolucao(g, c, 'sup').pontos.map(x => x.v)).toEqual([40, 45, 50]);
  expect(relogio(65)).toBe('1:05');
});
