/* Compras parceladas e "pode gastar hoje" (Finanças completa, lote 1b, Gus 12/12/2026). Hoje: 12/12/2026. */
import { avisoDasParcelas, diaDaParcela, efeitoDaCompra, gruposDeParcelas, lerParcela, nomeDaParcela, parcelasPorMes, podeGastarHoje, semParcela, valoresDasParcelas } from '../src/dados/regras/parcelas';
import type { Fonte } from '../src/dados/regras/renda';

const brl = (v: number) => `R$ ${v}`;
const EU = 'eu';
const gasto = (id: string, g: string, i: number, n: number, day: string, amount: number, o = {}) => ({ id, user_id: EU, title: nomeDaParcela(g === 'tv' ? 'TV' : 'Tênis', i, n), amount, day, parcela: { g, i, n }, ...o });
const gastos = [
  gasto('a1', 'tv', 4, 10, '2026-12-05', 150), gasto('a2', 'tv', 5, 10, '2027-01-05', 150), gasto('a3', 'tv', 6, 10, '2027-02-05', 150),
  gasto('b1', 'te', 2, 3, '2026-12-20', 150), gasto('b2', 'te', 3, 3, '2027-01-20', 150),
  { id: 'c', user_id: EU, title: 'Padaria', amount: 20, day: '2027-01-02' },
  gasto('d1', 'tv', 5, 10, '2027-01-05', 99, { user_id: 'outro' }),
];

describe('compras parceladas', () => {
  it('o dia de cada parcela segue o da compra (o último dia no mês curto)', () => {
    expect(diaDaParcela('2026-12-12', 1)).toBe('2026-12-12');
    expect(diaDaParcela('2026-12-31', 3)).toBe('2027-02-28');
  });
  it('os valores somam o total, com os centavos na primeira', () => {
    expect(valoresDasParcelas(1200, 10)).toEqual(Array(10).fill(120));
    expect(valoresDasParcelas(100, 3)).toEqual([33.34, 33.33, 33.33]);
  });
  it('o nome leva a parcela e cabe em 40 letras', () => {
    expect(nomeDaParcela('Notebook', 3, 10)).toBe('Notebook (3/10)');
    expect(nomeDaParcela('x'.repeat(50), 1, 12).length).toBe(40);
    expect(semParcela('Notebook (3/10)')).toBe('Notebook');
    expect(lerParcela({ g: 'a', i: 0, n: 3 })).toBeNull();
  });
  it('os grupos, só os seus, do mês em diante', () => {
    const gs = gruposDeParcelas(gastos, EU, '2027-01-01');
    expect(gs.map(g => [g.titulo, g.faltam, g.resta, g.ate])).toEqual([['TV', 2, 300, '2027-02-05'], ['Tênis', 1, 150, '2027-01-20']]);
  });
  it('o que já tem dono nos próximos meses e o aviso', () => {
    const m = parcelasPorMes(gastos, EU, '2026-12-01', 3);
    expect(m).toEqual([{ k: '2027-01-01', v: 300 }, { k: '2027-02-01', v: 150 }, { k: '2027-03-01', v: 0 }]);
    expect(avisoDasParcelas(m, brl)).toBe('Janeiro já tem R$ 300 de parcelas, antes de qualquer compra nova.');
    expect(efeitoDaCompra(gastos, EU, '2026-12-01', 120, 10, brl)).toBe('Janeiro passa a ter R$ 420 de parcelas.');
    expect(efeitoDaCompra(gastos, EU, '2026-12-01', 120, 1, brl)).toBeNull();
  });
});

describe('pode gastar hoje', () => {
  const salario: Fonte = { id: 's', nome: 'Salário', jeito: 'partes', partes: [{ dia: 5, v: 2000 }, { dia: 20, v: 1100 }] };
  it('a sobra pelos dias que faltam, dita até o próximo salário', () => {
    expect(podeGastarHoje(800, '2026-12-12', [salario])).toEqual({ porDia: 40, dias: 8, total: 320, ate: 'o salário do dia 20' });
  });
  it('sem entrada até o fim do mês, até o fim do mês; sem sobra, zero', () => {
    expect(podeGastarHoje(200, '2026-12-22', [salario])).toEqual({ porDia: 20, dias: 10, total: 200, ate: 'o fim do mês' });
    expect(podeGastarHoje(-50, '2026-12-22', []).porDia).toBe(0);
  });
});
