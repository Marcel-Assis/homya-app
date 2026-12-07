import { contadorDoCampo } from '@/dados/regras/usoIA';

const mes = '2026-12-01';
describe('contador de pedidos da IA no campo', () => {
  it('no teste de 7 dias mostra sempre quantos restam, em alerta no fim', () => {
    expect(contadorDoCampo({ mes, usados: 2, limite: 20, plus: true, teste: true }, mes)).toMatchObject({ texto: 'restam 18', tom: 'suave' });
    expect(contadorDoCampo({ mes, usados: 19, limite: 20, plus: true, teste: true }, mes)).toMatchObject({ texto: 'resta 1', tom: 'alerta', rotulo: 'Resta 1 pedido de 20 neste mês.' });
    expect(contadorDoCampo({ mes, usados: 20, limite: 20, plus: true, teste: true }, mes)).toMatchObject({ texto: 'acabaram', tom: 'erro' });
  });
  it('no Grátis (IA só no Plus, limite 0) não mostra nada', () => {
    expect(contadorDoCampo({ mes, usados: 0, limite: 0, plus: false }, mes)).toBeNull();
  });
  it('no Plus só aparece com 20% ou menos', () => {
    expect(contadorDoCampo({ mes, usados: 100, limite: 500, plus: true }, mes)).toBeNull();
    expect(contadorDoCampo({ mes, usados: 420, limite: 500, plus: true }, mes)).toMatchObject({ texto: 'restam 80', tom: 'alerta' });
  });
  it('o número de outro mês não vale (os pedidos voltam no dia 1)', () => {
    expect(contadorDoCampo({ mes: '2026-11-01', usados: 5, limite: 5, plus: false }, mes)).toBeNull();
    expect(contadorDoCampo(null, mes)).toBeNull();
  });
});

describe('Grátis com 3 pedidos de boas-vindas (v202)', () => {
  const mes = '2026-12-01';
  it('conta os de boas-vindas e não promete que voltam no dia 1', () => {
    expect(contadorDoCampo({ mes, usados: 1, limite: 3, plus: false }, mes)?.rotulo).toBe('Restam 2 pedidos de 3 de boas-vindas.');
    expect(contadorDoCampo({ mes, usados: 3, limite: 3, plus: false }, mes)?.rotulo).toMatch(/boas-vindas acabaram/);
  });
});
