/* Sono: as noites da semana, a dívida de sono, a regularidade do deitar e a média de cada dia */
import '../src/dados/regras/habitos';
import { type Ctx, type Habito } from '../src/dados/regras/habitos';
import { dividaDeSono, mediaPorDiaDaSemana, noite, noitesDaSemana, variacaoDoDeitar } from '../src/dados/regras/habitos/sono';

const g = { id: 's', kind: 'sleep', title: 'Sono', target: 8, created_by: 'eu', status: 'active', created_at: '2026-09-01T10:00:00Z', sleep: { mode: 'hours', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6] } } as unknown as Habito;
const e = (on_day: string, amount: number, note: string) => ({ id: on_day, goal_id: 's', user_id: 'eu', amount, note, on_day, created_at: on_day + 'T08:00:00Z' });
// hoje é domingo, 25/10: a semana começa na segunda, 19/10
const ctx = (entradas: object[]) => ({ eu: 'eu', hoje: '2026-10-25', agora: new Date('2026-10-25T09:00:00'), habitos: [], entradas, conclusoes: [], membros: [{ user_id: 'eu' }] }) as unknown as Ctx;
const E = [e('2026-10-19', 8, '23:00|07:00'), e('2026-10-20', 6.5, '00:20|07:00'), e('2026-10-22', 7, '23:40|07:00'), e('2026-10-25', 9, '22:40|07:00')];

test('as noites da semana, da mais nova para a mais velha, com os dias sem noite', () => {
  const L = noitesDaSemana(g, ctx(E));
  expect(L.map(x => x.dia)).toEqual(['2026-10-25', '2026-10-24', '2026-10-23', '2026-10-22', '2026-10-21', '2026-10-20', '2026-10-19']);
  expect(L.filter(x => x.n).length).toBe(4);
});

test('a dívida soma só o que faltou; a regularidade mede quanto o deitar varia', () => {
  expect(dividaDeSono(g, ctx(E))).toBe(2.5);
  const ns = E.map(noite);
  // atrasos: 0, 80, 40, -20 → média 25; desvios 25, 55, 15, 45 → 35
  expect(variacaoDoDeitar(g, ns)).toEqual({ min: 35, deitar: '23:25' });
  expect(variacaoDoDeitar(g, ns.slice(0, 2))).toBeNull();
  const d = mediaPorDiaDaSemana(ns);
  expect(d[0]).toMatchObject({ nome: 'Segunda', h: 8 });
  expect(d[6]).toMatchObject({ nome: 'Domingo', h: 9 });
  expect(d[3].h).toBe(7);
  expect(d[4].h).toBeNull();
});
