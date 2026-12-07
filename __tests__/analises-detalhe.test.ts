/* As Análises detalhadas (Gus 06/12/2026: "mais detalhada e exata"): os itens de cada tipo somam o tipo e o total, fixas × dia a dia,
   o ritmo, a conta que mudou contra a média, o mercado e o resumo que vai para a IA. Hoje é quarta, 21/10/2026. */
import { analiseDoMes, anoDinheiro } from '../src/dados/regras/analises';
import { agrupar, anoEmDetalhe, contasQueMudaram, contasQueSubiramNoAno, fixasEDiaADia, itensDaFatia, itensQueSairam, mercadoDoMes, resumoParaIA, ritmo } from '../src/dados/regras/analisesMais';
import { lerAvaliacao } from '../src/dados/avaliarFinancas';
import { centavos, type DadosDinheiro } from '../src/dados/regras/dinheiro';
import type { Conta } from '../src/dados/regras/hoje';

jest.mock('../src/dados/supabase', () => ({ supabase: { functions: { invoke: jest.fn() } } }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));

const H = '2026-10-21', OUT = '2026-10-01', SET = '2026-09-01', AGO = '2026-08-01', EU = 'eu';
const conta = (id: string, amount: number, o: Partial<Conta> = {}): Conta => ({
  id, title: id, amount, due_day: 25, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-07-01',
  assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-07-01T12:00:00Z', created_by: EU, category: 'Moradia', ...o,
});
const pg = (bill_id: string, month: string, amount: number) => ({ id: bill_id + month, bill_id, month, amount, paid: true, paid_by: EU, paid_on: month });
const ida = (id: string, purchased_on: string, total: number) => ({ id, purchased_on, store: 'Super', total, item_count: 1, priced_count: 1, created_by: EU });
const gasto = (id: string, amount: number, category: string, day: string) => ({ id, user_id: EU, title: id, amount, category, day, private: false, bill_id: null });
const eu = { user_id: EU, display_name: 'Gus', avatar: null } as DadosDinheiro['membros'][number];
const d: DadosDinheiro = {
  contas: [conta('aluguel', 2000), conta('luz', 150, { category: 'Energia' }), conta('cofre', 300, { category: 'Guardar' })],
  pagamentos: [pg('aluguel', OUT, 2000), pg('luz', OUT, 210), pg('cofre', OUT, 300), pg('luz', SET, 140), pg('luz', AGO, 160), pg('aluguel', SET, 2000)],
  idas: [ida('a', '2026-10-05', 300), ida('b', '2026-10-12', 200), ida('set', '2026-09-08', 900)],
  gastos: [gasto('pizza', 80, 'Comer fora', '2026-10-15'), gasto('farmácia', 45, 'Saúde', '2026-10-18')],
  rendas: [{ user_id: EU, amount: 5000, shared: true, currency: null, months: {} }],
  extras: [], aportes: [], partes: [], acertos: [], carros: [], abastecimentos: [], itensCarro: [], cotacao: null, dividirMercado: false, membros: [eu],
} as unknown as DadosDinheiro;

test('cada item que saiu tem o tipo da rosca: os itens somam cada tipo e o total (sem o Guardar)', () => {
  const A = analiseDoMes(d, OUT, EU, H, 'tudo');
  const itens = itensQueSairam(A.T.M);
  expect(itens.some(x => x.tipo === 'Guardar')).toBe(false);
  expect(itens.reduce((s, x) => s + x.v, 0)).toBe(A.total);
  for (const f of A.partes) expect(itensDaFatia(itens, f.tipo, A.partes).reduce((s, x) => s + x.v, 0)).toBeCloseTo(f.v, 2);
  // o maior vem primeiro
  expect(itens[0]).toMatchObject({ t: 'aluguel', v: 2000, fixa: true });
});

test('fixas são as contas; dia a dia, os gastos e o mercado', () => {
  const A = analiseDoMes(d, OUT, EU, H, 'tudo');
  expect(fixasEDiaADia(itensQueSairam(A.T.M))).toEqual({ fixas: 2210, dia: 625, total: 2835 });
});

test('o ritmo: no mês aberto divide pelos dias até hoje; no que passou, pelo mês inteiro', () => {
  expect(ritmo(2100, OUT, H)).toEqual({ porDia: 100, dias: 21 });
  expect(ritmo(3000, SET, H)).toEqual({ porDia: 100, dias: 30 });
});

test('a conta que veio acima da média dos meses antes aparece; a que veio igual, não', () => {
  const m = contasQueMudaram(d, OUT, 'tudo');
  expect(m).toEqual([{ t: 'luz', v: 210, media: 150, dif: 60, meses: 2 }]);
});

test('o mercado: idas, por ida e o mês passado', () => {
  const A = analiseDoMes(d, OUT, EU, H, 'tudo');
  const B = analiseDoMes(d, SET, EU, H, 'tudo');
  expect(mercadoDoMes(A.T.M, B.T.M)).toEqual({ n: 2, total: 500, porIda: 250, antes: 900, nAntes: 1 });
});

