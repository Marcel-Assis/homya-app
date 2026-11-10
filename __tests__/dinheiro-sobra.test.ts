/* Ajustes do Dinheiro pedidos pelo Gus em 10/11: a previsão do mercado que a casa desliga e a conta nova que repetiria outra.
   Hoje é quarta, 21/10/2026. */
import { conferirBanco, contaRepetida, totalDoMes, type DadosDinheiro } from '../src/dados/regras/dinheiro';
import type { Conta, Pagamento } from '../src/dados/regras/hoje';

const H = '2026-10-21', OUT = '2026-10-01', NOV = '2026-11-01', EU = 'eu';
const conta = (id: string, o: Partial<Conta> = {}): Conta => ({
  id, title: id, amount: 100, due_day: 10, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-10-01',
  assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-10-01T12:00:00Z', created_by: EU, ...o,
});
const ida = (id: string, total: number, purchased_on: string) => ({ id, purchased_on, store: null, total, item_count: 1, priced_count: 1, created_by: EU });
const base = (o: Partial<DadosDinheiro> = {}): DadosDinheiro => ({
  contas: [], pagamentos: [], idas: [], gastos: [], rendas: [{ user_id: EU, amount: 3000, shared: true, currency: null, months: {} }], extras: [], aportes: [], partes: [], acertos: [],
  carros: [], abastecimentos: [], itensCarro: [], cotacao: null, dividirMercado: false, membros: [{ user_id: EU, display_name: 'Gus', avatar: null }], ...o,
});

test('sem a previsão, o mês atual conta só o mercado já comprado', () => {
  const idas = [ida('a', 100, '2026-10-05'), ida('b', 500, '2026-09-12')];
  const com = totalDoMes(base({ idas }), OUT, EU, H);
  expect(com.mercado).toBe(500); // ao menos o do mês passado
  expect(com.mercadoPrevisto).toBe(true);
  const sem = totalDoMes(base({ idas, previsaoMercado: false }), OUT, EU, H);
  expect(sem.mercado).toBe(100);
  expect(sem.mercadoPrevisto).toBe(false);
  expect(sem.sobra).toBe(3000 - 100);
});

test('a conta nova com o nome de outra que já vale no mês avisa antes de duplicar', () => {
  const ps: Pagamento[] = [];
  const luz = conta('luz', { title: 'Luz' });
  expect(contaRepetida([luz], 'luz ', NOV, ps, 'casa')?.id).toBe('luz'); // todo mês desde outubro: já está em novembro
  expect(contaRepetida([luz], 'Água', NOV, ps, 'casa')).toBeNull();
  expect(contaRepetida([luz], 'Luz', NOV, ps, '')).toBeNull(); // outro bolso (Pessoal)
  const uma = conta('gas', { title: 'Gás', recurring: false, month: OUT });
  expect(contaRepetida([uma], 'Gas', NOV, ps, 'casa')).toBeNull(); // a de uma vez ficou em outubro
  expect(contaRepetida([uma], 'gás', OUT, ps, 'casa')?.id).toBe('gas');
  expect(contaRepetida([conta('x', { title: 'Luz', active: false })], 'Luz', NOV, ps, 'casa')).toBeNull(); // encerrada
});

test('conferir com o banco: a diferença vira gasto ou entrada', () => {
  // o caso do Gus (10/11): entrou 1.342,54, saíram 460,80 no Homya e o banco tem 668,66
  const E = { totalEntrou: 1342.54, totalSaiu: 460.8 };
  expect(conferirBanco(E, 668.66)).toEqual({ app: 881.74, v: 213.08, tipo: 'gasto' });
  expect(conferirBanco(E, 900, 10)).toEqual({ app: 891.74, v: 8.26, tipo: 'entrada' });
  expect(conferirBanco(E, 881.74)).toEqual({ app: 881.74, v: 0, tipo: 'igual' });
});
