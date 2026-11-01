/* Registrar compra (o que a pessoa já sabe quanto foi) e preço por mercado. Hoje é domingo, 01/11/2026. */
import {
  chavesDoVisto, deProduto, lojasParaComparar, nomesDasLojas, precoPorLoja, precoDoItemNaLoja, precosPorLoja, previsaoNaLoja, produtos, somaDoRegistro, TOTAL_DA_COMPRA, totalQueSobra, ultimosPrecos,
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

test('o preço visto entra no mercado dele, e o mais novo vale', () => {
  const v = [
    { pkey: 'coca cola', skey: 'mercadinho y', title: 'Coca cola', store: 'Mercadinho Y', price: 11.9, quantity: null, seen_on: '2026-10-30' },
    { pkey: 'leite', skey: 'atacadao', title: 'Leite', store: 'Atacadão', price: 5.2, quantity: '1 L', seen_on: '2026-10-29' },
    { pkey: 'cafe', skey: 'atacadao', title: 'Café', store: 'Atacadão', price: 18, quantity: '500 g', seen_on: '2026-10-01' },
  ];
  const m = precosPorLoja(its, cs, v);
  expect(m.get('mercadinho y')!.get('coca cola')).toMatchObject({ preco: 11.9, visto: true });
  expect(m.get('atacadao')!.get('leite')).toMatchObject({ preco: 5.2, visto: true });
  expect(m.get('atacadao')!.get('cafe')).toMatchObject({ preco: 19.9 });
  expect(nomesDasLojas(cs, v).get('mercadinho y')).toBe('Mercadinho Y');
  expect(chavesDoVisto('Coca-Cola', 'Mercadinho Ý')).toEqual({ pkey: 'coca cola', skey: 'mercadinho y' });
});

test('o mercado só de preços vistos entra na comparação com 3 produtos', () => {
  const v = ['Leite', 'Arroz', 'Café'].map(t => ({ pkey: t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), skey: 'feira', title: t, store: 'Feira', price: 9, quantity: null, seen_on: '2026-10-31' }));
  const m = precosPorLoja(its, cs, v);
  expect(lojasParaComparar(cs, m, H, v).map(l => l.k)).toEqual(['atacadao', 'pao de acucar', 'feira']);
});

test('o preço do produto em cada mercado mostra o que foi visto', () => {
  const r = precoPorLoja([
    { dia: '2026-10-30', loja: 'Mercadinho Y', qtd: null, preco: 11.9, marca: null, visto: true },
    { dia: '2026-10-28', loja: 'Mercadinho X', qtd: null, preco: 9.9, marca: null },
  ]);
  expect(r.map(x => [x.loja, x.visto])).toEqual([['Mercadinho X', false], ['Mercadinho Y', true]]);
});

describe('pacotes iguais', () => {
  const { contaPacotes, textoDosPacotes } = require('@/dados/regras/compras');
  it('500 g × 3 vira "3 × 500 g"', () => {
    const c = contaPacotes('500 g');
    expect(c.n).toBe(1);
    expect(textoDosPacotes(c.base, 3, '500 g')).toBe('3 × 500 g');
  });
  it('lê os pacotes que já estavam', () => {
    expect(contaPacotes('2 × 1 L').n).toBe(2);
  });
  it('sem medida vira unidades', () => {
    const c = contaPacotes(null);
    expect(textoDosPacotes(c.base, 3, null)).toBe('3 un');
    expect(textoDosPacotes(c.base, 1, null)).toBe(null);
  });
  it('unidade soma', () => {
    const c = contaPacotes('2 un');
    expect(c.n).toBe(2);
    expect(textoDosPacotes(c.base, 4, '2 un')).toBe('4 un');
  });
  it('kg e texto solto não têm contador', () => {
    expect(contaPacotes('1,5 kg')).toBeNull();
    expect(contaPacotes('1 maço')).toBeNull();
  });
});
