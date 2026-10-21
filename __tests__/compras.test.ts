/* Compras: seção pelo nome, previsão, verba e o item que não entra duas vezes. Hoje é quarta, 21/10/2026. */
import { costumaAcabar, eanNorm, emojiDe, fraseVerba, jaNaLista, lerValor, listasOutras, nomeDaLista, nomeDaNota, nomeDoEan, nomeRepetir, porSecao, previsao, previsaoOutra, produtos, secaoDe, SECOES, sobraDaVerba, totalCarrinho, ultimosPrecos, voltaEm } from '../src/dados/regras/compras';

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

test('outras listas: o nome da lista, quando volta e a previsão', () => {
  const o = (title: string, x = {}) => ({ id: title, list: 'Farmácia', title, price: null, link: null, done: false, done_at: null, created_by: 'eu', repeat_days: null, repeat_until: null, private: false, ...x });
  const os = [o('Dipirona', { price: 12.5 }), o('Protetor solar'), o('Protetor solar', { id: 'p0', done: true, done_at: '2026-10-01T12:00:00', price: 59.9, repeat_days: 30 }), o('Livro', { list: 'Livros' })];
  expect(listasOutras(os)).toEqual(['Farmácia', 'Livros']);
  expect(nomeDaLista(' farmacia ', os)).toBe('Farmácia');
  expect(nomeDaLista('Pet', os)).toBe('Pet');
  expect(voltaEm(os[2])).toBe('2026-10-31');
  expect(voltaEm({ ...os[2], repeat_until: '2026-10-20' })).toBeNull();
  expect(nomeRepetir(30)).toBe('todo mês');
  expect(previsaoOutra(os, 'Farmácia', new Map())).toEqual({ total: 72.4, conhecidos: 2, de: 2 });
});

test('preços: cada produto com as vezes que a casa comprou, e a busca', () => {
  const cs = [{ id: 'a', purchased_on: '2026-10-01', store: 'Atacadão', total: 0, item_count: 0, priced_count: 0, created_by: null }, { id: 'b', purchased_on: '2026-10-15', store: 'Pão de Açúcar', total: 0, item_count: 0, priced_count: 0, created_by: null }];
  const it = (purchase_id: string, title: string, price: number | null) => ({ id: purchase_id + title, purchase_id, title, quantity: null, price });
  const ps = produtos([it('a', 'Café', 20), it('b', 'Café', 22), it('b', 'Feijão', 8), it('a', 'Leite', null)], cs);
  expect(ps.map(p => p.titulo)).toEqual(['Café', 'Feijão']);
  expect(ps[0]).toMatchObject({ menor: 20, media: 21 });
  expect(ps[0].vezes[0]).toMatchObject({ dia: '2026-10-15', loja: 'Pão de Açúcar', preco: 22 });
  expect(produtos([it('a', 'Café', 20), it('b', 'Feijão', 8)], cs, 'cafe').map(p => p.titulo)).toEqual(['Café']);
});

test('código de barras: confere o dígito e acha o nome', () => {
  expect(eanNorm('7891000100103')).toBe('7891000100103');
  expect(eanNorm('7891000100104')).toBeNull();
  expect(eanNorm('036000291452')).toBe('0036000291452');
  expect(eanNorm('abc')).toBeNull();
  expect(nomeDoEan('789', { '789': 'Leite' }, [])).toBe('Leite');
  expect(nomeDoEan('790', {}, [{ id: 'i', purchase_id: 'a', title: 'Café', quantity: null, price: 1, ean: '790' }])).toBe('Café');
  expect(nomeDaNota('LEITE INTEGRAL 1L  UN')).toBe('Leite integral 1l');
});
