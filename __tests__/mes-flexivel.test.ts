import { coberto, deOndeTirar, diaADia, diaQueAperta, ligadasAteCobrir, limitesSugeridos, usoAoLigar } from '../src/dados/regras/mesFlexivel';

const brl = (v: number) => `R$ ${v}`;

describe('imprevisto', () => {
  const cortes = deOndeTirar({
    valor: 800,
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
  it('liga só até cobrir, a reserva usa só o que falta', () => {
    const u = ligadasAteCobrir(cortes, 800);
    expect(u).toEqual({ 'l:l': 200, 'l:d': 150, reserva: 450 });
    expect(coberto(u)).toBe(800);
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
