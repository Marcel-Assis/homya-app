import { contadorDoCampo } from '@/dados/regras/usoIA';

const mes = '2026-12-01';
describe('contador de pedidos da IA no campo', () => {
  it('no Grátis mostra sempre quantos restam, em alerta no último', () => {
    expect(contadorDoCampo({ mes, usados: 2, limite: 5, plus: false }, mes)).toMatchObject({ texto: 'restam 3', tom: 'suave' });
    expect(contadorDoCampo({ mes, usados: 4, limite: 5, plus: false }, mes)).toMatchObject({ texto: 'resta 1', tom: 'alerta', rotulo: 'Resta 1 pedido de 5 neste mês.' });
    expect(contadorDoCampo({ mes, usados: 5, limite: 5, plus: false }, mes)).toMatchObject({ texto: 'acabaram', tom: 'erro' });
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
