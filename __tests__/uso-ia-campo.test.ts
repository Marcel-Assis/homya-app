import { contadorDoCampo, usoEmPorcento } from '@/dados/regras/usoIA';

const mes = '2026-12-01';
describe('uso da Mya em % do mês (Gus 10/12/2026, print 13)', () => {
  it('até 80%: discreto, sem número de pedidos', () => {
    expect(usoEmPorcento({ usados: 12, limite: 300 })).toMatchObject({ pct: 4, texto: '4% usado este mês', tom: 'suave', acabou: false });
  });
  it('quem usou um pedido só nunca vê 0%, e 99,7% não vira 100%', () => {
    expect(usoEmPorcento({ usados: 1, limite: 300 }).pct).toBe(1);
    expect(usoEmPorcento({ usados: 0, limite: 300 }).pct).toBe(0);
    expect(usoEmPorcento({ usados: 299, limite: 300 }).pct).toBe(99);
  });
  it('a partir de 80%: aviso e quando renova', () => {
    expect(usoEmPorcento({ usados: 255, limite: 300 })).toMatchObject({ pct: 85, texto: '85% usado · renova dia 1', tom: 'alerta' });
  });
  it('acabou: "Você usou tudo deste mês · volta dia 1"', () => {
    expect(usoEmPorcento({ usados: 300, limite: 300 })).toMatchObject({ pct: 100, texto: 'Você usou tudo deste mês · volta dia 1', tom: 'erro', acabou: true });
  });
  it('no teste grátis não promete o dia 1', () => {
    expect(usoEmPorcento({ usados: 10, limite: 10, teste: true }).texto).toBe('Você usou tudo do teste grátis');
    expect(usoEmPorcento({ usados: 9, limite: 10, teste: true }).texto).toBe('90% usado do teste');
  });
});

describe('o uso no campo da IA das abas', () => {
  it('no teste de 7 dias fica sempre à vista, em %', () => {
    expect(contadorDoCampo({ mes, usados: 2, limite: 10, plus: true, teste: true }, mes)).toMatchObject({ texto: '20%', tom: 'suave' });
    expect(contadorDoCampo({ mes, usados: 10, limite: 10, plus: true, teste: true }, mes)).toMatchObject({ texto: 'usou tudo', tom: 'erro' });
  });
  it('no Grátis (IA só no Plus, limite 0) não mostra nada', () => {
    expect(contadorDoCampo({ mes, usados: 0, limite: 0, plus: false }, mes)).toBeNull();
  });
  it('no Plus só aparece a partir de 80%', () => {
    expect(contadorDoCampo({ mes, usados: 100, limite: 300, plus: true }, mes)).toBeNull();
    expect(contadorDoCampo({ mes, usados: 255, limite: 300, plus: true }, mes)).toMatchObject({ texto: '85%', tom: 'alerta', rotulo: '85% usado este mês. Renova no dia 1.' });
  });
  it('o número de outro mês não vale (o uso volta no dia 1)', () => {
    expect(contadorDoCampo({ mes: '2026-11-01', usados: 5, limite: 5, plus: false }, mes)).toBeNull();
    expect(contadorDoCampo(null, mes)).toBeNull();
  });
});
