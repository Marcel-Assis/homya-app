/* De quanto em quanto tempo a casa compra cada coisa (Gus 11/12/2026). Hoje é 11/12/2026. */
import { fraseDoHa, fraseDoRitmo, juntarNomes, ritmoDeCompra } from '../src/dados/regras/ritmo';

const H = '2026-12-11';
const ida = (id: string, purchased_on: string, created_by: string | null = 'eu') => ({ id, purchased_on, store: null, total: 0, item_count: 1, priced_count: 1, created_by });
const pi = (purchase_id: string, title: string, price: number | null = null) => ({ id: `${purchase_id}-${title}`, purchase_id, title, quantity: '1 un', price });
const item = (title: string) => ({ id: title, title, quantity: null, checked: false });

const cs = [ida('a', '2026-07-08'), ida('b', '2026-08-09', 'ana'), ida('c', '2026-09-07'), ida('d', '2026-10-14', 'ana'), ida('e', '2026-11-13'), ida('f', '2026-12-08')];
const its = [
  pi('a', 'Desodorante', 17.5), pi('b', 'Desodorante'), pi('c', 'Desodorante'), pi('d', 'Desodorante'), pi('e', 'Desodorante', 18.9),
  pi('e', 'Arroz'), pi('f', 'Arroz'),
  pi('d', 'Shampoo'),
  pi('e', 'Total da compra', 300), pi('f', 'Total da compra', 120),
];

test('o intervalo médio, há quanto tempo, quanto falta e as datas', () => {
  const { ritmos } = ritmoDeCompra([], [], its, cs, H);
  const d = ritmos.find(r => r.titulo === 'Desodorante')!;
  expect(d).toMatchObject({ dias: 32, ha: 28, falta: 4, logo: true, menor: 29, maior: 37, proxima: '2026-12-15', preco: 18.9, quem: 'eu', quemVezes: 3, certinho: true });
  expect(d.intervalos).toEqual([32, 29, 37, 30]);
  expect(d.datas).toHaveLength(5);
});

test('o que deve acabar logo vem antes; com 1 compra, fica em Ainda aprendendo; o Total da compra fica fora', () => {
  const { ritmos, aprendendo } = ritmoDeCompra([], [], its, cs, H);
  expect(ritmos.map(r => r.titulo)).toEqual(['Desodorante', 'Arroz']);
  expect(ritmos[1]).toMatchObject({ dias: 25, ha: 3, logo: false });
  expect(aprendendo).toEqual([{ chave: 'shampoo', titulo: 'Shampoo', ha: 58 }]);
});

test('na lista e o que já volta sozinho ficam marcados', () => {
  const fs = [{ id: 'f', title: 'Arroz', quantity: null, uses: 2, repeat_days: 25 }];
  const { ritmos } = ritmoDeCompra(fs, [item('desodorante')], its, cs, H);
  expect(ritmos.find(r => r.titulo === 'Desodorante')?.naLista).toBe(true);
  expect(ritmos.find(r => r.titulo === 'Arroz')?.volta).toBe(true);
});

test('as frases em linguagem simples', () => {
  expect(fraseDoRitmo({ falta: 4, logo: true })).toBe('deve acabar em ~4 dias');
  expect(fraseDoRitmo({ falta: 15, logo: false })).toBe('acaba em ~15 dias');
  expect(fraseDoRitmo({ falta: 1, logo: true })).toBe('deve acabar amanhã');
  expect(fraseDoRitmo({ falta: -1, logo: true })).toBe('passou 1 dia do costume');
  expect(fraseDoHa(28)).toBe('comprou há 28 dias');
  expect(juntarNomes(['Papel higiênico', 'Café', 'Ração do Thor'])).toBe('Papel higiênico, café e ração do Thor');
});