test('o resumo para a IA vai em números redondos e sem os gastos pequenos além das 5 maiores saídas', () => {
  const A = analiseDoMes(d, OUT, EU, H, 'tudo');
  const itens = itensQueSairam(A.T.M);
  const r = resumoParaIA({
    mes: 'outubro de 2026', atual: true, dia: 21, renda: 5000, saiu: A.total, guardado: 300, antes: 3040, fatias: A.partes, fixas: 2210, dia_a_dia: 625,
    maiores: itens, mudaram: contasQueMudaram(d, OUT, 'tudo'), mercado: mercadoDoMes(A.T.M, null), limites: [], seis: A.seis,
  });
  expect(r.parcial).toBe('até o dia 21');
  expect(r.maiores).toHaveLength(5);
  expect(r.contas_que_mudaram[0]).toEqual({ conta: 'luz', valor: 210, media: 150 });
  expect(JSON.stringify(r).length).toBeLessThan(2500);
});

test('a resposta da IA: só sugestões, curtas e no máximo 4', () => {
  expect(lerAvaliacao({ ideias: ['1', '2', '3', '4', '5'], bem: ['x'] }, 'agora')).toEqual({ ideias: ['1', '2', '3', '4'], em: 'agora' });
  expect(lerAvaliacao({ ideias: [3, null, ''] })).toBeNull();
  expect(lerAvaliacao('texto solto')).toBeNull();
});

test('o ano: o mesmo nome junta numa linha, e o detalhe soma igual aos meses', () => {
  const g = agrupar([
    { t: 'iFood', v: 40, d: '', tipo: 'Comer fora', sub: '', fixa: false },
    { t: 'ifood ', v: 60, d: '', tipo: 'Comer fora', sub: '', fixa: false },
    { t: 'Luz', v: 150, d: '', tipo: 'Energia', sub: '', fixa: true },
  ]);
  expect(g).toEqual([{ t: 'Luz', tipo: 'Energia', v: 150, n: 1 }, { t: 'iFood', tipo: 'Comer fora', v: 100, n: 2 }]);
  const Y = anoDinheiro(d, 2026, EU, H, 'tudo', true);
  const det = anoEmDetalhe(Y.feitos.map(r => ({ k: r.k, M: r.T.M, tipos: r.T.tipos, renda: r.T.M.renda, sobra: r.sobra })));
  expect(det.fd.total).toBeCloseTo(Y.total, 2);
  expect(det.mercado).toEqual({ idas: 3, total: 1400, porIda: centavos(1400 / 3) });
  expect(det.subiu).toBeNull(); // só com 5 meses ou mais
});

test('a conta que mais subiu no ano: do primeiro ao último mês pago', () => {
  expect(contasQueSubiramNoAno(d, 2026, 'tudo')).toEqual([{ t: 'luz', v: 210, media: 160, dif: 50, meses: 3 }]);
});

test('o servidor: o resumo tem de ser um objeto pequeno, e a resposta vira até 4 sugestões curtas', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { lerResumo, lerSugestoes, MAX_RESUMO } = require('../supabase/functions/homya-mcp/sugestoes.ts');
  expect(lerResumo({ mes: 'x' })).toEqual({ mes: 'x' });
  expect(lerResumo([1])).toBeNull();
  expect(lerResumo({ x: 'a'.repeat(MAX_RESUMO) })).toBeNull();
  expect(lerSugestoes('Aqui vai: {"ideias": ["  Um  limite ", "b", "c", "d", "e"]} fim')).toEqual({ ideias: ['Um limite', 'b', 'c', 'd'] });
  expect(lerSugestoes('sem json')).toBeNull();
  expect(lerSugestoes('{"ideias": []}')).toBeNull();
  // sem JSON ou JSON cortado no meio: lê uma sugestão por linha
  expect(lerSugestoes('1. Ponha um limite de R$ 600 para o carro.\n2. Junte as idas ao mercado em uma por semana.')).toEqual({
    ideias: ['Ponha um limite de R$ 600 para o carro.', 'Junte as idas ao mercado em uma por semana.'],
  });
  expect(lerSugestoes('{"ideias": [\n"Guarde R$ 200 logo que a renda cair.",\n"Reveja a conta de luz, que subiu R$ 40.",\n"Junt')).toEqual({
    ideias: ['Guarde R$ 200 logo que a renda cair.', 'Reveja a conta de luz, que subiu R$ 40.'],
  });
  // cortado no meio de uma frase longa: a frase sem fim fica de fora
  expect(lerSugestoes('{"ideias": [\n"Guarde R$ 200 logo que a renda cair.",\n"Reduza o limite do mercado de R$ 800 para R$')).toEqual({
    ideias: ['Guarde R$ 200 logo que a renda cair.'],
  });
});
