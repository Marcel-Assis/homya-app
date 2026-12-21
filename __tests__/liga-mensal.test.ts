/* A liga (Gus, 01/11; semanal desde a v236, DEC-M-207: as contas aqui usam as marcas do mês em M, as da semana em MARCAS): a liga sai da média de pontos por morador no mês, vale desde o primeiro dia e sem outras casas,
   e recomeça no Bronze no dia 1 (house_ranking e close_house_month, v169) */
import { comMinhaCasa, dicaDaLiga, fraseDaLiga, ligaLigada, MARCAS, paraSubir, textoDoMes, trilha, zonas, type CasaNaLiga, type Ranking } from '../src/dados/regras/ligas';

const M = [0, 40, 100, 180, 280, 400, 540, 700, 850, 1000];
const casa = (pos: number, pts: number, me = false): CasaNaLiga => ({ pos, id: 'c' + pos, name: `Casa ${pos}`, avatar: null, frame: null, title: null, harmony: null, lg: 2, pts, active: 2, members: 2, me });
const R = (o: Partial<Ranking> = {}): Ranking => ({
  ws: '2026-11-01',
  ends_at: '2026-12-01T03:00:00Z',
  league: 2,
  best: 2,
  public: true,
  up: 0,
  down: 0,
  mix: null,
  reached: { 1: '2026-11-03', 2: '2026-11-06' },
  rows: [casa(1, 150), casa(2, 120, true), casa(3, 101)],
  houses: 3,
  pts: 120,
  marks: M,
  since: '2026-11-06',
  ...o,
});

test('liga desde o começo: com o placar ligado, mesmo sem tarefa feita e morando sozinho(a)', () => {
  expect(ligaLigada({ jogo: true, flagRanking: true })).toBe(true);
  expect(ligaLigada({ jogo: false, flagRanking: true })).toBe(false);
  expect(ligaLigada({ jogo: true, flagRanking: false })).toBe(false);
});

test('a Lenda cabe numa semana: 250 pts por morador, uns 36 por dia', () => {
  expect(MARCAS).toHaveLength(10);
  expect(MARCAS[9]).toBe(250);
  expect(MARCAS[9] / 7).toBeLessThan(36);
  expect(MARCAS.every((m, i) => !i || m > MARCAS[i - 1])).toBe(true);
});

test('quanto falta para a próxima liga', () => {
  expect(paraSubir(R())).toEqual({ prox: 3, marca: 180, falta: 60 });
  expect(paraSubir(R({ league: 9, pts: 1200 }))).toBeNull();
});

test('a frase do cartão: a posição só com outras casas, e o topo na Lenda', () => {
  expect(fraseDaLiga(R()).texto).toBe('2º · +60 pts para a Esmeralda');
  expect(fraseDaLiga(R({ rows: [casa(1, 120, true)], houses: 1 })).texto).toBe('+60 pts para a Esmeralda');
  expect(fraseDaLiga(R({ public: false })).texto).toBe('+60 pts para a Esmeralda');
  expect(fraseDaLiga(R({ league: 0, pts: 0, rows: [casa(1, 0, true)] })).texto).toBe('Faça uma tarefa ou pague uma conta para pontuar');
  expect(fraseDaLiga(R({ league: 9, pts: 1100 })).estado).toBe('feito');
  expect(fraseDaLiga(null).texto).toBe('Carregando a liga…');
});

test('a dica fala da marca e do reset', () => {
  expect(dicaDaLiga(R())).toBe('A casa tem 120 pts por morador nesta semana. Mais 60 e ela chega à Esmeralda.');
  expect(dicaDaLiga(R({ league: 0, pts: 0 }))).toBe('Tarefa, conta paga, compra e hábito dão pontos. Com 40 pts por morador nesta semana, a casa chega à Prata.');
  expect(dicaDaLiga(R({ league: 9, pts: 1000 }))).toBe('A sua casa chegou à Lenda, o topo.');
});

test('as casas da liga numa lista só, sem zona de queda', () => {
  const z = zonas(R());
  expect(z).toHaveLength(1);
  expect(z[0].texto).toBe('Ranking da semana · 3 casas');
  expect(z[0].casas.map(r => r.pos)).toEqual([1, 2, 3]);
});

