/* O Novo gasto como no homya.app (js/gastos.js): dividir a conta (gastoDivCalc e gastoSave), o "Outro dia" escrito e o Extrato
   do mês (extratoOf): o que entrou soma a renda do mês, em cada visão. */
import { avisoPouco, extratoDoMes, lerDia, sobraAberta, mesDinheiro, tipoDoGasto, totalDoMes, type DadosDinheiro, type Gasto, type Vista } from '../src/dados/regras/dinheiro';
import { calcDivGasto, divGastoDoForm, divGastoParaGravar, type FormDivGasto } from '../src/dados/regras/dividirGasto';
import casaA from './dados/dinheiro-pwa.json';

const EU = 'u1',
  ELA = 'u2',
  R = [EU, ELA];
const f = (x: Partial<FormDivGasto>): FormDivGasto => ({ modo: 'eq', quem: [EU], fora: [], valores: {}, garcom: false, ...x });

describe('dividir um gasto', () => {
  test('igual: o centavo que sobra fica com quem pagou', () => {
    const dc = calcDivGasto(f({ quem: [EU, ELA], fora: [{ id: 'a', n: 'Ana' }] }), 100, EU, R, false)!;
    expect(dc.parts.map(p => p.v)).toEqual([33.34, 33.33, 33.33]);
    expect(dc.total).toBe(100);
  });
  test('por consumo com os 10%: a soma vira o valor do gasto', () => {
    const g = divGastoParaGravar(f({ modo: 'val', quem: [EU], fora: [{ id: 'a', n: 'Ana' }], valores: { [EU]: '40', a: '60,00' }, garcom: true }), null, EU, R, false, 2);
    expect(g).toEqual({ split: false, split_parts: { m: 'val', t: 1, p: [{ u: EU, v: 44 }, { n: 'Ana', v: 66 }] }, valor: 110 });
  });
  test('com quem mora na casa, entra no acerto (split)', () => {
    const g = divGastoParaGravar(f({ quem: [EU, ELA] }), 50, EU, R, false, 2);
    expect(typeof g !== 'string' && g.split).toBe(true);
    // "Só eu": quem mora junto fica de fora
    const s = divGastoParaGravar(f({ quem: [EU, ELA], fora: [{ id: 'a', n: 'Ana' }] }), 50, EU, R, true, 2);
    expect(typeof s !== 'string' && s.split_parts!.p.map(p => ('u' in p ? p.u : p.n))).toEqual([EU, 'Ana']);
  });
  test('erros: uma pessoa só, ou a parte de alguém em branco', () => {
    expect(divGastoParaGravar(f({}), 50, EU, R, false, 2)).toMatch(/pelo menos duas/);
    expect(divGastoParaGravar(f({ modo: 'val', quem: [EU, ELA], valores: { [EU]: '10' } }), null, EU, R, false, 2)).toMatch(/falta a parte/);
  });
  test('sem divisão, grava como antes', () => {
    expect(divGastoParaGravar(f({ modo: '' }), 12.5, EU, R, false, 2)).toEqual({ split: false, split_parts: null, valor: 12.5 });
  });
  test('o gasto gravado volta para a página, sem os 10%', () => {
    const g = { id: 'g', title: 'Bar', amount: 110, day: '2026-10-20', user_id: EU, private: false, split: false, split_parts: { m: 'val', t: 1, p: [{ u: EU, v: 44 }, { n: 'Ana', v: 66 }] } } as Gasto;
    const x = divGastoDoForm(g, EU, R);
    expect(x.modo).toBe('val');
    expect(x.garcom).toBe(true);
    expect(x.fora.map(o => o.n)).toEqual(['Ana']);
    expect(Object.values(x.valores).sort()).toEqual(['40,00', '60,00']);
  });
});

describe('Outro dia', () => {
  const hoje = '2026-10-25';
  test.each([
    ['15/10', '2026-10-15'],
    ['5/1', '2026-01-05'],
    ['30/12', '2025-12-30'], // sem o ano, o último 30/12 até hoje
    ['1/2/25', '2025-02-01'],
    ['31/2', null],
    ['ontem', null],
  ])('%s', (t, esperado) => expect(lerDia(t, hoje)).toBe(esperado));
});

describe('Extrato do mês', () => {
  /* a mesma casa do teste de fechamento (dinheiro-pwa.json) */
  const P = casaA as unknown as { hoje: string; eu: string; cot: DadosDinheiro['cotacao']; d: Record<string, Record<string, unknown>[]>; res: Record<string, Record<string, unknown>> };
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
  test.each(['eu', 'casa', 'tudo'] as Vista[])('visão %s: entrou = a renda; saiu traz os gastos, o mercado e as contas pagas', v => {
    const M = mesDinheiro(d, k, P.eu, P.hoje, false, v);
    const E = extratoDoMes(d, M, P.eu);
    expect(E.totalEntrou).toBeCloseTo(M.renda, 2);
    expect(E.saiu.filter(x => x.g).length).toBe(M.gs.length);
    expect(E.saiu.filter(x => x.c === 'Mercado').length).toBe(M.idas.length);
    expect(E.tipos.length).toBeLessThanOrEqual(5);
    expect(E.tipos.reduce((s, x) => s + x[1], 0)).toBeCloseTo(E.totalSaiu, 2);
    expect(totalDoMes(d, k, P.eu, P.hoje, v).M.renda).toBe(M.renda);
  });
  test.each(['eu', 'casa', 'tudo'] as Vista[])('visão %s: a sobra aberta fecha com a renda', v => {
    const T = totalDoMes(d, k, P.eu, P.hoje, v),
      S = sobraAberta(d, T, P.eu);
    // contas e gastos + mercado + carro = o que saiu; com o guardado e a sobra, dá a renda (quando sobra e a sobra é da casa toda)
    expect(S.contasGastos + T.mercado + T.M.carro).toBeCloseTo(T.saiu, 2);
    expect(S.partes.every(p => p.v > 0)).toBe(true);
    if (v === 'eu') expect(S.poe).toEqual([]);
  });
});

describe('o tipo do gasto pelo nome', () => {
  test.each([
    ['iFood', '🍽️ Comer fora'],
    ['Supermercado Extra', 'Mercado'],
    ['Mercado Livre', '🛍️ Compras'],
    ['Hotel em Paraty', '✈️ Viagem'],
    ['Passagem de ônibus', 'Transporte'],
    ['Ração do Thor', '🐶 Pet'],
    ['Corte de cabelo', '💅 Beleza'],
    ['Presente da Ana', '🎁 Presentes'],
    ['Botijão de gás', '🏠 Casa'],
    ['Curso de inglês', 'Educação'],
    ['Cinema', '🎉 Lazer'],
    ['Coisa qualquer', 'Outros'],
  ])('%s', (t, esperado) => expect(tipoDoGasto(t)).toBe(esperado));
});

test('aviso abaixo de R$ 5', () => {
  expect(avisoPouco('1,80')).toMatch(/Abaixo de R\$ 5/);
  expect(avisoPouco('180')).toBeUndefined();
  expect(avisoPouco('')).toBeUndefined();
  expect(avisoPouco('3', 'US$')).toMatch(/US\$ 5/);
});
