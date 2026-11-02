/* Pontos e prêmios e Quem fez o quê fecham igual nos dois apps. dados/pontos-pwa.json foi tirado do modo demonstração do PWA
   (casa-em-dia, http://localhost:8099), com conclusões a mais (buracos na sequência, "só eu", o bônus da dupla), estoque e prêmio:
   para cada pessoa, o streakInfo; o weekHitSet, o weeklyHistory, o harmonyOf, o billWeeks, o emDiaOf, o resumo da semana passada,
   o duoProg de duas missões, as contas de viewStats (7, 15 e 30 dias) (a liga mensal do app novo não
   existe no PWA: __tests__/liga-mensal.test.ts). */
import { equilibrio, infoDe, type CtxCasa } from '../src/dados/regras/casa';
import {
  casaEmDia,
  faltaParaRecuperar,
  fmtPct,
  harmonia,
  historicoDeSemanas,
  pcts,
  periodoDeQuemFez,
  pontosPorSemana,
  progressoDaMissao,
  quemFez,
  quemFezAgora,
  semanaPassada,
  semanasBatidas,
  semanasDasContas,
  sequencia,
  type Missao,
} from '../src/dados/regras/pontos';
import pwa from './dados/pontos-pwa.json';

type Bruto = Record<string, any>;
const D = pwa.d as unknown as Bruto;
jest.useFakeTimers({ now: new Date(pwa.agora), doNotFake: ['nextTick', 'setImmediate'] });
const ctx = (): CtxCasa => ({
  eu: pwa.eu,
  hoje: pwa.hoje,
  agora: new Date(pwa.agora),
  info: infoDe(D.house),
  membros: D.membros,
  tarefas: D.tarefas,
  conclusoes: D.conclusoes,
  metas: D.metas,
  metasStats: D.stats?.weeks ?? null,
  votos: [],
});
const c = ctx(),
  map = pontosPorSemana(c, D.stats?.weeks ?? null),
  batidas = semanasBatidas(c, map);

test('as semanas com a meta batida e o histórico das semanas, iguais aos do PWA', () => {
  expect([...batidas]).toEqual(pwa.hits);
  expect(historicoDeSemanas(c, map).map(w => ({ ws: w.ws, pts: w.pts, goal: w.meta, hit: w.batida }))).toEqual(pwa.weeks);
});

describe('a sequência de cada um, com o dia livre, igual à do PWA', () => {
  for (const [uid, s] of Object.entries(pwa.seq as Record<string, Bruto>))
    test(uid.slice(-1), () => {
      const x = sequencia(c, uid, batidas);
      expect({ n: x.n, have: x.livres, used: x.usados, rec: x.recuperados, fix: x.recuperar }).toEqual(s);
    });
});

test('a sequência: o dia sem nada recupera com duas tarefas no dia seguinte, ou pede hoje; a pausa segura', () => {
  const dia = (d: string, h = 10) => `${d}T${String(h).padStart(2, '0')}:00:00`;
  const feitas = (ds: string[]) => ds.map((d, i) => ({ id: 'x' + i, task_id: 't', title: 'Lixo', user_id: 'u', completed_at: new Date(dia(d, 10 + (i % 5))).toISOString(), points: 10 }));
  const base = { ...c, hoje: '2026-10-22', conclusoes: [] as CtxCasa['conclusoes'] };
  /* 15, 16, (17 vazio), 18 duas vezes, 19…22: recuperou o 17 */
  const rec = sequencia({ ...base, conclusoes: feitas(['2026-10-15', '2026-10-16', '2026-10-18', '2026-10-18', '2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22']) }, 'u', new Set());
  expect([rec.n, rec.recuperados]).toEqual([7, ['2026-10-17']]);
  /* ontem vazio: ainda dá para recuperar hoje, com duas */
  const fix = sequencia({ ...base, conclusoes: feitas(['2026-10-19', '2026-10-20']) }, 'u', new Set());
  expect([fix.n, fix.recuperar]).toEqual([2, '2026-10-21']);
  expect(faltaParaRecuperar({ ...base, conclusoes: feitas(['2026-10-19', '2026-10-20']) }, 'u', fix)).toBe(2);
  /* dois dias vazios: quebra; com a pausa, segura */
  const quebra = sequencia({ ...base, conclusoes: feitas(['2026-10-18', '2026-10-19', '2026-10-22']) }, 'u', new Set());
  expect(quebra.n).toBe(1);
  const pausa = sequencia({ ...base, conclusoes: feitas(['2026-10-18', '2026-10-19', '2026-10-22']) }, 'u', new Set(), [['2026-10-20', '2026-10-21']]);
  expect(pausa.n).toBe(3);
});

