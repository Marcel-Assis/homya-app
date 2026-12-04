/* Ligas mais presentes e anúncios do Grátis (Gus, 01/11): a casa para passar, a cor de cada brasão,
   onde o anúncio aparece e para quem. */
import { corDaLiga, rival, type CasaNaLiga, type Ranking } from '../src/dados/regras/ligas';

const casa = (pos: number, pts: number, me = false): CasaNaLiga => ({ pos, id: 'c' + pos, name: `Casa ${pos}`, avatar: null, frame: null, title: null, harmony: null, lg: 2, pts, active: 2, members: 2, me });
const ranking = (rows: CasaNaLiga[]): Ranking => ({ ws: '2026-10-26', ends_at: '2026-11-02T03:00:00Z', league: 2, best: 2, public: true, up: 2, down: 2, mix: null, reached: null, rows, houses: rows.length });

describe('a casa para passar', () => {
  test('a de cima, com o que falta para passar (um ponto a mais)', () => {
    const R = rival(ranking([casa(1, 312), casa(2, 268), casa(3, 256, true), casa(4, 231)]));
    expect(R?.casa.name).toBe('Casa 2');
    expect(R?.falta).toBe(13);
  });
  test('em 1º lugar, nenhuma', () => {
    expect(rival(ranking([casa(1, 312, true), casa(2, 268), casa(3, 256)]))).toBeNull();
  });
});

test('cada liga com a sua cor, da Bronze à Lenda', () => {
  expect(corDaLiga(0)).toBe('liga-0');
  expect(corDaLiga(9)).toBe('liga-9');
  expect(corDaLiga(12)).toBe('liga-9');
});
