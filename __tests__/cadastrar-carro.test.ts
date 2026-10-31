/* Cadastrar o carro (em etapas, 31/10): o nome, o km, a verba e os lembretes que nascem. */
import { ETAPAS_DO_CARRO, GASTOS_MARCADOS, gastosSugeridos, itemDoGasto, kmDoPainel, nomeDoCarro, outraEtapaDoCarro, verbaDigitada } from '../src/dados/regras/cadastrarCarro';

test('cinco etapas, sem passar das pontas', () => {
  expect(ETAPAS_DO_CARRO).toHaveLength(5);
  expect(outraEtapaDoCarro(0, -1)).toBe(0);
  expect(outraEtapaDoCarro(4, 1)).toBe(4);
});

test('o nome limpo; vazio diz o que escrever', () => {
  expect(nomeDoCarro('  HB20   da  Bia ', 'HB20, o carro da Bia')).toEqual(['HB20 da Bia', null]);
  expect(nomeDoCarro('  ', 'HB20, o carro da Bia')[1]).toBe('Escreva um nome, como HB20.');
});

test('o km do painel: vazio é pular; absurdo é erro', () => {
  expect(kmDoPainel('52.340')).toBe(52340);
  expect(kmDoPainel('')).toBeNull();
  expect(kmDoPainel('99999999')).toBeNaN();
});

test('a verba em litros ou em reais', () => {
  expect(verbaDigitada('40', 'l')).toBe(40);
  expect(verbaDigitada('1.200,50', 'r')).toBe(1200.5);
  expect(verbaDigitada('', 'r')).toBeNull();
  expect(verbaDigitada('abc', 'l')).toBeNaN();
  expect(verbaDigitada('0', 'l')).toBeNaN();
});

test('os lembretes marcados existem no carro e na moto, com meses e km de costume', () => {
  for (const k of ['car', 'moto'] as const) for (const g of GASTOS_MARCADOS) expect(gastosSugeridos(k).some(x => x[0] === g)).toBe(true);
  expect(itemDoGasto('Troca de óleo', 'car')).toEqual({ title: 'Troca de óleo', every_months: 6, every_km: 10000, warn_days: 7 });
  expect(itemDoGasto('Troca de óleo', 'moto').every_km).toBe(3000);
  expect(itemDoGasto('Bateria', 'car').every_km).toBeNull();
});
