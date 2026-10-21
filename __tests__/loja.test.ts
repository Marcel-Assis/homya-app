/* A assinatura pelas lojas: o pacote certo da oferta, o teste grátis, o preço da loja e o plano que ela liberou. */
import { nivelDaLoja, PACOTE, pacoteDe, precoDaLoja, temTeste, type PacoteLoja } from '@/dados/regras/loja';

const pac = (identifier: string, product: Partial<PacoteLoja['product']> = {}): PacoteLoja => ({ identifier, product: { priceString: 'R$ 99,00', ...product } });

test('acha o pacote pelo plano e pelo período', () => {
  const lista = [pac('plus_mes'), pac('plus_ano'), pac('max_ano')];
  expect(PACOTE('max', 'mes')).toBe('max_mes');
  expect(pacoteDe(lista, 'plus', 'ano')?.identifier).toBe('plus_ano');
  expect(pacoteDe(lista, 'max', 'mes')).toBeNull();
  expect(pacoteDe(null, 'plus', 'mes')).toBeNull();
});

test('o teste grátis vem da oferta de entrada (iPhone) ou da fase grátis (Android)', () => {
  expect(temTeste(pac('plus_ano', { introPrice: { price: 0 } }))).toBe(true);
  expect(temTeste(pac('plus_ano', { introPrice: { price: 4.9 } }))).toBe(false);
  expect(temTeste(pac('plus_ano', { defaultOption: { freePhase: { billingPeriod: 'P1W' } } }))).toBe(true);
  expect(temTeste(pac('plus_ano', { defaultOption: { freePhase: null } }))).toBe(false);
  expect(temTeste(null)).toBe(false);
});

test('o preço é o da loja; sem a loja, o da tabela', () => {
  expect(precoDaLoja(pac('plus_ano', { priceString: 'R$ 99,90' }), 'R$ 99,00')).toBe('R$ 99,90');
  expect(precoDaLoja(null, 'R$ 99,00')).toBe('R$ 99,00');
});

test('o plano liberado vem dos direitos ativos, o Max primeiro', () => {
  expect(nivelDaLoja({ plus: {}, max: {} })).toBe('max');
  expect(nivelDaLoja({ plus: {} })).toBe('plus');
  expect(nivelDaLoja({})).toBe('free');
  expect(nivelDaLoja(null)).toBe('free');
});
