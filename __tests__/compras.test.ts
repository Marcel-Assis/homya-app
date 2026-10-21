/* Compras: seção pelo nome, previsão, verba e o item que não entra duas vezes. Hoje é quarta, 21/10/2026. */
import { costumaAcabar, emojiDe, fraseVerba, jaNaLista, lerValor, porSecao, previsao, secaoDe, SECOES, sobraDaVerba, totalCarrinho, ultimosPrecos } from '../src/dados/regras/compras';

const H = '2026-10-21';
const item = (title: string, o = {}) => ({ id: title, title, quantity: null, checked: false, ...o });

test('a seção vem do nome, e a escolha da casa vale mais', () => {
  expect(SECOES[secaoDe('Leite')].id).toBe('frios');
  expect(SECOES[secaoDe('Leite condensado')].id).toBe('mercearia');
  expect(SECOES[secaoDe('Papel higiênico')].id).toBe('higiene');
  expect(SECOES[secaoDe('Pilhas')].id).toBe('outros');
  expect(SECOES[secaoDe('Leite', { leite: 'bebidas' })].id).toBe('bebidas');
});

test('a lista sai na ordem do corredor', () => {
  expect(porSecao([item('Sabão em pó'), item('Banana'), item('Pão')]).map(g => g.secao.id)).toEqual(['horti', 'padaria', 'limpeza']);
});

test('previsão pelo último preço pago de cada produto', () => {
  const compras = [{ id: 'a', purchased_on: '2026-10-01', store: null, total: 0, item_count: 0, priced_count: 0, created_by: null }, { id: 'b', purchased_on: '2026-10-15', store: null, total: 0, item_count: 0, priced_count: 0, created_by: null }];
  const itens = [{ id: '1', purchase_id: 'a', title: 'Ovos', quantity: '30 un', price: 19 }, { id: '2', purchase_id: 'b', title: 'Ovo', quantity: '30 un', price: 21.9 }];
  const p = ultimosPrecos(itens, compras);
  expect(p.get('ovo')?.preco).toBe(21.9);
  expect(previsao([item('ovos'), item('Pilhas')], p)).toEqual({ total: 21.9, conhecidos: 1, de: 2 });
});

test('verba: por ida conta só o carrinho; por semana conta as compras da semana', () => {
  expect(sobraDaVerba({ valor: 300, periodo: null }, 120, [], H)).toMatchObject({ sobra: 180, ate: 'nesta ida' });
  const c = [{ id: 'x', purchased_on: '2026-10-19', store: null, total: 100, item_count: 1, priced_count: 1, created_by: null }, { id: 'y', purchased_on: '2026-10-12', store: null, total: 999, item_count: 1, priced_count: 1, created_by: null }];
  expect(sobraDaVerba({ valor: 300, periodo: 'week' }, 50, c, H)).toMatchObject({ usado: 150, sobra: 150, ate: 'até domingo' });
  expect(sobraDaVerba({ valor: null, periodo: null }, 50, c, H)).toBeNull();
});

test('o carrinho soma só o que tem preço', () => {
  expect(totalCarrinho([item('A', { checked: true, price: 10.5 }), item('B', { checked: true }), item('C', { price: 99 })])).toBe(10.5);
});

test('o mesmo item não entra duas vezes, e o que já está na lista sai de "costuma acabar"', () => {
  const lista = [item('Feijão'), item('Ovos', { checked: true })];
  expect(jaNaLista('feijao', lista)?.id).toBe('Feijão');
  expect(jaNaLista('ovo', lista)).toBeNull(); // no carrinho não conta
  const fs = [{ id: 'f1', title: 'Feijão', quantity: null, uses: 9 }, { id: 'f2', title: 'Café', quantity: null, uses: 5 }];
  expect(costumaAcabar(fs, lista).map(f => f.title)).toEqual(['Café']);
});

test('lê o valor escrito', () => {
  expect(lerValor('R$ 12,50')).toBe(12.5);
  expect(lerValor('1.234,5')).toBe(1234.5);
  expect(lerValor('')).toBeNull();
  expect(lerValor('abc')).toBeNaN();
});

test('a frase da verba', () => {
  expect(fraseVerba(null)).toBeNull();
  expect(fraseVerba({ verba: 500, usado: 380, sobra: 120, ate: 'até domingo' })).toBe('Sobram R$ 120,00 da verba até domingo');
  expect(fraseVerba({ verba: 500, usado: 530, sobra: -30, ate: 'nesta ida' })).toBe('Passou R$ 30,00 da verba nesta ida');
});

test('o desenho do item: o do produto, senão o do corredor', () => {
  expect(emojiDe('Banana prata')).toBe('🍌');
  expect(emojiDe('Pão de forma')).toBe('🍞');
  expect(emojiDe('Papel higiênico')).toBe('🧻');
  expect(emojiDe('Rúcula')).toBe('🥬');
  expect(emojiDe('Pilha AA')).toBe('📦');
});
