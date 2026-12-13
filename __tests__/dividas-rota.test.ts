/* O caminho para sair das dívidas e o "Seu caminho" (Finanças completa, lote 1, Gus 12/12/2026). Tudo por conta, sem a Mya. */
import { cfgDaDivida, faixaDoDeslizar, ganhoSobreAMinima, mesLivreCurto, minimaDe, porMesDaRota, nomeDoMesLivre, nuncaAcaba, ordenar, simular, somaDasMinimas, type Divida } from '../src/dados/regras/dividas';
import { caminho } from '../src/dados/regras/caminho';

const cartao: Divida = { id: 'c', nome: 'Cartão', saldo: 4000, juros: 12, minimo: 480 };
const emprestimo: Divida = { id: 'e', nome: 'Empréstimo', saldo: 2000, juros: 3, minimo: 150 };
const loja: Divida = { id: 'l', nome: 'Crediário', saldo: 600, juros: 0, minimo: 80 };
const tres = [cartao, emprestimo, loja];

describe('a rota das dívidas', () => {
  it('a ordem: juros mais altos primeiro ou a menor primeiro', () => {
    expect(ordenar(tres, 'juros').map(d => d.id)).toEqual(['c', 'e', 'l']);
    expect(ordenar(tres, 'menor').map(d => d.id)).toEqual(['l', 'e', 'c']);
  });
  it('sem juros, a conta fecha certinho', () => {
    const r = simular([{ id: 'a', nome: 'A', saldo: 1000, juros: 0, minimo: 100 }], 250, 'juros');
    expect(r.meses).toBe(4);
    expect(r.juros).toBe(0);
    expect(r.primeiro).toEqual({ a: 250 });
  });
  it('pagar mais acaba antes e paga menos juros; juros altos primeiro custa menos que a menor primeiro', () => {
    const r = simular(tres, 1000, 'juros');
    const m = simular(tres, 1000, 'menor');
    expect(r.meses).not.toBeNull();
    expect(r.juros).toBeLessThanOrEqual(m.juros);
    expect(r.fim.at(-1)!.mes).toBe(r.meses);
    expect(r.primeiro.c).toBeGreaterThan(cartao.minimo); // o extra vai inteiro para o cartão
    const g = ganhoSobreAMinima(tres, 1000, 'juros')!;
    expect(g.juros).toBeGreaterThan(0);
  });
  it('a mínima que os juros comem nunca acaba', () => {
    const rotativo: Divida = { id: 'r', nome: 'Rotativo', saldo: 5000, juros: 15, minimo: 300 };
    expect(nuncaAcaba(rotativo)).toBe(true);
    expect(simular([rotativo], 300, 'juros').meses).toBeNull();
    expect(ganhoSobreAMinima([rotativo], 1500, 'juros')).toEqual({ meses: null, juros: 0 });
    expect(nuncaAcaba(cartao)).toBe(true); // 12% de 4.000 = 480, a parcela inteira
    expect(nuncaAcaba({ ...cartao, saldo: 3000 })).toBe(false);
  });
  it('a mínima sem valor escrito: 3% do saldo, pelo menos R$ 20', () => {
    expect(minimaDe({ ...cartao, minimo: 0 })).toBe(120);
    expect(minimaDe({ ...loja, saldo: 10, minimo: 0 })).toBe(10);
    expect(somaDasMinimas(tres)).toBe(710);
  });
  it('o deslizar começa na soma das mínimas', () => {
    const f = faixaDoDeslizar(tres);
    expect(f.min).toBe(710);
    expect(f.max).toBeGreaterThan(f.min);
    expect(f.max % f.passo).toBe(0);
  });
  it('o mês em que fica livre', () => {
    expect(nomeDoMesLivre('2027-01-01', 10)).toBe('outubro de 2027');
    expect(mesLivreCurto('2027-01-01', 10)).toBe('outubro de 2027');
  });
  it('os juros e a mínima de goals.cfg', () => {
    expect(cfgDaDivida({ juros: '12', minimo: 480, dia: 15 })).toEqual({ juros: 12, minimo: 480, dia: 15 });
    expect(cfgDaDivida(null)).toEqual({ juros: 0, minimo: 0, dia: null });
  });
});

describe('Seu caminho', () => {
  it('com dívida: sair do vermelho, com a parcela e o dia', () => {
    expect(caminho({ divida: { nome: 'Cartão', parcela: 430, dia: 15, livre: 'out/27' }, contasDoMes: 2000, temPlano: false })).toEqual({
      etapa: 1, titulo: 'Sair do vermelho', detalhe: 'livres em out/27', passo: 'Próximo passo: pagar R$ 430,00 em Cartão até dia 15',
    });
  });
  it('sem dívida: a reserva de 3 meses, depois o plano, depois um objetivo', () => {
    expect(caminho({ reserva: { tem: 840 }, contasDoMes: 2000, temPlano: false }).etapa).toBe(2);
    expect(caminho({ reserva: { tem: 840 }, contasDoMes: 2000, temPlano: false }).detalhe).toBe('14% de 3 meses');
    expect(caminho({ reserva: { tem: 6000 }, contasDoMes: 2000, temPlano: false }).etapa).toBe(3);
    expect(caminho({ reserva: { tem: 6000 }, contasDoMes: 2000, temPlano: true, objetivo: { nome: 'Viagem', falta: 900 } }).passo).toBe('Próximo passo: guardar para Viagem. Faltam R$ 900,00');
  });
});

test('quanto vai por mês é o mesmo em toda tela: o escolhido ou, antes de escolher, o sugerido da página Dívidas (pente fino, 13/12/2026)', () => {
  const nubank: Divida = { id: 'n', nome: 'Nubank', saldo: 2000, juros: 0, minimo: 0 }; // mínima de costume: 3% = R$ 60
  const f = faixaDoDeslizar([nubank]);
  expect(porMesDaRota([nubank], undefined)).toBe(Math.ceil((f.min * 1.3) / f.passo) * f.passo); // R$ 80, o que a página mostra
  expect(porMesDaRota([nubank], 150)).toBe(150);
  expect(porMesDaRota([nubank], 10)).toBe(f.min); // nunca abaixo das mínimas
  expect(porMesDaRota([nubank], 5000)).toBe(5000); // o escolhido acima do teto do deslizar fica (Codex no #485)
});
