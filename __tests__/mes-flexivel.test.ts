import { coberto, deOndeTirar, diaADia, diaQueAperta, ligadasAteCobrir, limitesParaAreas, limitesSugeridos, usoAoLigar } from '../src/dados/regras/mesFlexivel';

const brl = (v: number) => `R$ ${v}`;

describe('imprevisto', () => {
  const cortes = deOndeTirar({
    valor: 300,
    limites: [
      { c: 'd', nome: 'Delivery', L: 300, gasto: 0 },
      { c: 'l', nome: 'Lazer', L: 400, gasto: 0 },
      { c: 'x', nome: 'Roupas', L: 100, gasto: 95 },
    ],
    reserva: { tem: 1300 },
    extraDivida: 150,
    brl,
  });
  it('corta até metade do que sobra nos desejos, depois a reserva e a pausa', () => {
    expect(cortes.map(c => [c.id, c.v])).toEqual([['l:l', 200], ['l:d', 150], ['reserva', 1300], ['pausa', 150]]);
    expect(cortes[0].detalhe).toBe('limite de R$ 400 para R$ 200');
  });
  it('liga só até cobrir; o último usa só o que falta', () => {
    const u = ligadasAteCobrir(cortes, 300);
    expect(u).toEqual({ 'l:l': 200, 'l:d': 100 });
    expect(coberto(u)).toBe(300);
  });
  it('imprevisto maior que tudo o que dá para remanejar: a reserva vem primeiro', () => {
    const grande = deOndeTirar({ valor: 800, limites: [{ c: 'l', nome: 'Lazer', L: 400, gasto: 0 }], reserva: { tem: 1300 }, extraDivida: 0, brl });
    expect(grande.map(c => c.id)).toEqual(['reserva', 'l:l']);
    expect(ligadasAteCobrir(grande, 800)).toEqual({ reserva: 800 });
  });
  it('as áreas essenciais entram depois dos desejos, com até um terço do que sobra', () => {
    const c = deOndeTirar({ valor: 100, limites: [{ c: 't', nome: 'Transporte', L: 300, gasto: 0, essencial: true }, { c: 'l', nome: 'Lazer', L: 100, gasto: 0 }], reserva: null, extraDivida: 0, brl });
    expect(c.map(x => [x.id, x.v, x.detalhe])).toEqual([['l:l', 50, 'limite de R$ 100 para R$ 50'], ['l:t', 100, 'aperta o mês']]);
  });
  it('ligar uma chave usa o que falta, até o máximo dela', () => {
    expect(usoAoLigar(cortes[0], 35)).toBe(40);
    expect(usoAoLigar(cortes[0], 0)).toBe(200);
  });
  it('num valor pequeno, o primeiro limite corta só o que falta (de 10 em 10)', () => {
    expect(ligadasAteCobrir(cortes, 75)).toEqual({ 'l:l': 80 });
  });
});

describe('calendário do dinheiro', () => {
  it('o saldo dia a dia e o dia que aperta antes do salário', () => {
    const k = '2027-01-01';
    const dias = diaADia(k, [{ dia: '2027-01-03', nome: 'Luz', v: -210 }, { dia: '2027-01-05', nome: 'Salário', v: 3100 }, { dia: '2027-01-08', nome: 'Aluguel', v: -1400 }], 31);
    expect(dias[2].saldo).toBe(-210);
    expect(dias[30].saldo).toBe(1490);
    expect(diaQueAperta(dias)).toEqual({ dia: '2027-01-03', saldo: -210, conta: { dia: '2027-01-03', nome: 'Luz', v: -210 }, antesDe: { dia: '2027-01-05', nome: 'Salário', dias: 2 } });
    expect(diaQueAperta(diaADia(k, [{ dia: '2027-01-01', nome: 'Salário', v: 100 }], 31))).toBeNull();
  });
});

describe('virada do mês', () => {
  it('quem passou sobe para perto do real e quem sobrou cobre, sem mudar o total', () => {
    const s = limitesSugeridos([
      { c: 'm', nome: 'Mercado', L: 1300, gasto: 1240, passou: 0 },
      { c: 'd', nome: 'Delivery', L: 300, gasto: 410, passou: 110 },
      { c: 'l', nome: 'Lazer', L: 400, gasto: 280, passou: 0 },
    ]);
    expect(s).toEqual([{ c: 'd', nome: 'Delivery', de: 300, para: 450 }, { c: 'l', nome: 'Lazer', de: 400, para: 300 }, { c: 'm', nome: 'Mercado', de: 1300, para: 1250 }]);
    expect(s.reduce((t, x) => t + x.para - x.de, 0)).toBe(0);
  });
  it('sem de onde cobrir, não sugere', () => {
    expect(limitesSugeridos([{ c: 'd', nome: 'Delivery', L: 300, gasto: 410, passou: 110 }])).toEqual([]);
  });
});

describe('limites por área', () => {
  it('a média dos meses com gasto, de 50 em 50, sem contas fixas, mercado e carro', () => {
    const l = limitesParaAreas({ meses: [{ Lazer: 120, Mercado: 900, Moradia: 2000 }, { Lazer: 260, Transporte: 90 }, {}], renda: 5000, atuais: { Lazer: 300 } });
    expect(l).toEqual([
      { c: 'Lazer', v: 200, de: 'media', atual: 300 },
      { c: 'Transporte', v: 50, de: 'media', atual: null },
    ]);
  });
  it('sem gastos anotados, um ponto de partida pela renda', () => {
    expect(limitesParaAreas({ meses: [{}, {}, {}], renda: 3000, atuais: {} }).map(x => [x.c, x.v])).toEqual([['Transporte', 200], ['🍽️ Comer fora', 150], ['🎉 Lazer', 150], ['🛍️ Compras', 100]]);
    expect(limitesParaAreas({ meses: [], renda: 0, atuais: {} })).toEqual([]);
  });
});

describe('limites dinâmicos', () => {
  const { rebalancear, divisaoSugerida } = require('../src/dados/regras/mesFlexivel');
  it('mexeu num, os outros se ajustam na proporção e a soma não muda', () => {
    expect(rebalancear([50, 30, 20], 0, 60)).toEqual([60, 24, 16]);
    expect(rebalancear([200, 100, 100], 1, 200, 10)).toEqual([140, 200, 60]);
    expect(rebalancear([0, 0, 90], 2, 30, 10)).toEqual([30, 30, 30]);
  });
  it('não passa do total nem fica abaixo de zero', () => {
    expect(rebalancear([50, 30, 20], 0, 140)).toEqual([100, 0, 0]);
    expect(rebalancear([50, 30, 20], 0, -5)).toEqual([0, 60, 40]);
  });
  it('a divisão sugerida pelo peso das contas fixas', () => {
    expect(divisaoSugerida(1500, 5000)).toBe(0);
    expect(divisaoSugerida(2500, 5000)).toBe(1);
    expect(divisaoSugerida(3500, 5000)).toBe(2);
  });
});
