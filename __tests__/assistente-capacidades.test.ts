import { metricasConsumo, validarConsumo, novoAviso, type ConsumoMes } from '../src/dados/regras/assistente/consumo';
import { formHabitoComposto, montarHabitoComposto } from '../src/dados/regras/assistente/habitos';
import { montarHabito } from '../src/dados/regras/habitos/form';
const base: ConsumoMes = { tetoMicro: 5000000, custoMicro: 0, reservadoMicro: 0, chamadas: 0, falhas: 0, bloqueadas: 0, tokensEntrada: 0, tokensSaida: 0, diasDecorridos: 10, diasMes: 30 };
test.each([[0,'normal'],[2500000,'informar'],[4000000,'atencao'],[4500000,'prioritario'],[5000000,'limite'],[5100000,'limite']] as const)('faixa do orçamento %s', (custoMicro, faixa) => {
  expect(metricasConsumo({ ...base, custoMicro }).faixa).toBe(faixa);
});
test('projeção, média, reserva e saldo sem valor negativo', () => {
  const c = { ...base, custoMicro: 1000000, reservadoMicro: 60000, chamadas: 100 };
  expect(validarConsumo(c)).toEqual(c);
  expect(metricasConsumo(c)).toMatchObject({ restanteMicro: 4000000, projecaoMicro: 3000000, medioMicro: 10000 });
  expect(metricasConsumo({ ...base, tetoMicro: 0 }).faixa).toBe('limite');
  expect(metricasConsumo({ ...base, custoMicro: 6000000 }).restanteMicro).toBe(0);
  expect(metricasConsumo(base).medioMicro).toBeNull();
});
test('resposta ausente ou incoerente não vira consumo zero; aviso não repete faixa', () => {
  expect(validarConsumo(null)).toBeNull();
  expect(validarConsumo({ ...base, reservadoMicro: 1 })).toBeNull();
  expect(validarConsumo({ ...base, falhas: 1 })).toBeNull();
  expect(novoAviso('normal', [])).toBe(false);
  expect(novoAviso('atencao', ['informar'])).toBe(true);
  expect(novoAviso('atencao', ['atencao'])).toBe(false);
});
const hoje = '2026-12-01';
test('frequência privada tem paridade com formulário manual', () => {
  expect(montarHabitoComposto({ titulo: 'Estudar', tipo: 'frequencia', meta: 3, periodo: 'week' }, hoje)).toEqual(montarHabito({ title: 'Estudar', kind: 'habit', target: '3', period: 'week', priv: true }, null, false, hoje));
});
test('corrida por dias ou distância respeita os campos reais', () => {
  expect(montarHabitoComposto({ titulo: 'Corrida', tipo: 'corrida', meta: 3, unidade: 'dias', dias: [1,3,5] }, hoje)).toMatchObject({ row: { kind: 'run', target: 3, unit: 'dias', private: true, cfg: { wd: [1,3,5] } } });
  expect(formHabitoComposto({ titulo: 'Corrida', tipo: 'corrida', meta: 4, unidade: 'dias', dias: [1,3,5] })).toBeNull();
  expect(formHabitoComposto({ titulo: 'Corrida', tipo: 'corrida', meta: 301, unidade: 'km' })).toBeNull();
});
test('contador e medida reutilizam unidade e valor inicial', () => {
  expect(montarHabitoComposto({ titulo: 'Leitura', tipo: 'contador', meta: 10, unidade: 'livros', inicial: 2 }, hoje)).toMatchObject({ row: { kind: 'count', target: 10, start_value: 2, unit: 'livros', private: true } });
  expect(montarHabitoComposto({ titulo: 'Distância', tipo: 'medida', meta: 12, unidade: 'km', inicial: 5 }, hoje)).toMatchObject({ row: { kind: 'number', target: 12, start_value: 5, unit: 'km', private: true } });
  expect(formHabitoComposto({ titulo: 'x', tipo: 'medida', meta: NaN, unidade: 'km', inicial: 1 })).toBeNull();
});
