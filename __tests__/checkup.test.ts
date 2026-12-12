import { completo, estadoDe, fraseDoResultado, lerCheckup, passosDe, tempoAte } from '../src/dados/regras/checkup';

describe('check-up do dinheiro', () => {
  const tudo = { objetivo: 'dividas', fim: 'cartao', dividas: 'cartao', imprevisto: 'nao', anota: 'nunca' };
  it('lê só respostas que existem e sabe quando está completo', () => {
    const c = lerCheckup({ r: { ...tudo, fim: 'inventada' }, em: '2026-12-12' });
    expect(c?.r.fim).toBeUndefined();
    expect(completo(c!.r)).toBe(false);
    expect(completo(tudo)).toBe(true);
    expect(lerCheckup(null)).toBeNull();
  });
  it('o estado: cartão no fim do mês é vermelho; sem dívida e com reserva, no controle', () => {
    expect(estadoDe(tudo, false)).toBe('vermelho');
    expect(estadoDe({ fim: 'zero', dividas: 'nao', imprevisto: 'guardado' }, false)).toBe('apertado');
    expect(estadoDe({ fim: 'sobra', dividas: 'nao', imprevisto: 'guardado' }, false)).toBe('controle');
    expect(estadoDe({ fim: 'sobra', dividas: 'nao', imprevisto: 'guardado' }, true)).toBe('apertado');
  });
  it('os 3 passos: dívida primeiro; quem disse que tem dívida e não anotou, anota', () => {
    expect(passosDe(tudo, { dividas: 2, temReserva: false, temPlano: false, temParcelas: false }).map(p => p.ir)).toEqual(['dividas', 'gasto', 'plano']);
    expect(passosDe(tudo, { dividas: 0, temReserva: false, temPlano: true, temParcelas: true })[0].ir).toBe('anotar-dividas');
    expect(passosDe({ ...tudo, dividas: 'nao', fim: 'sobra', anota: 'sempre' }, { dividas: 0, temReserva: false, temPlano: true, temParcelas: false }).map(p => p.ir)).toEqual(['objetivos']);
  });
  it('a frase e o tempo até a reserva', () => {
    expect(fraseDoResultado('apertado', { porMes: 1000, meses: 10, dividas: 2, reservaFalta: null })).toBe('Com R$ 1.000 por mês, você sai das dívidas em 10 meses');
    expect(tempoAte(8000, 300)).toBe('2 anos e 3 meses');
    expect(tempoAte(600, 300)).toBe('2 meses');
    expect(tempoAte(0, 300)).toBeNull();
  });
});
