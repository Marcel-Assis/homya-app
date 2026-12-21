/* O pedido da liga no fim do mês: perto da próxima liga nos 3 últimos dias; o Hoje mostra inteiro só no último */
import { pedidoDaLiga, type CasaNaLiga, type Ranking } from '../src/dados/regras/ligas';

const casa = (pos: number, pts: number, me = false): CasaNaLiga => ({ pos, id: 'c' + pos, name: 'Casa ' + pos, avatar: null, frame: null, title: null, harmony: null, lg: 2, pts, active: 2, members: 2, me });
const D = (pts: number, o: Partial<Ranking> = {}): Ranking => ({
  ws: '2026-10-01',
  ends_at: '2026-11-01T03:00:00Z',
  league: 2,
  best: 2,
  public: true,
  up: 0,
  down: 0,
  mix: null,
  reached: null,
  rows: [casa(1, pts, true)],
  houses: 1,
  pts,
  marks: [0, 40, 100, 180, 280, 400, 540, 700, 850, 1000], // as do mês, para as contas abaixo
  ...o,
});
const ultimo = new Date('2026-10-31T12:00:00-03:00'),
  penultimo = new Date('2026-10-30T12:00:00-03:00'),
  antes = new Date('2026-10-28T12:00:00-03:00');

test('perto da próxima liga: o sino nos 3 últimos dias, o Hoje só no último', () => {
  expect(pedidoDaLiga(D(150), penultimo)).toEqual({ texto: 'Mais 30 pts e a casa chega à Liga Esmeralda', sub: 'A semana fecha amanhã à noite', hoje: false });
  expect(pedidoDaLiga(D(150), ultimo)).toEqual({ texto: 'Mais 30 pts e a casa chega à Liga Esmeralda', sub: 'A semana fecha hoje à noite', hoje: true });
  expect(pedidoDaLiga(D(150), antes)).toBeNull();
});

test('longe da próxima liga, na Lenda ou sem pontos, nada', () => {
  expect(pedidoDaLiga(D(101), ultimo)).toBeNull();
  expect(pedidoDaLiga(D(1100, { league: 9 }), ultimo)).toBeNull();
  expect(pedidoDaLiga(D(0, { league: 0 }), ultimo)).toBeNull();
  expect(pedidoDaLiga(null, ultimo)).toBeNull();
});
