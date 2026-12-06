/* Compras na Homya Seda (Gus, 04/12/2026): o cartão "Para comprar" e as sugestões do campo da IA. */
import { cartaoDoMercado, sugestoesDasCompras } from '../src/dados/regras/comprasSeda';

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
    expect(cartaoDoMercado({ itens: 12, total: 1340, sobra: 300 })).toMatchObject({ numero: '~R$ 1.340', pilula: { tom: 'erro', texto: 'passa do limite' } });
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
  expect(sugestoesDasCompras({})).toHaveLength(3);
});
