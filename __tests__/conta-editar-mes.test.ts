/* Editar o valor de uma conta não pode tirá-la do mês (Gus 10/12/2026: mudou o aluguel de 715 para 690 e a conta sumiu).
   A janela de editar parte de inicioDaConta, que precisa dar o mesmo mês que a lista lê (contaNoMes). */
import { contaNoMes, inicioDaConta, type Conta } from '../src/dados/regras/hoje';

const conta = (o: Partial<Conta> = {}): Conta =>
  ({
    id: 'b1', title: 'Aluguel', amount: 715, due_day: 5, recurring: true, month: null, active: true, variable: false, private: false, installments: null,
    start_month: '2026-06-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-06-03T12:00:00Z', ...o,
  }) as Conta;

describe('o mês em que a conta começa (inicioDaConta)', () => {
  test('todo mês: o start_month', () => {
    expect(inicioDaConta(conta())).toBe('2026-06-01');
  });
  test('conta antiga sem start_month: o mês em que foi criada, como a lista lê (não o mês aberto na tela)', () => {
    const c = conta({ start_month: null, month: null });
    expect(inicioDaConta(c)).toBe('2026-06-01');
    expect(contaNoMes(c, '2026-06-01', [])).toBe(true);
    expect(contaNoMes({ ...c, start_month: inicioDaConta(c) }, '2026-12-01', [])).toBe(true);
  });
  test('todo mês com month antigo preenchido: vale o start_month, não o month', () => {
    expect(inicioDaConta(conta({ month: '2026-02-01' }))).toBe('2026-06-01');
  });
  test('uma vez: o mês dela, mesmo com um start_month antigo junto', () => {
    const c = conta({ recurring: false, month: '2026-12-01', start_month: '2026-06-01' });
    expect(inicioDaConta(c)).toBe('2026-12-01');
    expect(contaNoMes({ ...c, month: inicioDaConta(c) }, '2026-12-01', [])).toBe(true);
  });
});
