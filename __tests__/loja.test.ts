/* A assinatura pelas lojas: o pacote certo da oferta, o teste grátis, o preço da loja e o plano que ela liberou. */
import { mostraMaisPedidos, nivelDaLoja, PACOTE, pacoteDe, pacoteDePedidos, precoDaLoja, temTeste, type PacoteLoja } from '@/dados/regras/loja';

const pac = (identifier: string, product: Partial<PacoteLoja['product']> = {}): PacoteLoja => ({ identifier, product: { priceString: 'R$ 99,00', ...product } });

test('acha o pacote pelo período', () => {
  const lista = [pac('plus_mes'), pac('plus_ano')];
  expect(PACOTE('mes')).toBe('plus_mes');
  expect(pacoteDe(lista, 'ano')?.identifier).toBe('plus_ano');
  expect(pacoteDe([pac('plus_ano')], 'mes')).toBeNull();
  expect(pacoteDe(null, 'mes')).toBeNull();
});

test('aceita os pacotes padrão do RevenueCat, e o nosso vence quando há os dois', () => {
  const padrao = [pac('$rc_monthly'), pac('$rc_annual'), pac('$rc_lifetime')];
  expect(pacoteDe(padrao, 'mes')?.identifier).toBe('$rc_monthly');
  expect(pacoteDe(padrao, 'ano')?.identifier).toBe('$rc_annual');
  expect(pacoteDe([pac('$rc_monthly'), pac('plus_mes')], 'mes')?.identifier).toBe('plus_mes');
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

test('o plano liberado vem do direito ativo plus', () => {
  expect(nivelDaLoja({ plus: {} })).toBe('plus');
  expect(nivelDaLoja({})).toBe('free');
  expect(nivelDaLoja(null)).toBe('free');
  expect(nivelDaLoja({}, ['plus_eu_mes'])).toBe('plus'); // produto sem o direito ligado no RevenueCat (12/12/2026)
  expect(nivelDaLoja({ plus_casa: {} })).toBe('plus');
});

test('+50 pedidos: acha o pacote e só aparece no Plus pago a partir de 80% do mês', () => {
  expect(pacoteDePedidos([pac('plus_mes'), pac('pedidos_50')])?.identifier).toBe('pedidos_50');
  expect(pacoteDePedidos([pac('plus_mes')])).toBeNull();
  const u = { usados: 240, limite: 300, plus: true };
  expect(mostraMaisPedidos(u, '2026-12')).toBe(true);
  expect(mostraMaisPedidos({ ...u, usados: 239 }, '2026-12')).toBe(false);
  expect(mostraMaisPedidos({ ...u, teste: true }, '2026-12')).toBe(false);
  expect(mostraMaisPedidos({ ...u, plus: false }, '2026-12')).toBe(false);
  expect(mostraMaisPedidos({ ...u, mes: '2026-11' }, '2026-12')).toBe(false);
  expect(mostraMaisPedidos({ ...u, mes: '2026-12' }, '2026-12')).toBe(true);
  expect(mostraMaisPedidos(null, '2026-12')).toBe(false);
});
