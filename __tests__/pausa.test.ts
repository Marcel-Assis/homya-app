/* Pausar por uns dias: a mesma conta de set_away (v140). A pausa de agora fecha ontem (ou some, se começou hoje) e a nova começa hoje. */
import { novaPausa, pausaDeAgora } from '../src/dados/regras/pontos';

test('pausar começa hoje e vale até a data', () => {
  const L = novaPausa([], '2026-10-22', '2026-10-28');
  expect(L).toEqual([['2026-10-22', '2026-10-28']]);
  expect(pausaDeAgora(L, '2026-10-25')).toEqual(['2026-10-22', '2026-10-28']);
  expect(pausaDeAgora(L, '2026-10-29')).toBeNull();
});

test('voltar agora fecha a pausa ontem; a que começou hoje some', () => {
  expect(novaPausa([['2026-10-20', '2026-10-28']], '2026-10-22', null)).toEqual([['2026-10-20', '2026-10-21']]);
  expect(novaPausa([['2026-10-22', '2026-10-28']], '2026-10-22', null)).toEqual([]);
  expect(novaPausa([['2026-09-01', '2026-09-05']], '2026-10-22', null)).toEqual([['2026-09-01', '2026-09-05']]);
});
