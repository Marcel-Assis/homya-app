/* O pedido da liga no fim de semana (js/ranking.js do PWA): zona de queda, ou perto de subir; o Hoje mostra só no domingo */
import { pedidoDaLiga, type CasaNaLiga, type Ranking } from '../src/dados/regras/ligas';

const casa = (pos: number, pts: number, me = false): CasaNaLiga => ({ pos, id: 'c' + pos, name: 'Casa ' + pos, avatar: null, frame: null, title: null, harmony: null, lg: 2, pts, active: 2, members: 2, me });
const D = (rows: CasaNaLiga[], o: Partial<Ranking> = {}): Ranking => ({ ws: '2026-10-19', ends_at: '2026-10-26T03:00:00Z', league: 2, best: 2, public: true, up: 1, down: 1, mix: null, reached: null, rows, houses: rows.length, ...o });
const sab = new Date('2026-10-24T12:00:00'),
  dom = new Date('2026-10-25T12:00:00'),
  qua = new Date('2026-10-21T12:00:00');

test('na zona de queda: quanto falta para sair, e só no domingo vai inteiro no Hoje', () => {
  const r = D([casa(1, 300), casa(2, 200), casa(3, 150, true)]);
  expect(pedidoDaLiga(r, sab)).toEqual({ texto: 'A casa está na zona de queda', sub: 'Faltam 51 pts · fecha amanhã', hoje: false });
  expect(pedidoDaLiga(r, dom)?.hoje).toBe(true);
  expect(pedidoDaLiga(r, qua)).toBeNull();
});

test('perto de subir (até 60 pts): pede; longe, na subida ou fora das ligas, nada', () => {
  expect(pedidoDaLiga(D([casa(1, 240), casa(2, 200, true), casa(3, 100)]), dom)).toEqual({ texto: 'Mais 41 pts e a casa sobe para a Liga Esmeralda', sub: 'A liga fecha hoje à noite', hoje: true });
  expect(pedidoDaLiga(D([casa(1, 400), casa(2, 200, true), casa(3, 100)]), dom)).toBeNull();
  expect(pedidoDaLiga(D([casa(1, 240, true), casa(2, 200), casa(3, 100)]), dom)).toBeNull();
  expect(pedidoDaLiga(D([casa(1, 240), casa(2, 200, true), casa(3, 100)], { public: false }), dom)).toBeNull();
  expect(pedidoDaLiga(D([casa(1, 240), casa(2, 200, true)]), dom)).toBeNull();
});
