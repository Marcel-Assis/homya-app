/* As páginas dedicadas de Dinheiro (Gus, 25/10): o histórico da conta (em dia ou atrasada, quem pagou), as categorias do mês,
   a evolução dos gastos e o saldo do objetivo com a previsão de quando chega. */
import type { DadosDinheiro, Vista } from '../src/dados/regras/dinheiro';
import type { Conta, Pagamento } from '../src/dados/regras/hoje';
import type { Vez } from '../src/dados/regras/guardar';
import { anoDaConta, diasContados, evolucaoDosGastos, historicoDaConta, linhasDaCategoria, quandoChega, saiuDoMes, saldoPorMes } from '../src/dados/regras/paginasDinheiro';
import casaA from './dados/dinheiro-pwa.json';

const conta = (x: Partial<Conta>) =>
  ({ id: 'c', title: 'Luz', amount: 150, variable: false, due_day: 10, recurring: true, active: true, start_month: '2026-06-01', private: false, ...x }) as Conta;
const pg = (month: string, amount: number, paid_on: string | null, paid_by = 'u1'): Pagamento => ({ id: month, bill_id: 'c', month, amount, paid: true, paid_by, paid_on });

describe('histórico da conta', () => {
  const hoje = '2026-10-25',
    k = '2026-10-01';
  const ps = [pg('2026-08-01', 140, '2026-08-09'), pg('2026-09-01', 160, '2026-09-12', 'u2')];
  const H = historicoDaConta(conta({}), ps, [], k, hoje, 12);
  test('só os meses em que a conta vale, do mais novo ao mais velho', () => {
    expect(H.map(x => x.k)).toEqual(['2026-10-01', '2026-09-01', '2026-08-01', '2026-07-01', '2026-06-01']);
  });
  test('paga em dia, paga atrasada e não paga', () => {
    expect(H[2]).toMatchObject({ paga: true, v: 140, emDia: true, quem: 'u1' });
    expect(H[1]).toMatchObject({ paga: true, v: 160, emDia: false, quem: 'u2' });
    expect(H[0]).toMatchObject({ paga: false, v: 150, emDia: false }); // venceu dia 10 e não foi paga
    expect(H[3]).toMatchObject({ paga: false, emDia: false });
  });
  test('o ano: média, total, o menor e o maior do que foi pago', () => {
    expect(anoDaConta(H)).toEqual({ total: 300, media: 150, menor: 140, maior: 160, n: 2 });
    expect(anoDaConta([])).toBeNull();
  });
  test('a que vence depois de hoje ainda não está atrasada', () => {
    const h = historicoDaConta(conta({ due_day: 30 }), [], [], k, hoje, 1);
    expect(h[0].emDia).toBeNull();
  });
});

describe('gastos por categoria e evolução', () => {
  const P = casaA as unknown as { hoje: string; eu: string; cot: DadosDinheiro['cotacao']; d: Record<string, Record<string, unknown>[]> };
  const n = (x: unknown) => Number(x),
    dia = (x: unknown) => String(x).slice(0, 10);
  const D = P.d;
  const d = {
    contas: D.contas.map(c => ({ ...c, amount: c.amount == null ? null : n(c.amount) })),
    pagamentos: D.pagamentos.map(p => ({ ...p, amount: n(p.amount), month: dia(p.month) })),
    partes: D.partes.map(p => ({ ...p, amount: n(p.amount), month: dia(p.month) })),
    rendas: D.rendas.map(r => ({ ...r, amount: n(r.amount) })),
    extras: D.extras.map(x => ({ ...x, amount: n(x.amount), month: dia(x.month) })),
    gastos: D.gastos.map(x => ({ ...x, amount: n(x.amount), day: dia(x.day) })),
    acertos: D.acertos.map(x => ({ ...x, amount: n(x.amount), day: dia(x.day) })),
    carros: D.carros,
    abastecimentos: D.abastecimentos.map(x => ({ ...x, amount: n(x.amount), on_day: dia(x.on_day) })),
    itensCarro: D.itensCarro,
    aportes: D.aportes.map(x => ({ ...x, amount: n(x.amount) })),
    idas: D.idas.map(x => ({ ...x, total: n(x.total), purchased_on: dia(x.purchased_on) })),
    membros: D.membros,
    cotacao: P.cot,
    dividirMercado: false,
  } as unknown as DadosDinheiro;
  const k = P.hoje.slice(0, 8) + '01';
  test.each(['eu', 'casa', 'tudo'] as Vista[])('visão %s: as categorias somam o que saiu, e cada uma tem as linhas dela', v => {
    const S = saiuDoMes(d, k, P.eu, P.hoje, v);
    expect(S.categorias.reduce((s, x) => s + x.v, 0)).toBeCloseTo(S.E.totalSaiu, 2);
    for (const c of S.categorias) expect(linhasDaCategoria(S.E, c.c).length).toBe(c.n);
    expect(S.categorias.map(x => x.v)).toEqual([...S.categorias.map(x => x.v)].sort((a, b) => b - a));
  });
  test('a evolução: o mês aberto é a última barra e a comparação é com a anterior', () => {
    const X = evolucaoDosGastos(d, k, P.eu, P.hoje, 'tudo', 5);
    const S = saiuDoMes(d, k, P.eu, P.hoje, 'tudo');
    expect(X.barras).toHaveLength(5);
    expect(X.barras[4]).toEqual({ k, v: S.E.totalSaiu });
    expect(X.dif).toBeCloseTo(X.agora - X.antes, 2);
    expect(X.porDia).toBeCloseTo(X.agora / diasContados(k, P.hoje), 1);
    if (X.subiu) expect(X.subiu.mais).toBeGreaterThan(0);
  });
  test('a evolução de uma categoria soma só ela', () => {
    const S = saiuDoMes(d, k, P.eu, P.hoje, 'tudo');
    const c = S.categorias[0];
    if (!c) return;
    const X = evolucaoDosGastos(d, k, P.eu, P.hoje, 'tudo', 3, c.c);
    expect(X.agora).toBe(c.v);
    expect(X.subiu).toBeNull();
  });
});

describe('dias que contam no mês', () => {
  test('o mês de agora conta até hoje; o passado, inteiro; o futuro, nada', () => {
    expect(diasContados('2026-10-01', '2026-10-25')).toBe(25);
    expect(diasContados('2026-09-01', '2026-10-25')).toBe(30);
    expect(diasContados('2026-11-01', '2026-10-25')).toBe(0);
  });
});

describe('objetivo: saldo e quando chega', () => {
  const vez = (dia: string, v: number): Vez => ({ id: dia, uid: 'u1', v, dia, em: dia, conta: false });
  const log = [vez('2026-10-05', 300), vez('2026-09-05', 300), vez('2026-08-05', 300), vez('2026-05-05', 1000)];
  test('o saldo no fim de cada mês acumula', () => {
    expect(saldoPorMes(log, '2026-10-01', 4).map(x => x.v)).toEqual([1000, 1300, 1600, 1900]);
  });
  test('no ritmo dos últimos 3 meses, ou num valor simulado', () => {
    expect(quandoChega(900, log, '2026-10-01')).toEqual({ meses: 3, k: '2027-01-01', porMes: 300 });
    expect(quandoChega(900, log, '2026-10-01', 450)).toEqual({ meses: 2, k: '2026-12-01', porMes: 450 });
    expect(quandoChega(0, log, '2026-10-01')?.meses).toBe(0);
    expect(quandoChega(900, [vez('2026-01-05', 100)], '2026-10-01')).toBeNull();
  });
});
