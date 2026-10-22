/* As assinaturas achadas nos gastos: uma vez por mês, valor parecido, ainda viva, e que ainda não é conta */
import { assinaturasNosGastos } from '../src/dados/regras/assinaturas';
import type { Gasto } from '../src/dados/regras/dinheiro';
import type { Conta } from '../src/dados/regras/hoje';

const g = (id: string, title: string, amount: number, day: string, user_id = 'eu'): Gasto => ({ id, user_id, title, amount, category: null, day, private: false, bill_id: null });
const k = '2026-10-01';

test('acha o que se repete uma vez por mês, com valor parecido', () => {
  const gs = [g('1', 'Spotify', 21.9, '2026-08-12'), g('2', 'Spotify', 21.9, '2026-09-12'), g('3', 'spotify', 23.9, '2026-10-12')];
  expect(assinaturasNosGastos(gs, [], 'eu', k)).toEqual([{ chave: 'spotify', titulo: 'spotify', valor: 23.9, dia: 12, meses: ['2026-08-01', '2026-09-01', '2026-10-01'] }]);
});

test('deixa de fora: várias vezes no mês, valor que muda muito, parado há tempo, de outra pessoa, já é conta ou a pessoa disse que não é', () => {
  const gs = [
    g('a', 'Padaria', 10, '2026-09-02'), g('b', 'Padaria', 12, '2026-09-05'), g('c', 'Padaria', 11, '2026-10-03'),
    g('d', 'Farmácia', 30, '2026-09-10'), g('e', 'Farmácia', 90, '2026-10-10'),
    g('f', 'Academia', 99, '2026-06-05'), g('h', 'Academia', 99, '2026-07-05'),
    g('i', 'Uber One', 9.9, '2026-09-01', 'outra'), g('j', 'Uber One', 9.9, '2026-10-01', 'outra'),
    g('l', 'Netflix', 55.9, '2026-09-20'), g('m', 'Netflix', 55.9, '2026-10-20'),
    g('n', 'Disney', 33.9, '2026-09-08'), g('o', 'Disney', 33.9, '2026-10-08'),
  ];
  const contas = [{ id: 'c1', title: 'Netflix', active: true }] as unknown as Conta[];
  expect(assinaturasNosGastos(gs, contas, 'eu', k, ['disney'])).toEqual([]);
});
