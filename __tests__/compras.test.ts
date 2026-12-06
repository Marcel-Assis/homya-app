/* Compras: seção pelo nome, previsão, verba e o item que não entra duas vezes. Hoje é quarta, 21/10/2026. */
import { avisoDaNota, chaveNoTexto, costumaAcabar, lerColado, linhasColadas, eanNorm, emojiDe, fraseVerba, jaNaLista, lerTextoDaNota, lerValor, listasOutras, minhasListas, nomeDaLista, nomeDaNota, nomeDoEan, nomeRepetir, porSecao, previsao, previsaoOutra, produtos, secaoDe, SECOES, sobraDaVerba, totalCarrinho, ultimosPrecos, voltaEm } from '../src/dados/regras/compras';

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
  const fs = [{ id: 'f1', title: 'Feijão', quantity: null, uses: 9 }, { id: 'f2', title: 'Café', quantity: null, uses: 5 }, { id: 'f3', title: 'Ovos', quantity: null, uses: 7 }];
  // o que está no carrinho também sai de "costuma acabar" (não oferece pôr na lista o que já vai ser comprado)
  expect(costumaAcabar(fs, lista).map(f => f.title)).toEqual(['Café']);
});

test('lê o valor escrito', () => {
  expect(lerValor('R$ 12,50')).toBe(12.5);
  expect(lerValor('1.234,5')).toBe(1234.5);
  expect(lerValor('4.000')).toBe(4000); // o ponto de milhar, como no placeholder da renda
  expect(lerValor('1.250.000')).toBe(1250000);
  expect(lerValor('2.5')).toBe(2.5);
  expect(lerValor('')).toBeNull();
  expect(lerValor('abc')).toBeNaN();
});

