/* Compras na Homya Seda (Gus, 04/12/2026): o cartão "Para comprar" e as sugestões do campo da IA. */
import { cartaoDoMercado, numerosDoMercado, sugestoesDasCompras } from '../src/dados/regras/comprasSeda';

describe('o cartão Para comprar', () => {
  test('lista vazia: em dia', () => {
    expect(cartaoDoMercado({ itens: 0, total: null, sobra: null })).toEqual({ rotulo: 'PARA COMPRAR', numero: 'Lista em dia', previsto: false, pilula: { tom: 'ok', texto: 'nada faltando' } });
  });
  test('abrindo a lista', () => {
    expect(cartaoDoMercado({ itens: 0, total: null, sobra: null, abrindo: true }).numero).toBe('Abrindo a lista…');
  });
  test('sem preço: o número de itens', () => {
    expect(cartaoDoMercado({ itens: 1, total: null, sobra: 300 })).toMatchObject({ rotulo: 'PARA COMPRAR · 1 ITEM', numero: '1 item', previsto: false, pilula: null });
  });
  test('com preço e verba: cabe ou passa', () => {
    expect(cartaoDoMercado({ itens: 12, total: 182.4, sobra: 300 })).toEqual({ rotulo: 'PARA COMPRAR · 12 ITENS', numero: '~R$ 182', previsto: true, pilula: { tom: 'ok', texto: 'cabe no limite' } });
    expect(cartaoDoMercado({ itens: 12, total: 1340, sobra: 300 })).toMatchObject({ numero: '~R$ 1.340', pilula: { tom: 'erro', texto: 'passa R$ 1.040 do limite' } });
  });
  test('com preço e sem verba: sem pílula', () => {
    expect(cartaoDoMercado({ itens: 3, total: 50, sobra: null }).pilula).toBeNull();
  });
});

test('sugestões do campo da IA', () => {
  expect(sugestoesDasCompras({ acabando: 'Café', mercado: true })).toEqual([
    'Pôr leite, pão e café na lista',
    'Café está acabando?',
    'Onde a lista sai mais barata?',
    'Mudar o dia do mercado para sábado',
    'Quanto gastamos no mercado este mês?',
  ]);
  expect(sugestoesDasCompras({})).toHaveLength(4);
  expect(sugestoesDasCompras({ listaCheia: true })[0]).toBe("Quanto deve dar a lista de hoje?");
});

describe('números do cartão Para comprar (Gus 06/12/2026, no lugar do botão do mercado)', () => {
  const idas = [
    { purchased_on: '2026-11-28', store: 'Atacadão', total: 412.15 },
    { purchased_on: '2026-12-01', store: 'Pão de Açúcar', total: 287.4 },
  ];
  test('carrinho, última compra (quanto, quando e onde) e o mês', () => {
    expect(numerosDoMercado({ carrinho: { itens: 3, total: 59.89 }, idas, mes: '2026-12-01', hoje: '2026-12-06' })).toEqual([
      { rotulo: 'NO CARRINHO', valor: '3 itens', nota: 'R$ 59,89' },
      { rotulo: 'ÚLTIMA COMPRA', valor: 'R$ 287', nota: 'há 5 dias · Pão de Açúcar' },
      { rotulo: 'EM DEZEMBRO', valor: 'R$ 287', nota: '1 compra' },
    ]);
  });
  test('carrinho vazio ou sem preço, e sem compras: só o carrinho', () => {
    expect(numerosDoMercado({ carrinho: { itens: 0, total: 0 }, idas: [], mes: '2026-12-01', hoje: '2026-12-06' })).toEqual([{ rotulo: 'NO CARRINHO', valor: 'vazio', nota: 'marque na lista' }]);
    expect(numerosDoMercado({ carrinho: { itens: 1, total: 0 }, idas: [], mes: '2026-12-01', hoje: '2026-12-06' })[0]).toEqual({ rotulo: 'NO CARRINHO', valor: '1 item', nota: 'sem preço ainda' });
  });
  test('última compra ontem, sem mercado, e nenhuma no mês', () => {
    const r = numerosDoMercado({ carrinho: { itens: 0, total: 0 }, idas: [{ purchased_on: '2026-11-30', store: null, total: 50 }], mes: '2026-12-01', hoje: '2026-12-01' });
    expect(r).toHaveLength(2);
    expect(r[1]).toEqual({ rotulo: 'ÚLTIMA COMPRA', valor: 'R$ 50', nota: 'ontem' });
  });
});

describe('a linha do limite no cartão do Mercado (DEC-M-180)', () => {
  it('diz o que já foi e o total com a lista, de onde vem o "passa"', () => {
    const { fraseDoLimite } = require('../src/dados/regras/comprasSeda');
    expect(fraseDoLimite({ usado: 699.55, total: 145, verba: 800 })).toBe('Já foi R$ 700 · com a lista, R$ 845 de R$ 800');
    expect(fraseDoLimite({ usado: 0, total: 145, verba: 800 })).toBe('A lista deve dar R$ 145 de R$ 800');
  });
});
