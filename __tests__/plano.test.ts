/* As regras novas de Finanças: mudar a repetição de uma conta já paga (billNewRule do PWA), a ordem do jeito da pessoa
   (sortByOrder e saveOrder), o tipo da conta pelo nome (guessCat) e as gravações do Plano (a parte do tipo e o limite). */
import { novaRegra, type ContaDin } from '../src/dados/regras/dinheiro';
import type { Pagamento } from '../src/dados/regras/hoje';
import { mover, ordemNova, ordenar } from '../src/dados/regras/ordem';
import { comDivisao, comLimite, comParte, configDoPlano, parteDoTipo, tipoDaConta } from '../src/dados/regras/plano';

const conta = (o: Partial<ContaDin> = {}): ContaDin => ({
  id: 'b1', title: 'Academia', amount: 100, due_day: 10, recurring: true, month: null, active: true, variable: false, private: false, installments: null,
  start_month: '2026-06-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-06-01T12:00:00Z', ...o,
});
const pg = (month: string): Pagamento => ({ id: month, bill_id: 'b1', month, amount: 100, paid: true, paid_by: 'u', paid_on: month });
const row = (o: { recurring?: boolean; yearly?: boolean; installments?: number | null; start_month?: string | null; month?: string | null }) => ({
  recurring: true, yearly: false, installments: null, start_month: '2026-06-01', month: null, ...o,
});

describe('mudar a repetição de uma conta já paga', () => {
  test('todo mês → todo ano: a nova começa no primeiro mês dela sem pagamento, do mês aberto em diante', () => {
    const ps = [pg('2026-06-01'), pg('2026-07-01'), pg('2026-08-01')];
    expect(novaRegra(conta(), row({ yearly: true }), '2026-10-01', ps)).toEqual({ m: '2027-06-01', nova: expect.objectContaining({ start_month: '2027-06-01', yearly: true }) });
  });
  test('todo ano → todo mês: vale do mês aberto, ou do seguinte se ele já está pago', () => {
    const c = conta({ yearly: true, start_month: '2026-10-01' });
    expect(novaRegra(c, row({ start_month: '2026-10-01' }), '2026-10-01', []).m).toBe('2026-10-01');
    expect(novaRegra(c, row({ start_month: '2026-10-01' }), '2026-10-01', [pg('2026-10-01')]).m).toBe('2026-11-01');
  });
  test('todo mês → uma vez: no mês aberto; já paga nele, não entra conta nova (os próximos meses só saem)', () => {
    const r = row({ recurring: false, start_month: null, month: '2026-06-01' });
    expect(novaRegra(conta(), r, '2026-10-01', [pg('2026-06-01')])).toEqual({ m: '2026-10-01', nova: expect.objectContaining({ month: '2026-10-01' }) });
    expect(novaRegra(conta(), r, '2026-10-01', [pg('2026-10-01')])).toEqual({ m: '2026-10-01', nova: null });
  });
  test('todo mês → parcelado: a primeira parcela é o primeiro mês sem pagamento a partir do aberto', () => {
    const ps = [pg('2026-09-01'), pg('2026-10-01')];
    expect(novaRegra(conta(), row({ installments: 6 }), '2026-10-01', ps).nova).toEqual(expect.objectContaining({ start_month: '2026-11-01', installments: 6 }));
  });
});

describe('ordem do jeito da pessoa', () => {
  const xs = ['a', 'b', 'c', 'd'].map(id => ({ id }));
  test('sem ordem, como veio; com ordem, a escolhida e o novo no fim', () => {
    expect(ordenar(undefined, xs)).toBe(xs);
    expect(ordenar(['c', 'a'], xs).map(x => x.id)).toEqual(['c', 'a', 'b', 'd']);
  });
  test('gravar guarda as de fora que continuam (as contas de outro mês) e no máximo 70', () => {
    expect(ordemNova(['b', 'a'], ['x', 'a', 'y', 'b'], id => id === 'x')).toEqual(['b', 'a', 'x']);
    expect(ordemNova(Array.from({ length: 80 }, (_, i) => String(i)), []).length).toBe(70);
  });
  test('subir e descer (o leitor de tela)', () => {
    expect(mover(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(mover(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('tipo da conta e o Plano', () => {
  test('o tipo vem do nome, como no homya.app', () => {
    expect(['Conta de luz', 'Sabesp', 'Aluguel', 'Netflix', 'Fatura Nubank', 'IPTU 2027', 'Guardar: Viagem', 'Faculdade', 'Pet'].map(tipoDaConta)).toEqual([
      'Energia', 'Água', 'Moradia', 'Streaming', 'Cartão', 'Impostos', 'Guardar', 'Educação', null,
    ]);
  });
  test('sem nada gravado: 50/30/20, o mercado é essencial e o tipo da pessoa vai para desejos', () => {
    expect(configDoPlano(null).p).toEqual([50, 30, 20]);
    expect([parteDoTipo(null, 'Mercado'), parteDoTipo(null, 'Cartão'), parteDoTipo(null, '🐶 Pet'), parteDoTipo(null, 'Guardar')]).toEqual(['n', 'w', 'w', 's']);
  });
  test('mudar a parte guarda só o que foge do padrão, e mantém o resto do plano (mk, limites)', () => {
    const m = { mk: true, l: { Energia: 100 } };
    expect(comParte(m, 'Cartão', 'n')).toEqual({ mk: true, l: { Energia: 100 }, g: { Cartão: 'n' } });
    expect(comParte({ g: { Cartão: 'n' } }, 'Cartão', 'w')).toEqual({ g: {} });
    expect(comLimite(m, 'Energia', 0)).toEqual({ mk: true, l: {} });
    expect(comDivisao(m, [60, 30, 10])).toEqual({ ...m, p: [60, 30, 10] });
    expect(configDoPlano({ p: [60, 30, 20] }).p).toEqual([50, 30, 20]); // não soma 100: vale o padrão
  });
});