test('a frase da verba', () => {
  expect(fraseVerba(null)).toBeNull();
  expect(fraseVerba({ verba: 500, usado: 380, sobra: 120, ate: 'até domingo' })).toBe('Sobram R$ 120,00 do limite até domingo');
  expect(fraseVerba({ verba: 500, usado: 530, sobra: -30, ate: 'nesta ida' })).toBe('Passou R$ 30,00 do limite nesta ida');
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

/* ---------- a medida e o preço ---------- */
import {
  chaveDoMercado, comparaUltimo, contaDoItem, diasDeCompra, emCasa, fraseVolta, idDaNota, lerMedida, lerNota, lojaDaNota, marcasDe, moverSecao, nomeDaOrdem, nomeRepeteMercado, nomeVerba,
  ondeMaisBarato, pagoNaNota, porMedida, precoNoCampo, precoPorLoja, proximaIda, proximoMercado, qtdDaNota, quandoMercado, rotuloDoPreco, sequenciaDasSecoes, sobraDaIda, soTotalDe,
  sugestaoRepetir, textoDaLista, textoDaMedida, totalDoItem, trocaDoPreco, ultimoNaMedida, voltaDaLista,
} from '../src/dados/regras/compras';

const ida = (id: string, purchased_on: string, store: string | null = null) => ({ id, purchased_on, store, total: 0, item_count: 0, priced_count: 0, created_by: null });
const pi = (purchase_id: string, title: string, price: number | null, quantity: string | null = null, brand: string | null = null) => ({ id: purchase_id + title + quantity, purchase_id, title, quantity, price, brand });

test('a medida: o texto salvo, os campos e o total', () => {
  expect(lerMedida('2 × 700 g')).toEqual({ qtd: '700', unidade: 'g', embalagens: 2 });
  expect(lerMedida('3 x 1 kg')).toEqual({ qtd: '3', unidade: 'kg', embalagens: 1 });
  expect(lerMedida('1 maço')).toEqual({ qtd: '1 maço', unidade: '', embalagens: 1 });
  expect(textoDaMedida({ qtd: '700', unidade: 'g', embalagens: 2 })).toBe('2 × 700 g');
  const kg = lerMedida('2 kg');
  expect(rotuloDoPreco(kg, false)).toBe('Preço do kg');
  expect(totalDoItem(5.38, kg, false)).toBe(10.76);
  expect(contaDoItem(5.38, kg, false)).toEqual({ conta: '2 kg × R$ 5,38/kg', total: 10.76 });
  const lt = lerMedida('2 L');
  expect(rotuloDoPreco(lt, true)).toBe('Preço dos 2 L');
  expect(trocaDoPreco(lt, true)).toBe('Tenho o preço do litro');
  expect(totalDoItem(12, lerMedida('2 × 2 L'), true)).toBe(24);
});

test('o preço aberto de novo vem como foi digitado, e o pacote de kg vai pelo total', () => {
  expect(precoNoCampo(10.76, lerMedida('2 kg'), false)).toBe(5.38);
  expect(precoNoCampo(24, lerMedida('2 × 2 L'), true)).toBe(12);
  expect(soTotalDe('Arroz', lerMedida('5 kg'))).toBe(true);
  expect(soTotalDe('Frango', lerMedida('2 kg'))).toBe(false);
  expect(soTotalDe('Requeijão', lerMedida('200 g'))).toBe(true);
});

test('a última vez na mesma medida, e a comparação', () => {
  const u = ultimoNaMedida({ preco: 10, qtd: '2 kg' }, lerMedida('1 kg'), false);
  expect(u).toEqual({ valor: 5, suf: '/kg' });
  expect(comparaUltimo(5.5, u)).toEqual({ frase: '10% mais caro que da última vez', tom: 'atrasado' });
  expect(comparaUltimo(5, u)?.frase).toBe('Mesmo preço da última vez');
  expect(comparaUltimo(4, u)?.tom).toBe('feito');
  expect(comparaUltimo(null, u)).toBeNull();
});

test('as marcas da casa, da mais recente', () => {
  const cs = [ida('a', '2026-10-01'), ida('b', '2026-10-15')];
  expect(marcasDe('arroz', [pi('a', 'Arroz', 20, null, 'Camil'), pi('b', 'Arroz', 22, null, 'Tio João'), pi('b', 'Feijão', 8, null, 'Kicaldo')], cs)).toEqual(['Tio João', 'Camil']);
});

test('repetir na lista: o ritmo da casa, a tabela e quando volta', () => {
  const cs = [ida('a', '2026-09-01'), ida('b', '2026-09-11'), ida('c', '2026-09-21')];
  const dias = diasDeCompra('Café', [pi('a', 'Café', 20), pi('b', 'Cafe', 21), pi('c', 'Café', 22)], cs);
  expect(dias).toEqual(['2026-09-01', '2026-09-11', '2026-09-21']);
  expect(sugestaoRepetir(dias, 'Café', 2)).toEqual({ dias: 10, de: 'ritmo' });
  expect(sugestaoRepetir([], 'Pasta de dente', 2)).toEqual({ dias: 15, de: 'tabela', base: 30, n: 2 });
  expect(sugestaoRepetir([], 'Pilha', 2)).toBeNull();
  expect(voltaDaLista(10, '2026-10-15', H)).toEqual({ proxima: '2026-10-25', agora: false });
  expect(voltaDaLista(10, '2026-10-01', H)).toEqual({ proxima: null, agora: true });
  expect(fraseVolta(10, '2026-10-15', H)).toBe('Volta para a lista em 4 dias (10 dias depois da última compra).');
  expect(fraseVolta(0, undefined, H)).toBe('Volta para a lista assim que a compra for finalizada.');
});

test('dia do mercado: a próxima ida fixa', () => {
  expect(proximoMercado('weekly', 6, H)).toBe('2026-10-24'); // quarta → sábado
  expect(proximoMercado('weekly', 3, H)).toBe('2026-10-21'); // hoje é quarta
  expect(proximoMercado('monthly', 5, H)).toBe('2026-11-05');
  expect(proximoMercado('monthly', 31, '2026-11-02')).toBe('2026-11-30');
  expect(nomeRepeteMercado('weekly', 6)).toBe('todo sábado');
  expect(nomeRepeteMercado('weekly', 2)).toBe('toda terça');
  expect(proximaIda({ dia: '2026-10-14', hora: null, repete: 'weekly', val: 3 }, H)).toBe('2026-10-21');
  expect(proximaIda({ dia: '2026-10-14', hora: null, repete: null, val: null }, H)).toBeNull();
  expect(quandoMercado('2026-10-22', '18:00:00', H)).toBe('Amanhã, 18h');
  expect(quandoMercado('2026-10-24', null, H)).toBe('sáb, 24/10');
});

test('a verba: o nome e o limite só desta ida', () => {
  expect(nomeVerba({ valor: 400, periodo: 'week' })).toBe('R$ 400 por semana');
  expect(nomeVerba({ valor: null, periodo: null })).toBe('Sem limite');
  expect(sobraDaIda(150, 120)).toMatchObject({ sobra: 30, ate: 'nesta ida' });
});

test('ordem do mercado: a do mercado, a da casa ou a do app', () => {
  const cs = [ida('a', '2026-10-01', 'Atacadão'), ida('b', '2026-10-15', 'Pão de Açúcar')];
  expect(chaveDoMercado('Atacadão', cs)).toBe('atacadao');
  expect(chaveDoMercado('Atacadão', [cs[0]])).toBe('');
  const o = { '': ['limpeza', 'horti'] };
  const seq = sequenciaDasSecoes(o, 'atacadao');
  expect(seq.slice(0, 3).map(i => SECOES[i].id)).toEqual(['limpeza', 'horti', 'padaria']);
  expect(nomeDaOrdem(o, 'atacadao')).toBe('da casa');
  expect(nomeDaOrdem(null, '')).toBe('do app');
  expect(moverSecao([0, 1, 2], 0, 1)).toEqual([1, 0, 2]);
  expect(moverSecao([0, 1, 2], 0, -1)).toEqual([0, 1, 2]);
});

test('enviar a lista, por seção', () => {
  expect(textoDaLista([item('Sabão em pó'), item('Banana', { quantity: '1 kg' }), item('Leite', { checked: true })], {}, undefined, 'Casa da Ana')).toBe(
    'Lista de compras · Casa da Ana\n\n*Hortifrúti*\n• Banana (1 kg)\n\n*Limpeza*\n• Sabão em pó\n\n_Enviada pelo Homya_\nhttps://homya.app',
  );
  /* com o código da casa, o link abre o convite; colar a lista de volta ignora o rodapé e o link */
  const t = textoDaLista([item('Banana')], {}, undefined, null, 'AB12');
  expect(t).toContain('https://homya.app/?convite=AB12');
  expect(linhasColadas(t).map(x => x.titulo)).toEqual(['Banana']);
  expect(textoDaLista([], {}, undefined, null)).toBe('');
});

test('onde sai mais barato: o último preço de cada mercado, na mesma medida', () => {
  expect(porMedida(10, '2 kg')).toMatchObject({ ck: 'kg', v: 5 });
  expect(porMedida(3, '500 ml')).toMatchObject({ ck: 'L', v: 6 });
  const cs = [ida('a', '2026-10-01', 'Atacadão'), ida('b', '2026-10-15', 'Pão de Açúcar')];
  const its = [pi('a', 'Café', 20, '500 g'), pi('b', 'Café', 24, '500 g'), pi('a', 'Arroz', 25, '5 kg'), pi('b', 'Arroz', 30, '5 kg'), pi('a', 'Leite', 5, '1 L'), pi('b', 'Leite', 5, '1 L')];
  const r = ondeMaisBarato(cs, its, H);
  expect(r.produtos).toBe(3);
  expect(r.melhor?.nome).toBe('Atacadão');
  expect(r.linhas[0]).toMatchObject({ ganhou: 3, n: 3 });
  expect(r.linhas[1].ganhou).toBe(1);
  expect(precoPorLoja([{ dia: '2026-10-15', loja: 'Pão de Açúcar', qtd: '500 g', preco: 24, marca: null }, { dia: '2026-10-01', loja: 'Atacadão', qtd: '500 g', preco: 20, marca: null }]).map(x => x.loja)).toEqual(['Atacadão', 'Pão de Açúcar']);
});

test('Em casa: acabando vem primeiro, e a compra depois de marcado volta para "tem"', () => {
  const f = (title: string, stock: number | null, stock_at: string | null = '2026-10-10T10:00:00') => ({ id: title, title, quantity: null, uses: 1, stock, stock_at });
  const cs = [ida('a', '2026-10-15')];
  const r = emCasa([f('Café', 2), f('Arroz', 1), f('Feijão', 0), f('Leite', 1)], [item('Arroz')], [pi('a', 'Leite', 5)], cs);
  expect(r.map(x => [x.f.title, x.nivel, x.naLista])).toEqual([['Feijão', 0, false], ['Café', 2, false], ['Arroz', 1, true], ['Leite', 2, false]]);
});

test('nota fiscal: a chave do QR, a quantidade e o mesmo código para a mesma nota', () => {
  const chave = '35261012345678000190650010000123451000012345';
  const n = lerNota(`https://www.nfce.fazenda.sp.gov.br/qrcode?p=${chave}|2|1|1|ABC`);
  expect(n).toMatchObject({ chave, uf: 'SP', ano: 2026, mes: 10, cnpj: '12.345.678/0001-90', num: 12345 });
  expect(n?.url).toContain('fazenda.sp.gov.br');
  expect(lerNota('https://exemplo.com/?p=123')).toBeNull();
  expect(lojaDaNota('SUPERMERCADO BOM PRECO LTDA.')).toBe('Supermercado Bom Preco');
  expect(qtdDaNota({ name: 'x', qty: 1.035, unit: 'kg', total: 10 })).toBe('1,035 kg');
  expect(pagoNaNota({ items: [{ name: 'a', total: 10 }, { name: 'b', total: '5.5' }], discount: 1.5 })).toBe(14);
  /* o mesmo que o PWA calcula com crypto.subtle (SHA-256 de "casa|nfce|chave") */
  expect(idDaNota('c', 'k')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(idDaNota('c', 'k')).toBe('6ef3b942-713f-4c2b-9abf-2fe836f4053f');
});

/* ---------- o que faltava do PWA (frente de Compras, 25/10) ---------- */
import { candidatoRepetir, compararComAnterior, passoNoCarrinho, podeAcabar, resumoDaCompra, somarQuantidade, sugestoesAoDigitar } from '../src/dados/regras/compras';

test('Somar ao item da lista: mesma unidade soma, sem quantidade +1, embalagem igual, unidades diferentes não', () => {
  expect(somarQuantidade('2 kg', '1 kg')).toBe('3 kg');
  expect(somarQuantidade('6 un', null)).toBe('7 un');
  expect(somarQuantidade(null, null)).toBe('2 un');
  expect(somarQuantidade('1 kg', null)).toBe('2 kg');
  expect(somarQuantidade('2 × 500 g', null)).toBe('3 × 500 g');
  expect(somarQuantidade('2 × 500 g', '500 g')).toBe('3 × 500 g');
  expect(somarQuantidade('2 kg', '500 g')).toBeNull();
  expect(somarQuantidade('1 maço', null)).toBeNull();
  expect(somarQuantidade('12 rolos', '12 rolos')).toBeNull();
});

test('sugestões ao digitar: pedaço de palavra, sem acento, fora da lista, do mais comprado', () => {
  const fs = [['Papel higiênico', 3], ['Pão de forma', 9], ['Ovos', 5], ['Pão francês', 2]].map(([title, uses]) => ({ id: String(title), title: String(title), quantity: null, uses: Number(uses) }));
  expect(sugestoesAoDigitar(fs, [], 'pa hi').map(f => f.title)).toEqual(['Papel higiênico']);
  expect(sugestoesAoDigitar(fs, [item('Pão de forma')], 'pao').map(f => f.title)).toEqual(['Pão francês']);
  expect(sugestoesAoDigitar(fs, [], '  ')).toEqual([]);
});

test('pode estar acabando: pelo ritmo, com os marcados "Acabando" antes; o que repete ou está na lista fica de fora', () => {
  const cs = [ida('a', '2026-09-01'), ida('b', '2026-09-15'), ida('c', '2026-09-29')];
  const its = ['a', 'b', 'c'].flatMap(p => [pi(p, 'Café', 20, '500 g'), pi(p, 'Arroz', 25, '5 kg')]).concat([pi('c', 'Sabão', 10)]);
  const fs = [{ id: 'f1', title: 'Arroz', quantity: null, uses: 3, repeat_days: 14 }, { id: 'f2', title: 'Leite', quantity: '6 un', uses: 1, stock: 1 }];
  const r = podeAcabar(fs, [], its, cs, '2026-10-12');
  expect(r.map(x => [x.titulo, x.ha])).toEqual([['Leite', null], ['Café', 13]]);
  expect(podeAcabar(fs, [item('Café')], its, cs, '2026-10-12').map(x => x.titulo)).toEqual(['Leite']);
  expect(podeAcabar([], [], its, cs, '2026-10-02')).toEqual([]); // 3 dias de 14: ainda não
});

test('sugestão de repetir: ritmo regular com 3 compras; "Agora não" e o que já repete não voltam', () => {
  const cs = [ida('a', '2026-08-01'), ida('b', '2026-08-29'), ida('c', '2026-09-26'), ida('d', '2026-10-10')];
  const its = [pi('a', 'Óleo de soja', 8), pi('b', 'Óleo de soja', 8), pi('c', 'Óleo de soja', 8), pi('a', 'Sal', 3), pi('d', 'Sal', 3)];
  expect(candidatoRepetir([], [], its, cs)).toMatchObject({ titulo: 'Óleo de soja', dias: 28, n: 3 });
  expect(candidatoRepetir([{ id: 'f', title: 'Óleo de soja', quantity: null, uses: 3, repeat_ask: false }], [], its, cs)).toBeNull();
  expect(candidatoRepetir([], [item('Óleo de soja')], its, cs)).toBeNull();
});

test('resumo da compra: mais caros, mais baratos, sem valor, economia e pontos', () => {
  const cs = [{ ...ida('a', '2026-10-01'), priced_count: 2 }, { ...ida('b', '2026-10-15'), priced_count: 3 }];
  const its = [pi('a', 'Arroz', 30, '5 kg'), pi('a', 'Café', 20, '500 g'), pi('b', 'Arroz', 25, '5 kg'), pi('b', 'Café', 22, '500 g'), pi('b', 'Pão', 8, null), pi('b', 'Leite', null, '1 L')];
  expect(compararComAnterior(its[2], its, cs)).toMatchObject({ antes: 6, agora: 5, suf: '/kg', dif: 5 });
  expect(resumoDaCompra(cs[1], its, cs)).toEqual({ caros: 1, baratos: 1, semValor: 1, economia: 5, pontos: 13 });
  expect(resumoDaCompra(cs[0], its, cs)).toMatchObject({ caros: 0, baratos: 0, economia: 0 });
});

test('− e + no carrinho: passo em un e kg, embalagem em g e L, o total acompanha, mínimo de 1', () => {
  expect(passoNoCarrinho('2 un', 10, 1)).toEqual({ quantity: '3 un', price: 15 });
  expect(passoNoCarrinho(null, null, 1)).toEqual({ quantity: '2 un', price: null });
  expect(passoNoCarrinho('1 kg', 6, -1)).toEqual({ quantity: '0,5 kg', price: 3 });
  expect(passoNoCarrinho('2 L', 9, 1)).toEqual({ quantity: '2 × 2 L', price: 18 });
  expect(passoNoCarrinho('2 × 500 g', 10, -1)).toEqual({ quantity: '500 g', price: 5 });
  expect(passoNoCarrinho('1 un', 5, -1)).toBeNull();
  expect(passoNoCarrinho('500 g', 5, -1)).toBeNull();
  expect(passoNoCarrinho('1 maço', 5, 1)).toBeNull();
});

test('o frequente que só guarda o "Agora não" não aparece em Costuma acabar, Em casa nem nas sugestões', () => {
  const fs = [{ id: 'a', title: 'Óleo de soja', quantity: null, uses: 0, repeat_ask: false }, { id: 'b', title: 'Ovos', quantity: null, uses: 2 }];
  expect(costumaAcabar(fs, []).map(f => f.title)).toEqual(['Ovos']);
  expect(emCasa(fs, [], [], []).map(x => x.f.title)).toEqual(['Ovos']);
  expect(sugestoesAoDigitar(fs, [], 'ol')).toEqual([]);
});

/* ---------- grupo B: Histórico e preços ---------- */
import { buscarProdutos, direcaoDoPreco, medidasDe, mercadoDoMes, nomesParecidos, paraOndeFoi, serieDe } from '../src/dados/regras/compras';

test('mercado do mês: o total, a comparação até o mesmo dia e a média só dos meses fechados', () => {
  const c = (id: string, d: string, total: number) => ({ ...ida(id, d), total });
  const r = mercadoDoMes([c('a', '2026-10-05', 100), c('b', '2026-09-03', 80), c('c', '2026-09-20', 60), c('d', '2026-07-10', 40)], '2026-10-10');
  expect(r).toMatchObject({ nome: 'outubro', total: 100, antes: 'setembro', pct: 25, dia: 10 });
  expect(r.barras.map(b => [b.rotulo, b.v])).toEqual([['jul', 40], ['ago', 0], ['set', 140], ['out', 100]]);
  expect(r.media).toBe(90);
});

test('para onde foi o dinheiro: 5 maiores e Outros, por produto ou por seção, nos últimos 30 dias', () => {
  const cs = [ida('a', '2026-10-05'), ida('v', '2026-08-01')];
  const its = [pi('a', 'Arroz', 30), pi('a', 'Feijão', 10), pi('a', 'Leite', 20), pi('a', 'Queijo', 15), pi('a', 'Café', 25), pi('a', 'Sal', 2), pi('a', 'Açúcar', 3), pi('v', 'Carne', 99)];
  const p = paraOndeFoi(its, cs, '2026-10-10', false);
  expect(p.fatias.map(f => f.nome)).toEqual(['Arroz', 'Café', 'Leite', 'Queijo', 'Feijão', 'Outros']);
  expect(p.total).toBe(105);
  expect(paraOndeFoi(its, cs, '2026-10-10', true).fatias[0]).toMatchObject({ nome: 'Mercearia' });
});

test('preços: a medida, o pacote primeiro, a direção e a busca por marca, mercado e letra trocada', () => {
  const cs = [ida('a', '2026-09-01', 'Atacadão'), ida('b', '2026-10-01', 'Pão de Açúcar')];
  const its = [pi('a', 'Café', 20, '500 g', 'Pilão'), pi('b', 'Café', 22, '500 g', 'Pilão'), pi('a', 'Arroz', 25, '5 kg', 'Tio João'), pi('b', 'Arroz', 30, '1 kg')];
  const ps = produtos(its, cs);
  const cafe = ps.find(p => p.titulo === 'Café')!, arroz = ps.find(p => p.titulo === 'Arroz')!;
  expect(medidasDe(arroz)).toEqual([{ ck: 'kg', nome: 'Por kg' }]);
  const s = serieDe(cafe, 'kg');
  expect(s).toMatchObject({ pacote: 'o pacote de 500 g', ultimo: 22, anterior: 20, primeiro: 20, menor: 20, maior: 22 });
  expect(serieDe(arroz, 'kg')).toMatchObject({ pacote: null, suf: '/kg', ultimo: 30, primeiro: 5 });
  expect(direcaoDoPreco(cafe)).toBe(1);
  expect(buscarProdutos(ps, 'tio joao').map(p => p.titulo)).toEqual(['Arroz']);
  expect(buscarProdutos(ps, 'atacadao').length).toBe(2);
  expect(buscarProdutos(ps, 'aroz').map(p => p.titulo)).toEqual(['Arroz']);
  expect(buscarProdutos(ps, 'xyz')).toEqual([]);
});

test('nomes parecidos: letra trocada junta no mais usado; tamanhos diferentes e o "Não" ficam de fora', () => {
  const its = [pi('a', 'Detergente', 2), pi('b', 'Detergente', 2), pi('c', 'Detegente', 2), pi('a', 'Leite 1 L', 5), pi('a', 'Leite 2 L', 9)];
  const r = nomesParecidos(its);
  expect(r.map(x => [x.de.titulo, x.para.titulo])).toEqual([['Detegente', 'Detergente']]);
  expect(nomesParecidos(its, [r[0].par])).toEqual([]);
});

import { comodoNoTexto, gastoDaCompra, gastoDaCompraFeita, porComodo } from '../src/dados/regras/compras';
import { tipoDoGasto } from '../src/dados/regras/dinheiro';

describe('outras listas: cômodo e gasto (grupo C)', () => {
  const comodos = [
    { id: 'cozinha', n: 'Cozinha' },
    { id: 'banheiro', n: 'Banheiro' },
    { id: 'quartos', n: 'Quartos' },
  ];
  test('comodoNoTexto tira o cômodo do fim, e mantém "de cozinha" no nome', () => {
    expect(comodoNoTexto('espelho pro banheiro', comodos)).toEqual({ titulo: 'espelho', comodo: 'banheiro' });
    expect(comodoNoTexto('Cabide quarto', comodos)).toEqual({ titulo: 'Cabide', comodo: 'quartos' });
    expect(comodoNoTexto('mesa de cozinha', comodos)).toEqual({ titulo: 'mesa de cozinha', comodo: 'cozinha' });
    expect(comodoNoTexto('Tapete para o Banheiro', comodos)).toEqual({ titulo: 'Tapete', comodo: 'banheiro' });
    expect(comodoNoTexto('banheiro', comodos)).toEqual({ titulo: 'banheiro', comodo: null });
    expect(comodoNoTexto('Protetor solar', comodos)).toEqual({ titulo: 'Protetor solar', comodo: null });
  });
  test('porComodo separa na ordem da casa só quando algum item tem cômodo', () => {
    const a = { id: 'a', room: null }, b = { id: 'b', room: 'banheiro' }, c = { id: 'c', room: 'cozinha' }, x = { id: 'x', room: 'apagado' };
    expect(porComodo([a, x], comodos)).toEqual([{ comodo: null, itens: [a, x] }]);
    expect(porComodo([a, b, c, x], comodos).map(g => [g.comodo?.id ?? null, g.itens.map(i => i.id)])).toEqual([
      ['cozinha', ['c']],
      ['banheiro', ['b']],
      [null, ['a', 'x']],
    ]);
  });
  test('gastoDaCompra: só com preço, o tipo pela lista e o quem vê', () => {
    const o = { id: 'o', list: 'Farmácia', title: 'Dipirona', price: 12.5, link: null, done: false, done_at: null, created_by: 'eu', repeat_days: null, repeat_until: null, private: true };
    expect(gastoDaCompra(o, '2026-10-25', tipoDoGasto)).toEqual({ title: 'Dipirona', amount: 12.5, category: 'Saúde', day: '2026-10-25', private: true });
    expect(gastoDaCompra({ ...o, price: null }, '2026-10-25', tipoDoGasto)).toBeNull();
    const gs = [
      { id: 'g1', user_id: 'outro', title: 'Dipirona', amount: 12.5, day: '2026-10-25' },
      { id: 'g2', user_id: 'eu', title: 'Dipirona', amount: 12.5, day: '2026-10-25' },
    ];
    expect(gastoDaCompraFeita(o, gs, 'eu', '2026-10-25')?.id).toBe('g2');
    expect(gastoDaCompraFeita(o, gs, 'eu', '2026-10-24')).toBeNull();
    /* preço de 3 casas: o gasto grava arredondado, e desmarcar ainda o acha */
    const o3 = { ...o, price: 12.499 };
    expect(gastoDaCompra(o3, '2026-10-25', tipoDoGasto)?.amount).toBe(12.5);
    expect(gastoDaCompraFeita(o3, gs, 'eu', '2026-10-25')?.id).toBe('g2');
  });
});

import { gastoDaLista } from '../src/dados/regras/compras';
test('gastoDaLista soma o preço do que foi comprado, mês a mês', () => {
  const o = (title: string, price: number | null, done_at: string | null, list = 'Farmácia') => ({ id: title, list, title, price, link: null, done: !!done_at, done_at, created_by: 'eu', repeat_days: null, repeat_until: null, private: false });
  const g = gastoDaLista([o('A', 10, '2026-10-05T12:00:00'), o('B', 5.5, '2026-10-20T12:00:00'), o('C', 20, '2026-09-10T12:00:00'), o('D', 7, null), o('E', 3, '2026-10-02T12:00:00', 'Pet')], 'Farmácia', '2026-10-25');
  expect(g.total).toBe(15.5);
  expect(g.barras.map(b => b.v)).toEqual([0, 0, 20, 15.5]);
});

import { dietasJuntadas } from '../src/dados/regras/compras';
test('dietasJuntadas aponta os alimentos para o nome que fica', () => {
  const h = (id: string, kind: string, foods: { n: string; prod?: string }[]) => ({ id, kind, cfg: { per: 'w', meals: [{ id: 'm', n: 'Almoço', at: '12:00', foods }] } });
  const r = dietasJuntadas([h('d1', 'diet', [{ n: 'Detegente' }, { n: 'Arroz' }]), h('d2', 'diet', [{ n: 'Arroz' }]), h('x', 'water', [{ n: 'Detegente' }])], ['Detegente'], 'Detergente');
  expect(r.map(x => x.id)).toEqual(['d1']);
  expect((r[0].cfg as { meals: { foods: { prod?: string }[] }[] }).meals[0].foods.map(f => f.prod)).toEqual(['detergente', undefined]);
});

test('a lista colada do WhatsApp vira um item por linha', () => {
  const zap = 'Lista de compras · Casa Verde\n\n*Hortifruti*\n• Banana (6 un)\n• 2 kg de batata\n\n*Frios*\n- [x] Leite\n✅ Queijo\nOvos 30\nbanana\nPara o churrasco:\nhttps://exemplo.com\n\n_Enviada pelo Homya_';
  expect(linhasColadas(zap)).toEqual([
    { titulo: 'Banana', qtd: '6 un', feito: false },
    { titulo: 'Batata', qtd: '2 kg', feito: false },
    { titulo: 'Leite', qtd: null, feito: true },
    { titulo: 'Queijo', qtd: null, feito: true },
    { titulo: 'Ovos', qtd: '30 un', feito: false },
  ]);
  expect(linhasColadas('arroz; feijão; 1. café').map(l => l.titulo)).toEqual(['Arroz', 'Feijão', 'Café']);
});

/* nota fiscal, 29/10: quando a função não lê a Sefaz, o aviso diz o que houve e o texto copiado da página vira os itens */
test('nota fiscal: aviso por motivo e plano B pelo texto colado', () => {
  expect(avisoDaNota('formato')).toMatch(/^O site da nota fiscal mudou.*A equipe já foi avisada\. Escreva o total/);
  expect(avisoDaNota(null)).toMatch(/^Não deu para ler os itens desta nota agora\. Escreva o total/);
  expect(avisoDaNota('rede')).toMatch(/^Sem internet/);
  expect(avisoDaNota('bloqueado')).toMatch(/^O site da nota fiscal não aceitou esta internet\. Tente com outra/);
  expect(avisoDaNota('NFC-e não encontrada')).toBe('O site da nota fiscal respondeu: NFC-e não encontrada.');
  const sp = lerTextoDaNota(`SENDAS DISTRIBUIDORA S/A
CNPJ: 06.057.223/0001-71
BANANA PRATA KG (Código: 2051 )
Qtde.:1,035 UN: KG Vl. Unit.: 5,99	Vl. Total
6,20
LEITE UHT INT 1L (Código: 7891000100103 )
Qtde.:12 UN: UN Vl. Unit.: 4,49	Vl. Total
53,88
Valor total R$: 60,08
Descontos R$: 1,08
Valor a pagar R$: 59,00
Emissão: 14/10/2026 18:22:33`);
  expect(sp?.items.map(i => [i.name, i.qty, i.unit, i.total])).toEqual([['BANANA PRATA KG', 1.035, 'kg', 6.2], ['LEITE UHT INT 1L', 12, 'un', 53.88]]);
  expect(sp).toMatchObject({ date: '2026-10-14', discount: 1.08, paid: 59 });
  expect(sp?.items[1].ean).toBe('7891000100103');
  const mg = lerTextoDaNota('TOMATE ITALIANO (Código: 123) Qtde total de ítens: 0.8150 UN: KG Valor total R$: R$ 7,33\nARROZ 5KG (Código: 9) Qtde total de ítens: 1.0000 UN: UN Valor total R$: R$ 27,90');
  expect(mg?.items.map(i => [i.name, i.qty, i.total])).toEqual([['TOMATE ITALIANO', 0.815, 7.33], ['ARROZ 5KG', 1, 27.9]]);
  // RJ: unidade com número colado ("UN: UN0001Vl. Unit.") e o código quebrando a linha
  const rj = lerTextoDaNota('ROSQUINHA MABEL BANANA E CANELA 300G (Código: 24268 )\nQtde.:1 UN: UN0001Vl. Unit.: 5,99\tVl. Total\n5,99\nGOMA MASCAR TRIDENT MELANCIA 8G (Código:\n21805 )\nQtde.:1 UN: UN0001Vl. Unit.: 3,99\tVl. Total\n3,99\nValor a pagar R$: 9,98');
  expect(rj?.items.map(i => [i.name, i.unit, i.total])).toEqual([['ROSQUINHA MABEL BANANA E CANELA 300G', 'un', 5.99], ['GOMA MASCAR TRIDENT MELANCIA 8G', 'un', 3.99]]);
  expect(lerTextoDaNota('texto qualquer')).toBeNull();
});

/* Minhas listas (Eu, Gus 31/10): só as suas "Só eu", com quantos itens faltam */
test('minhasListas pega só as listas Só eu de quem criou', () => {
  const o = (list: string, title: string, x = {}) => ({ id: list + title, list, title, price: null, link: null, done: false, done_at: null, created_by: 'eu', repeat_days: null, repeat_until: null, private: true, ...x });
  const os = [o('Meu mercado', 'Whey'), o('Meu mercado', 'Café', { done: true }), o('Farmácia', 'Dipirona', { private: false }), o('Presentes', 'Livro', { created_by: 'outra' }), o('Roupas', 'Tênis')];
  expect(minhasListas(os, 'eu')).toEqual([
    { lista: 'Meu mercado', falta: 1 },
    { lista: 'Roupas', falta: 1 },
  ]);
  expect(minhasListas(os, null)).toEqual([]);
});

test('nota: o campo único aceita o link do QR ou o texto da página, e explica o link da página sem a chave', () => {
  const texto = `SENDAS DISTRIBUIDORA S/A
BANANA PRATA KG (Código: 2051 )
Qtde.:1,035 UN: KG Vl. Unit.: 5,99	Vl. Total
6,20
Chave de acesso:
3526 1006 0572 2300 0171 6500 1000 0123 4510 0001 2345`;
  expect(chaveNoTexto(texto)).toBe('35261006057223000171650010000123451000012345');
  const r = lerColado(texto);
  expect('lida' in r && r.lida.chave === '35261006057223000171650010000123451000012345' && r.nota?.items.length === 1).toBe(true);
  expect(lerColado('BANANA (Código: 1 )\nQtde.:1 UN: UN Vl. Unit.: 2,00 Vl. Total 2,00')).toEqual({ erro: expect.stringMatching(/não a chave/) });
  const q = lerColado('https://www.nfce.fazenda.sp.gov.br/qrcode?p=35261006057223000171650010000123451000012345|2|1|1|ABC');
  expect('lida' in q && q.nota === null && q.lida.uf === 'SP').toBe(true);
  expect(lerColado('https://consultadfe.fazenda.rj.gov.br/consultaNFCe/ResultadoConsulta.faces')).toEqual({ erro: expect.stringMatching(/sem a chave/) });
  expect(lerColado('https://exemplo.com')).toEqual({ erro: expect.stringMatching(/não é de uma nota/) });
});
