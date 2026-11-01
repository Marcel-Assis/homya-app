/* Ligas mais presentes e anúncios do Grátis (Gus, 01/11): a casa para passar, o resultado da semana, a cor de cada brasão,
   onde o anúncio aparece e para quem. */
import { lugarDaRota, mostraAnuncio } from '../src/dados/regras/anuncios';
import { corDaLiga, resultadoDaSemana, resumoDaCasa, rival, type CasaNaLiga, type Ranking } from '../src/dados/regras/ligas';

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

describe('o resultado da semana', () => {
  test('subiu, caiu ou ficou', () => {
    expect(resultadoDaSemana(2, 3, 2)?.tipo).toBe('subiu');
    expect(resultadoDaSemana(3, 2, 7)?.tipo).toBe('caiu');
    expect(resultadoDaSemana(2, 2, 4)?.tipo).toBe('ficou');
  });
  test('sem a semana de antes no aparelho, nada', () => {
    expect(resultadoDaSemana(null, 2, null)).toBeNull();
  });
});

test('cada liga com a sua cor, da Bronze à Lenda', () => {
  expect(corDaLiga(0)).toBe('liga-0');
  expect(corDaLiga(9)).toBe('liga-9');
  expect(corDaLiga(12)).toBe('liga-9');
});

describe('anúncios', () => {
  const base = { plano: 'free' as const, flag: true, web: false, dependente: false, diasDeUso: 10 };
  test('só no Grátis, com a chave, no celular, para responsável e depois de 7 dias', () => {
    expect(mostraAnuncio(base)).toBe(true);
    expect(mostraAnuncio({ ...base, plano: 'plus' })).toBe(false);
    expect(mostraAnuncio({ ...base, flag: false })).toBe(false);
    expect(mostraAnuncio({ ...base, web: true })).toBe(false);
    expect(mostraAnuncio({ ...base, dependente: true })).toBe(false);
    expect(mostraAnuncio({ ...base, diasDeUso: 3 })).toBe(false);
  });
  test('em toda seção e página, menos ajustes, Plus e Mercado', () => {
    expect(lugarDaRota('index')).toBe('hoje');
    expect(lugarDaRota('compras/lista/[k]')).toBe('compras');
    expect(lugarDaRota('conta/[id]')).toBe('dinheiro');
    expect(lugarDaRota('casa/pontos')).toBe('casa');
    expect(lugarDaRota('habito/[id]/index')).toBe('metas');
    expect(lugarDaRota('eu')).toBe('metas');
    for (const r of ['voce', 'eu/ajustes/index', 'eu/plus', 'eu/perfil/index', 'hoje/editar', 'mercado']) expect(lugarDaRota(r)).toBeNull();
  });
});

describe('o cartão da casa (Gus, 01/11)', () => {
  test('com a liga: o nome da liga, a posição e os pts', () => {
    expect(resumoDaCasa(ranking([casa(1, 312), casa(2, 268, true), casa(3, 256)]), { liga: true, titulo: '', pessoas: 2 })).toMatch(/^Liga .+ · 2º · 268 pts$/);
  });
  test('sem liga: o título da casa ou quantas pessoas', () => {
    const D = ranking([casa(1, 312), casa(2, 268, true), casa(3, 256)]);
    expect(resumoDaCasa(D, { liga: false, titulo: 'Casa organizada', pessoas: 2 })).toBe('Casa organizada');
    expect(resumoDaCasa(null, { liga: true, titulo: '', pessoas: 1 })).toBe('1 pessoa');
    expect(resumoDaCasa(ranking([casa(1, 312, true)]), { liga: true, titulo: '', pessoas: 3 })).toBe('3 pessoas');
  });
});