test('(Gus, 02/11) um ranking só: casas de ligas diferentes na mesma lista; longo, o topo e a vizinhança', () => {
  const lg = (p: number) => (p <= 2 ? 5 : p <= 6 ? 3 : 1);
  const rows = Array.from({ length: 14 }, (_, i) => ({ ...casa(i + 1, 500 - i * 30, i + 1 === 10), lg: lg(i + 1) }));
  const D = R({ rows, houses: 14 });
  expect(zonas(D)[0].casas.map(r => r.lg)).toEqual(rows.map(r => r.lg));
  const z = zonas(D, true);
  expect(z.map(x => x.k)).toEqual(['topo', 'perto']);
  expect(z[0].texto).toBe('Ranking da semana · 14 casas');
  expect(z[0].casas.map(r => r.pos)).toEqual([1, 2, 3]);
  expect(z[1].casas.map(r => r.pos)).toEqual([8, 9, 10, 11, 12]);
  // a sua casa no topo: um grupo só, até 2 abaixo dela (no mínimo 7)
  const alto = R({ rows: rows.map(r => ({ ...r, me: r.pos === 4 })), houses: 14 });
  expect(zonas(alto, true).map(x => [x.k, x.casas.length])).toEqual([['todas', 7]]);
});

test('a trilha: as ligas do mês com a marca de cada uma', () => {
  const t = trilha(R(), d => d.slice(8) + '/' + d.slice(5, 7));
  expect(t.map(x => `${x.nome}:${x.estado}:${x.sub}`).slice(-4)).toEqual([
    'Esmeralda:bloqueada:Próxima: 180 pts por morador',
    'Ouro:atual:Desde 06/11',
    'Prata:feita:Conquistada em 03/11',
    'Bronze:feita:Conquistada nesta semana',
  ]);
  expect(t[0].sub).toBe('1000 pts por morador: o topo da semana');
});

test('o fechamento do mês', () => {
  const [t, f] = textoDoMes({ month: '2026-10-01', league: 5, pos: 2, houses: 2, pts: 420 }, 'Na semana passada');
  expect(t).toBe('Na semana passada, a casa chegou à Liga Rubi');
  expect(f).toMatch(/^Terminou em 2º entre 2 casas, com 420 pts por morador\./);
  expect(f).not.toMatch(/Bronze/);
  // a liga em grupos (v212): o lugar no grupo e quem sobe e desce, sem voltar ao Bronze
  const [t2, f2] = textoDoMes({ month: '2026-10-01', league: 5, pos: 2, houses: 5, pts: 420 }, 'Na semana passada');
  expect(t2).toBe('Na semana passada, a casa terminou em 2º no grupo da Liga Rubi');
  expect(f2).toMatch(/a última desceu/);
  expect(textoDoMes({ month: '2026-10-01', league: 9, pos: null, houses: null, pts: 1010 }, 'Na semana passada')[0]).toBe('Na semana passada, a casa chegou à Lenda');
});

describe('a sua casa no ranking com o que está no aparelho (comMinhaCasa)', () => {
  const base = {
    ws: '2026-11-01', ends_at: '2026-12-01T03:00:00Z', league: 1, pts: 50, marks: null, public: true, up: 0, down: 0, mix: null, houses: 2,
    rows: [
      { pos: 1, id: 'a', name: 'Outra', avatar: '🏡', frame: 'hm2', title: 'h1', harmony: 1, lg: 1, pts: 60, active: 2, members: 2, me: false },
      { pos: 2, id: 'b', name: 'Nome velho', avatar: '🏠', frame: null, title: null, harmony: 1, lg: 1, pts: 50, active: 1, members: 1, me: true },
    ],
  } as unknown as Ranking;
  it('troca nome, emoji, borda e título só da sua casa', () => {
    const D = comMinhaCasa(base, { nome: 'Casa da Vila', avatar: '🌻', moldura: 'hm3', titulo: 'h2' })!;
    expect(D.rows[1]).toMatchObject({ name: 'Casa da Vila', avatar: '🌻', frame: 'hm3', title: 'h2', pos: 2, pts: 50 });
    expect(D.rows[0]).toBe(base.rows[0]);
  });
  it('tirar a borda e o título também vale; sem ranking, nada muda', () => {
    const D = comMinhaCasa(base, { nome: '', avatar: null, moldura: null, titulo: null })!;
    expect(D.rows[1]).toMatchObject({ name: 'Nome velho', avatar: '🏠', frame: null, title: null });
    expect(comMinhaCasa(null, { nome: 'x', avatar: null, moldura: null, titulo: null })).toBeNull();
  });
});