test('a Harmonia e as semanas das contas, iguais às do PWA', () => {
  const cs = semanasDasContas(D.contas, D.pagamentos, pwa.hoje);
  expect(cs).toEqual(pwa.billWeeks);
  const H = harmonia(c, map, pwa.created, cs);
  expect(H.h).toBe(pwa.harmonia.h);
  expect(H.ultima && { ws: H.ultima.ws, pts: H.ultima.pts, pct: H.ultima.pct, d: H.ultima.d, bills: H.ultima.contas }).toEqual(pwa.harmonia.last);
});

test('Casa em dia, igual ao do PWA', () => {
  const E = casaEmDia(c, { contas: D.contas, pagamentos: D.pagamentos, estoque: D.estoque, comprados: D.comprados, veContas: true });
  const k = { tarefas: 'tasks', contas: 'bills', compras: 'shop' } as const;
  expect({ pct: E.pct, areas: E.areas.map(a => ({ k: k[a.k], p: a.p, why: a.porque, hint: a.dica })) }).toEqual(pwa.emdia);
});

test('a semana passada: total, meta, a mais feita, os destaques e o prêmio, iguais aos do PWA', () => {
  const R = semanaPassada(c, D.idas)!;
  expect([R.total, R.meta, R.n]).toEqual([pwa.resumo.total, pwa.resumo.meta, pwa.resumo.n]);
  expect(R.destaques).toEqual(pwa.resumo.destaques);
  expect(pwa.resumo.txt).toContain(`Mais feita: ${R.maisFeita![0]} (${R.maisFeita![1]}x)`);
  expect(pwa.resumo.txt).toContain(R.premio!);
  expect(pwa.resumo.txt).toContain(equilibrio(R.por, R.mtotal, 'da semana')!.texto);
});

test('o progresso das missões em dupla, igual ao do PWA', () => {
  for (const m of D.duos as Missao[]) expect(progressoDaMissao(m, c.conclusoes)).toEqual((pwa.duo as Bruto)[m.id]);
});

describe('Quem fez o quê: as contas de cada período, iguais às do PWA', () => {
  for (const [R, s] of Object.entries(pwa.stats as Record<string, Bruto>))
    test(`${R} dias`, () => {
      const q = quemFez(c, Number(R) as 7 | 15 | 30, true);
      expect([q.n, q.noPrazo, q.pts, q.atrasadas, q.media, q.diasComTarefa]).toEqual([s.n, s.onTime, s.pts, s.late, s.avg, s.dias]);
      expect(q.porDia.map(x => x.n)).toEqual(s.perDay);
      expect(q.por.map(x => ({ u: x.m.user_id, n: x.n, p: x.p, fav: x.maisFeita }))).toEqual(s.per);
      expect(q.top5).toEqual(s.top5);
      expect(pcts(q.por.map(x => x.n), 1)).toEqual(s.pc);
      const rot = R === '7' ? 'nesta semana' : `nos últimos ${R} dias`;
      expect(equilibrio(q.por.map(x => ({ m: x.m, p: x.p })), q.pts, rot)?.texto ?? null).toBe(s.bal);
    });
});

test('Quem fez o quê de outra semana ou mês: o período, o nome e até onde volta (Gus 02/11)', () => {
  const h = '2026-11-02'; // segunda
  expect(periodoDeQuemFez(h, 'mes', 0)).toMatchObject({ de: '2026-11-01', ate: h, dias: 2, nome: 'Este mês', minK: -3 });
  expect(periodoDeQuemFez(h, 'mes', -1)).toMatchObject({ de: '2026-10-01', ate: '2026-10-31', dias: 31, nome: 'Outubro' });
  expect(periodoDeQuemFez(h, 'mes', -11).nome).toBe('Dezembro de 2025');
  expect(periodoDeQuemFez(h, 'semana', -1)).toMatchObject({ de: '2026-10-26', ate: '2026-11-01', dias: 7, nome: 'Semana passada' });
  expect(periodoDeQuemFez(h, 'semana', -2).nome).toBe('19/10 a 25/10');
  /* o mês passado inteiro, só com o que foi feito nele */
  const P = periodoDeQuemFez(c.hoje, 'mes', -1);
  const q = quemFez(c, P.dias, true, P.ate);
  expect(q.porDia).toHaveLength(P.dias);
  expect(q.porDia.reduce((s, d) => s + d.n, 0)).toBe(q.n);
  expect(quemFezAgora(c, 'mes', P).reduce((s, x) => s + x.n, 0)).toBe(q.n);
});

test('porcentagem com uma casa, como no PWA', () => {
  expect([fmtPct(70.588), fmtPct(29.4), fmtPct(100)]).toEqual(['70,6%', '29,4%', '100,0%']);
});
