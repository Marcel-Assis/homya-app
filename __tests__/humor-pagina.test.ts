/* Humor: o que mais pesou nos últimos 30 dias, com a média do humor nesses dias */
import '../src/dados/regras/habitos';
import { type Ctx, type Habito } from '../src/dados/regras/habitos';
import { oQuePesa } from '../src/dados/regras/habitos/humor';

const g = { id: 'm', kind: 'mood', title: 'Humor', target: 7, created_by: 'eu', status: 'active', created_at: '2026-09-01T10:00:00Z' } as unknown as Habito;
const e = (on_day: string, amount: number, note: string | null) => ({ id: on_day, goal_id: 'm', user_id: 'eu', amount, note, on_day, created_at: on_day + 'T20:00:00Z' });
const c = { eu: 'eu', hoje: '2026-10-25', habitos: [], entradas: [e('2026-10-24', 2, 'Trabalho,Sono'), e('2026-10-23', 4, 'Trabalho'), e('2026-10-20', 5, 'Amigos'), e('2026-09-01', 1, 'Trabalho')], conclusoes: [], membros: [] } as unknown as Ctx;

test('conta cada coisa que pesou e a média do humor nesses dias, só dos últimos 30', () => {
  expect(oQuePesa(g, c)).toEqual([
    { k: 'Trabalho', n: 2, m: 3 },
    { k: 'Sono', n: 1, m: 2 },
    { k: 'Amigos', n: 1, m: 5 },
  ]);
});
