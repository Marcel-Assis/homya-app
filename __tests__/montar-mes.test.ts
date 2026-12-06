/* Montar o seu mês (Finanças em etapas, 31/10): o que cada conta precisa, como grava e quanto deve sobrar. */
import { ETAPAS_DO_MES, outraEtapa, contaDaFicha, erroDaConta, formDaConta, lerReais, sobraDoMes, verbaNoMes } from '../src/dados/regras/montarMes';

test('a conta da ficha vem com o dia de costume; luz e água variam e podem ficar sem valor', () => {
  expect(contaDaFicha('Aluguel')).toEqual({ titulo: 'Aluguel', valor: '', dia: '5', varia: false });
  expect(contaDaFicha('Luz').varia).toBe(true);
  expect(erroDaConta(contaDaFicha('Luz'))).toBeNull();
  expect(contaDaFicha('Faculdade')).toEqual({ titulo: 'Faculdade', valor: '', dia: '10', varia: false });
});

test('a conta fixa pede o valor; o dia vai de 1 a 31; o erro diz o que fazer', () => {
  expect(erroDaConta(contaDaFicha('Aluguel'))?.[0]).toBe('valor');
  expect(erroDaConta({ ...contaDaFicha('Aluguel'), valor: 'abc' })?.[1]).toMatch(/só o número/);
  expect(erroDaConta({ ...contaDaFicha('Aluguel'), valor: '2400', dia: '32' })?.[0]).toBe('dia');
  expect(erroDaConta({ ...contaDaFicha('Aluguel'), valor: '2.400,00', dia: '5' })).toBeNull();
});

test('o valor no jeito brasileiro', () => {
  expect(lerReais('4.500')).toBe(4500);
  expect(lerReais('99,90')).toBe(99.9);
  expect(lerReais('R$ 1.234,56')).toBe(1234.56);
  expect(lerReais('')).toBeNull();
  expect(lerReais('x')).toBeNaN();
});

test('grava como a Nova conta: todo mês e da casa; o dia que já passou começa no mês que vem (não nasce atrasada)', () => {
  const f = formDaConta({ titulo: ' Internet ', valor: '119,90', dia: '10', varia: false }, '2026-10-01', 8);
  expect(f).toMatchObject({ titulo: 'Internet', valor: 119.9, dia: 10, repete: '1', mes: '2026-10-01', soEu: false, varia: false });
  expect(formDaConta({ ...contaDaFicha('Aluguel'), valor: '1800' }, '2026-10-01', 31).mes).toBe('2026-11-01');
  expect(formDaConta({ ...contaDaFicha('Aluguel'), valor: '1800' }, '2026-12-01', 6).mes).toBe('2027-01-01');
  expect(formDaConta(contaDaFicha('Luz'), '2026-10-01', 1).valor).toBeNull();
});

test('quanto deve sobrar: renda menos contas e o mercado do mês', () => {
  const cs = [{ ...contaDaFicha('Aluguel'), valor: '2400' }, contaDaFicha('Luz'), { ...contaDaFicha('Internet'), valor: '100' }];
  expect(sobraDoMes(5000, cs, 800, 'month')).toEqual({ contas: 2500, mercado: 800, sobra: 1700 });
  expect(sobraDoMes(null, cs, null, 'month').sobra).toBeNull();
  expect(verbaNoMes(200, 'week')).toBe(860);
  expect(verbaNoMes(400, 'fortnight')).toBe(800);
});

test('sem conta escolhida, a etapa dos valores não aparece', () => {
  expect(ETAPAS_DO_MES).toHaveLength(5);
  expect(ETAPAS_DO_MES[outraEtapa(1, 1, false)]).toBe('verba');
  expect(ETAPAS_DO_MES[outraEtapa(1, 1, true)]).toBe('valores');
  expect(ETAPAS_DO_MES[outraEtapa(3, -1, false)]).toBe('contas');
  expect(outraEtapa(4, 1, true)).toBe(4);
  expect(outraEtapa(0, -1, true)).toBe(0);
});
