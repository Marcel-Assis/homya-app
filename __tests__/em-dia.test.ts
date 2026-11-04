/* O anel Hábitos do Pessoal conta o hábito "em dia" (Gus 04/11): bateu o alvo, ou está no ritmo para bater até o fim da semana
   ou do mês. A corrida com 5,8 de 10 km na quarta dava "0 de 1 no alvo". */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { emDia, noAlvo } from '../src/dados/regras/habitos/progresso';

const run = { id: 'r', kind: 'run', target: 10, cfg: { mode: 'km' }, status: 'active', created_by: 'eu', created_at: '2026-10-01', private: true } as unknown as Habito;
const ctx = (hoje: string, km: [string, number][]) =>
  ({
    eu: 'eu',
    hoje,
    agora: new Date(hoje + 'T12:00:00'),
    habitos: [run],
    entradas: km.map(([d, v], i) => ({ id: String(i), goal_id: 'r', user_id: 'eu', on_day: d, amount: v, note: null, created_at: d })),
    conclusoes: [],
    idas: [],
    membros: [{ user_id: 'eu' }],
    tarefas: [],
  }) as unknown as Ctx;

test('a corrida com 5,8 de 10 km na quarta está em dia, mas não no alvo', () => {
  const c = ctx('2026-11-04', [['2026-11-03', 5.8]]);
  expect(noAlvo(run, c)).toBe(false);
  expect(emDia(run, c)).toBe(true);
});

test('na segunda, sem nada ainda, está em dia (hoje ainda dá tempo)', () => {
  expect(emDia(run, ctx('2026-11-02', []))).toBe(true);
});

test('no sábado com 3 km de 10 está atrasada', () => {
  expect(emDia(run, ctx('2026-11-07', [['2026-11-03', 3]]))).toBe(false);
});

test('bateu o alvo: em dia', () => {
  expect(emDia(run, ctx('2026-11-08', [['2026-11-03', 10]]))).toBe(true);
});
