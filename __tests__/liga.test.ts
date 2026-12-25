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

import { cartaoDaLiga } from '@/dados/regras/ligas';
describe('o cartão da liga na Casa', () => {
  const casa = (pos: number, pts: number, me = false) => ({ pos, id: `c${pos}`, name: me ? 'Sua casa' : `Casa ${pos}`, avatar: null, frame: null, title: null, harmony: null, lg: 2, pts, active: 1, members: 2, me });
  const D = {
    ws: '2026-12-01', ends_at: '2027-01-01T03:00:00Z', league: 2, best: 2, public: true, up: 0, down: 0, mix: null, reached: null,
    rows: [casa(1, 500), casa(2, 434), casa(3, 420, true), casa(4, 398), casa(5, 300)], houses: 12, pts: 150,
  };
  test('a liga, o lugar, a barra e quem passar', () => {
    const c = cartaoDaLiga(D, new Date('2026-12-04T12:00:00Z'));
    expect(c.nome).toBe('Liga Ouro');
    expect(c.lugar).toBe('3º lugar entre 12 casas');
    expect(c.subir?.texto).toBe('45 para subir à Esmeralda');
    expect(c.frase).toBe('Faltam 15 pts para passar a Casa 2. Fecha domingo à noite.');
    expect(c.vizinhas.map(r => r.pos)).toEqual([2, 3, 4]);
  });
  test('em primeiro, lidera; as vizinhas ficam nas três de cima', () => {
    const rows = [casa(1, 500, true), casa(2, 400), casa(3, 300), casa(4, 200)];
    const c = cartaoDaLiga({ ...D, rows, pts: 500 }, new Date('2026-12-31T12:00:00Z'));
    expect(c.frase).toBe('A sua casa lidera a liga. Fecha hoje à noite.');
    expect(c.vizinhas.map(r => r.pos)).toEqual([1, 2, 3]);
  });
  test('sozinha no ranking: sem lista e com o convite a pontuar', () => {
    const c = cartaoDaLiga({ ...D, rows: [casa(1, 10, true)], houses: 1, pts: 10 }, new Date('2026-12-04T12:00:00Z'));
    expect(c.vizinhas).toEqual([]);
    expect(c.lugar).toBe('A casa entra no ranking ao fazer uma tarefa ou pagar uma conta');
  });
});

import { rankingAVista } from '@/dados/regras/ligas';
describe('a página da Liga mostra o ranking igual ao cartão (Gus 08/12)', () => {
  test('a sua casa com 0 pts e as outras pontuando: mostra o ranking', () => {
    expect(rankingAVista(ranking([casa(1, 115), casa(2, 60), casa(3, 0, true)]))).toBe(true);
  });
  test('ninguém pontuou ainda: sem ranking', () => {
    expect(rankingAVista(ranking([casa(1, 0), casa(2, 0, true)]))).toBe(false);
  });
  test('só a sua casa no ranking: sem ranking', () => {
    expect(rankingAVista(ranking([casa(1, 80, true)]))).toBe(false);
  });
});
