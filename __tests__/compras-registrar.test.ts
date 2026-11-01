/* Registrar compra (o que a pessoa já sabe quanto foi) e preço por mercado. Hoje é domingo, 01/11/2026. */
import {
  deProduto, lojasParaComparar, precoDoItemNaLoja, precosPorLoja, previsaoNaLoja, produtos, somaDoRegistro, TOTAL_DA_COMPRA, totalQueSobra, ultimosPrecos,
} from '../src/dados/regras/compras';

const H = '2026-11-01';
const ida = (id: string, purchased_on: string, store: string | null = null) => ({ id, purchased_on, store, total: 0, item_count: 0, priced_count: 0, created_by: null });
const pi = (purchase_id: string, title: string, price: number | null, quantity: string | null = null) => ({ id: purchase_id + title, purchase_id, title, quantity, price, brand: null });
const item = (title: string) => ({ id: title, title, quantity: null, checked: false });

const cs = [ida('a1', '2026-10-28', 'Atacadão'), ida('p1', '2026-10-20', 'Pão de Açúcar'), ida('a0', '2026-10-10', 'atacadão ')];
const its = [
  pi('a1', 'Leite', 4.79, '1 L'), pi('a1', 'Arroz', 24.9, '5 kg'), pi('a1', 'Café', 19.9, '500 g'),
  pi('p1', 'Leite', 5.99, '1 L'), pi('p1', 'Arroz', 27.9, '5 kg'), pi('p1', 'Café', 17.49, '500 g'), pi('p1', 'Queijo', 21.9, '300 g'),
  pi('a0', 'Leite', 3.99, '1 L'), pi('a0', 'Banana', 6.49, '1 kg'),
];

test('o total da compra não é produto: fica fora dos preços', () => {
  const com = [...its, pi('t', TOTAL_DA_COMPRA, 230)];
  const cs2 = [...cs, ida('t', '2026-10-30', 'Atacadão')];
  expect(deProduto({ title: 'Total da compra' })).toBe(false);
  expect(ultimosPrecos(com, cs2).has('total compra')).toBe(false);
  expect(produtos(com, cs2).some(p => p.titulo === TOTAL_DA_COMPRA)).toBe(false);
  expect(precosPorLoja(com, cs2).get('atacadao')!.size).toBe(4);
});

test('a soma do registro e o total que sobra quando um item ganha preço', () => {
  expect(somaDoRegistro([{ price: 9.58 }, { price: null }, { price: 24.9 }])).toBe(34.48);
  const c = [pi('t', TOTAL_DA_COMPRA, 230), pi('t', 'Leite', null)];
  expect(totalQueSobra(c, 't', 'tLeite', 10)).toBe(220);
  expect(totalQueSobra(c, 't', 'tLeite', 500)).toBe(0);
  expect(totalQueSobra(c, 't', 'tTotal da compra', 10)).toBeNull();
  expect(totalQueSobra([pi('x', 'Leite', 5)], 'x', 'xLeite', 6)).toBeNull();
});

test('o último preço de cada produto em cada mercado, pelo nome sem acento', () => {
  const m = precosPorLoja(its, cs);
  expect(m.get('atacadao')!.get('leite')).toMatchObject({ preco: 4.79, dia: '2026-10-28' });
  expect(m.get('atacadao')!.get('banana')!.preco).toBe(6.49);
  expect(m.get('pao de acucar')!.get('cafe')!.preco).toBe(17.49);
});

test('mercados para comparar: com 3 produtos ou mais, o mais frequente primeiro', () => {
  const m = precosPorLoja(its, cs);
  expect(lojasParaComparar(cs, m, H).map(l => l.k)).toEqual(['atacadao', 'pao de acucar']);
  expect(lojasParaComparar([...cs, ida('z', '2026-10-30', 'Feira')], precosPorLoja([...its, pi('z', 'Alface', 3)], [...cs, ida('z', '2026-10-30', 'Feira')]), H).map(l => l.k)).not.toContain('feira');
});

test('o item num mercado: o preço de lá e onde é mais barato', () => {
  const m = precosPorLoja(its, cs), lojas = lojasParaComparar(cs, m, H);
  expect(precoDoItemNaLoja('Café', 'atacadao', m, lojas)).toMatchObject({ aqui: { preco: 19.9 }, melhor: { nome: 'Pão de Açúcar', preco: 17.49 } });
  expect(precoDoItemNaLoja('Leite', 'atacadao', m, lojas).melhor).toBeNull();
  expect(precoDoItemNaLoja('Queijo', 'atacadao', m, lojas)).toEqual({ aqui: null, melhor: null });
});

test('previsão num mercado: o preço de lá, senão o da última vez; quantos são mais baratos ali', () => {
  const m = precosPorLoja(its, cs), lojas = lojasParaComparar(cs, m, H), g = ultimosPrecos(its, cs);
  const lista = [item('Leite'), item('Arroz'), item('Café'), item('Queijo'), item('Pilhas')];
  expect(previsaoNaLoja(lista, 'atacadao', m, g, lojas)).toEqual({ total: 71.49, conhecidos: 4, de: 5, aqui: 3, comparados: 3, baratos: 2 });
  expect(previsaoNaLoja(lista, 'pao de acucar', m, g, lojas)).toMatchObject({ total: 73.28, aqui: 4, comparados: 3, baratos: 1 });
});
