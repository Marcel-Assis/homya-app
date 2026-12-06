/* Análises só com o que já saiu (Ester e Gus, 22/11: "com esse previsto não tenho certeza do quanto gastei"). No mês aberto, a conta
   a pagar e o mercado previsto ficam fora das Análises; na Sobra de Finanças a previsão continua. Hoje é quarta, 21/10/2026. */
import { analiseDoMes, anoDinheiro, fatias } from '../src/dados/regras/analises';
import { porBolso, totalDoMes, type DadosDinheiro } from '../src/dados/regras/dinheiro';
import type { Conta } from '../src/dados/regras/hoje';

const H = '2026-10-21', OUT = '2026-10-01', SET = '2026-09-01', EU = 'eu';
const conta = (id: string, amount: number, o: Partial<Conta> = {}): Conta => ({
  id, title: id, amount, due_day: 25, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-07-01',
  assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-07-01T12:00:00Z', created_by: EU, category: 'Moradia', ...o,
});
const pg = (bill_id: string, month: string, amount: number) => ({ id: bill_id + month, bill_id, month, amount, paid: true, paid_by: EU, paid_on: month });
const ida = (id: string, purchased_on: string, total: number) => ({ id, purchased_on, store: null, total, item_count: 1, priced_count: 1, created_by: EU });
const eu = { user_id: EU, display_name: 'Gus', avatar: null } as DadosDinheiro['membros'][number];
const d: DadosDinheiro = {
  contas: [conta('aluguel', 2000), conta('luz', 150, { category: 'Luz' })],
  pagamentos: [pg('luz', OUT, 150), pg('aluguel', SET, 2000), pg('luz', SET, 140)],
  idas: [ida('out', '2026-10-05', 300), ida('set', '2026-09-08', 900)],
  gastos: [{ id: 'pizza', user_id: EU, title: 'pizza', amount: 80, category: 'Comer fora', day: '2026-10-15', private: false, bill_id: null }],
  rendas: [{ user_id: EU, amount: 5000, shared: true, currency: null, months: {} }],
  extras: [], aportes: [], partes: [], acertos: [], carros: [], abastecimentos: [], itensCarro: [], cotacao: null, dividirMercado: false, membros: [eu],
} as unknown as DadosDinheiro;

test('no mês aberto, as Análises mostram só o que saiu: sem a conta a pagar e sem o mercado previsto', () => {
  const A = analiseDoMes(d, OUT, EU, H, 'tudo');
  const t = Object.fromEntries(A.partes.map(x => [x.tipo, x.v]));
  expect(t).toEqual({ Mercado: 300, Luz: 150, 'Comer fora': 80 });
  expect(A.total).toBe(530);
  expect(A.T.mercadoPrevisto).toBe(false);
  expect(A.T.est).toBe(false);
  // o mesmo dia do mês passado: o aluguel e a luz de setembro foram pagos no dia 1, o mercado no dia 8
  expect(A.ate?.antes).toBe(3040);
  // o mês atual nas barras dos 6 meses também é o que saiu
  expect(A.seis[5].saiu).toBe(530);
});

test('a Sobra de Finanças continua com a previsão (a conta a pagar e o mercado do mês passado)', () => {
  const T = totalDoMes(d, OUT, EU, H);
  expect(T.mercadoPrevisto).toBe(true);
  expect(T.saiu).toBe(2000 + 150 + 900 + 80);
});

test('o mês que passou é igual nos dois: só o anotado', () => {
  expect(analiseDoMes(d, SET, EU, H, 'tudo').total).toBe(totalDoMes(d, SET, EU, H).saiu);
});

test('o ano e o Por bolso das Análises também contam só o que saiu no mês aberto', () => {
  const Y = anoDinheiro(d, 2026, EU, H, 'tudo', true);
  expect(Y.linhas.find(r => r.k === OUT)?.T?.saiu).toBe(530);
  expect(porBolso(d, OUT, EU, H, true).find(x => x.nome === 'Casa')?.v).toBe(530);
});

test('o que não tem tipo entra no mesmo Outros do fim: o nome não aparece duas vezes', () => {
  const f = fatias({ Outros: 2400, Mercado: 700, Carro: 410, Lazer: 58, Saúde: 48, Luz: 150, Água: 30 });
  expect(f.map(x => x.tipo)).toEqual(['Mercado', 'Carro', 'Luz', 'Lazer', 'Saúde', 'Outros']);
  expect(f[5].v).toBe(2430);
  expect(fatias({ Outros: 100, Mercado: 50 }).map(x => x.tipo)).toEqual(['Mercado', 'Outros']);
});

test('a conta dividida com parte já paga entra com o que foi pago', () => {
  const dv = { ...d, contas: [...d.contas, conta('condominio', 650, { category: 'Condomínio', split: { parts: [{ u: EU, p: 50 }, { u: 'ela', p: 50 }] } as never })], partes: [{ id: 's', bill_id: 'condominio', month: OUT, user_id: EU, amount: 325, paid_on: '2026-10-09' }] } as DadosDinheiro;
  const t = Object.fromEntries(analiseDoMes(dv, OUT, EU, H, 'tudo').partes.map(x => [x.tipo, x.v]));
  expect(t['Condomínio']).toBe(325);
});
