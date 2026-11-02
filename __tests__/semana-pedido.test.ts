/* "Como foi sua semana?": o pedido pergunta a semana que acabou (na segunda, a anterior), e só sai quando a nota cai nela.
   A página Sua semana abre nessa semana (useSemanaParaMarcar); antes abria na que começou e o pedido ficava no sino (Gus, 02/11) */
import { inicio, type Ctx } from '../src/dados/regras/habitos';
import { pedidoDaSemana, semanaDeMarcar } from '../src/dados/regras/habitos/mes';

const c = (hoje: string) => ({ eu: 'eu', hoje, conclusoes: [] }) as unknown as Ctx;
const nota = (week: string) => ({ user_id: 'eu', week, rating: 1, tags: [] });

test('na segunda, o pedido pergunta a semana que acabou, não a que começou', () => {
  const hoje = '2026-11-02'; // segunda
  const p = pedidoDaSemana(c(hoje), [], 0, []);
  expect(p?.w).toBe('2026-10-26');
  expect(p?.w).toBe(semanaDeMarcar(0, hoje));
  expect(inicio('week', hoje)).toBe('2026-11-02');
});

test('a nota na semana que começou não tira o pedido; na semana perguntada, tira', () => {
  const hoje = '2026-11-02';
  expect(pedidoDaSemana(c(hoje), [nota('2026-11-02')], 0, [])).not.toBeNull();
  expect(pedidoDaSemana(c(hoje), [nota('2026-10-26')], 0, [])).toBeNull();
});
