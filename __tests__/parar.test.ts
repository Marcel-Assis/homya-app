/* Parar de…: os dias sem contam do começo ou da última recaída, o recorde é o maior trecho e o que deixou de gastar desconta
   os dias de recaída e o que já foi guardado. O formulário confere o alvo e o valor por dia. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { progresso } from '../src/dados/regras/habitos/progresso';
import { diasSem, economia, recorde } from '../src/dados/regras/habitos/parar';
import { montarHabito } from '../src/dados/regras/habitos/form';

const g = { id: 'q', title: 'Parar de fumar', kind: 'quit', target: 30, created_by: 'eu', created_at: '2026-09-01T10:00:00Z', status: 'active', cfg: { since: '2026-09-12', cost: 15 } } as unknown as Habito;
const ent = (id: string, on_day: string) => ({ id, goal_id: 'q', user_id: 'eu', amount: 1, note: null, on_day, created_at: on_day + 'T10:00:00Z' });
const ctx = (entradas: ReturnType<typeof ent>[], gg = g) => ({ eu: 'eu', hoje: '2026-10-22', entradas, habitos: [gg], membros: [{ user_id: 'eu' }], tarefas: [], conclusoes: [], idas: [] }) as unknown as Ctx;

test('sem recaída, conta desde o dia em que parou', () => {
  const c = ctx([]);
  expect(diasSem(g, c)).toBe(40);
  expect(progresso(g, c).pct).toBe(1);
  expect(economia(g, c)).toEqual({ total: 600, livre: 600 });
});

test('a recaída zera a contagem; o recorde guarda o maior trecho', () => {
  const c = ctx([ent('a', '2026-10-01'), ent('b', '2026-10-10')]);
  expect(diasSem(g, c)).toBe(11);
  expect(recorde(g, c)).toBe(19);
  expect(progresso(g, c).val).toBe('11 dias');
  expect(economia(g, c)?.total).toBe((40 - 2) * 15);
});

test('o que já foi guardado sai do livre', () => {
  const gg = { ...g, cfg: { ...g.cfg, saved: 100 } } as Habito;
  expect(economia(gg, ctx([], gg))).toEqual({ total: 600, livre: 500 });
});

test('o formulário: só seu, com o alvo e o valor por dia', () => {
  const r = montarHabito({ kind: 'quit', title: 'Parar de fumar', qdays: '90', qcost: 'R$ 12,50', qsince: '2026-10-01' }, null, false, '2026-10-22');
  expect('row' in r && r.row).toMatchObject({ kind: 'quit', target: 90, private: true, cfg: { since: '2026-10-01', cost: 12.5 } });
  const e = montarHabito({ kind: 'quit', title: 'X', qdays: '0' }, null, false, '2026-10-22');
  expect('erro' in e && e.erro.campo).toBe('qdays');
});

test('o dia em que parou muda depois de criado; a recaída antes dele fica fora da contagem', () => {
  /* registrou hoje, mas parou faz uns dias (Gus 02/11) */
  const r = montarHabito({ kind: 'quit', title: 'Parar de fumar', qdays: '30', qsince: '2026-10-15' }, g, false, '2026-10-22');
  expect('row' in r && r.row).toMatchObject({ cfg: { since: '2026-10-15' } });
  const sem = montarHabito({ kind: 'quit', title: 'Parar de fumar', qdays: '30' }, g, false, '2026-10-22');
  expect('row' in sem && sem.row).toMatchObject({ cfg: { since: '2026-09-12' } });
  const depois = { ...g, cfg: { since: '2026-10-10', cost: 15 } } as unknown as Habito;
  const c = ctx([ent('a', '2026-10-01')], depois);
  expect(diasSem(depois, c)).toBe(12);
  expect(recorde(depois, c)).toBe(12);
  expect(economia(depois, c)?.total).toBe(12 * 15);
});
