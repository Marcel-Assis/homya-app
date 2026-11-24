import { cfgDosLivros } from '@/dados/regras/habitos/leitura';
import { type Habito } from '@/dados/regras/habitos/base';
import { temTeste } from '@/dados/regras/loja';

const { TextEncoder } = require('node:util') as { TextEncoder: typeof globalThis.TextEncoder };

test('V05 IA-039: conservar os metadados da biblioteca ao guardar configuração', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'TextEncoder');
  Object.defineProperty(globalThis, 'TextEncoder', { configurable: true, value: TextEncoder });
  try {
    const books = Array.from({ length: 70 }, (_, i) => ({ id: `b${i}`, t: 'Teste', done: '2026-11-24' }));
    const habit = { cfg: {} } as Habito;
    expect(cfgDosLivros(habit, books.slice(0, 2), null).books).toEqual(books.slice(0, 2));
    const config = cfgDosLivros(habit, books, null);
    console.info('V05', { count: config.books.length, first: config.books[0]?.id, bytes: new TextEncoder().encode(JSON.stringify(config)).length });
    expect(config.books.map(book => book.id)).toEqual(books.map(book => book.id));
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'TextEncoder', descriptor);
    else Reflect.deleteProperty(globalThis, 'TextEncoder');
  }
});

test('V06 IA-098: o predicado reconhece oferta sem consultar elegibilidade', () => {
  const product = { identifier: 'plus_mes', product: { priceString: 'R$ 10,00', introPrice: { price: 0 } } };
  expect(temTeste(null)).toBe(false);
  expect(temTeste({ ...product, product: { ...product.product, introPrice: { price: 1 } } })).toBe(false);
  expect(temTeste(product)).toBe(true);
});

test('V09 IA-009: o planejador devolve atualização 1 → 3 separada das inclusões', () => {
  const { DIETA, planoDaLista, avisoDoPlano } = require('@/dados/regras/habitos/dieta') as typeof import('@/dados/regras/habitos/dieta');
  const cfg = { ...DIETA, wd: [1], meals: [{ id: 'ref', n: 'Teste', at: '', foods: [{ id: 'a', n: 'Arroz', q: 3000, cz: false, u: 'g' as const }] }] };
  const plan = planoDaLista(cfg, 'w', [], [{ id: 's1', title: 'Arroz', quantity: '1 kg', checked: false }], new Set());
  expect(plan.add).toHaveLength(0);
  expect(plan.up).toEqual([{ id: 's1', title: 'Arroz', de: '1 kg', para: '3 kg' }]);
  expect(avisoDoPlano(plan)).toContain('1 kg → 3 kg');
});
