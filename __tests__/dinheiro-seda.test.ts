/* As regras de Finanças na Homya Seda (src/dados/regras/dinheiroSeda.ts): o cartão do mês, a coluna da conta, a frase do acerto e
   as sugestões do campo da IA. */
import { cartaoDoMes, colunaDaConta, fraseDoAcerto, partDoLimite, quandoFoi, sugestoesDoDinheiro } from '../src/dados/regras/dinheiroSeda';

const base = { mes: 'dezembro', ultimoDia: 31, passou: false, abertas: 3, atrasadas: 0, pagas: 2, semValor: 0 };

describe('cartaoDoMes', () => {
  it('diz até quando falta pagar e quantas foram pagas', () => {
    const c = cartaoDoMes(base);
    expect(c.rotulo).toBe('FALTA PAGAR ATÉ 31 DE DEZEMBRO');
    expect(c.contagem).toBe('2 de 5 contas pagas');
    expect(c.pilula).toEqual({ tom: 'ok', texto: 'em dia' });
  });
  it('a atrasada pesa mais que o resto', () => {
    expect(cartaoDoMes({ ...base, atrasadas: 2, semValor: 1 }).pilula).toEqual({ tom: 'erro', texto: '2 atrasadas' });
  });
  it('sem valor vira alerta', () => {
    expect(cartaoDoMes({ ...base, semValor: 1 }).pilula).toEqual({ tom: 'alerta', texto: '1 sem valor' });
  });
  it('tudo pago e mês sem contas', () => {
    expect(cartaoDoMes({ ...base, abertas: 0 })).toMatchObject({ pilula: { tom: 'ok', texto: 'tudo pago' }, contagem: '2 contas pagas' });
    expect(cartaoDoMes({ ...base, abertas: 0, pagas: 0 })).toMatchObject({ pilula: null, contagem: 'Nenhuma conta no mês', total: 0 });
  });
  it('mês que passou: o que ficou sem pagar, sem pílula de atrasada', () => {
    const c = cartaoDoMes({ ...base, passou: true, mes: 'novembro', atrasadas: 1 });
    expect(c.rotulo).toBe('FICOU SEM PAGAR EM NOVEMBRO');
    expect(c.pilula?.tom).toBe('ok');
  });
});

it('colunaDaConta: o dia da semana e o dia do vencimento', () => {
  expect(colunaDaConta('2026-12-10')).toEqual({ semana: 'QUI', dia: '10' });
});

it('fraseDoAcerto: do seu lado', () => {
  const nome = (u: string) => ({ ma: 'Marcel', an: 'Ana' })[u] ?? u;
  expect(fraseDoAcerto('ma', 'eu', 'eu', nome)).toBe('Marcel te deve');
  expect(fraseDoAcerto('eu', 'ma', 'eu', nome)).toBe('Você deve a Marcel');
  expect(fraseDoAcerto('an', 'ma', 'eu', nome)).toBe('Ana deve a Marcel');
});

it('sugestoesDoDinheiro: o acerto entra quando existe; marcar que pagou não é convite (Gus 28/12/2026)', () => {
  expect(sugestoesDoDinheiro({})).not.toContain('Quem deve quanto na casa?');
  const L = sugestoesDoDinheiro({ conta: 'Internet', acerto: true });
  expect(L).not.toContain('Paguei a internet');
  expect(L).toContain('Quem deve quanto na casa?');
});

it('partDoLimite: fica entre 0 e 1', () => {
  expect(partDoLimite(50, 100)).toBe(0.5);
  expect(partDoLimite(150, 100)).toBe(1);
  expect(partDoLimite(10, 0)).toBe(0);
});

it('quandoFoi: hoje, ontem, o dia da semana e o dia do mês', () => {
  expect(quandoFoi('2026-12-04', '2026-12-04')).toBe('hoje');
  expect(quandoFoi('2026-12-03', '2026-12-04')).toBe('ontem');
  expect(quandoFoi('2026-12-01', '2026-12-04')).toBe('ter');
  expect(quandoFoi('2026-11-20', '2026-12-04')).toBe('dia 20');
});

it('sugestoesDoDinheiro: com luz anotada e sem renda, as frases mudam (Gus 10/12/2026)', () => {
  const L = sugestoesDoDinheiro({ temLuz: true, temRenda: false });
  expect(L).toContain('A luz subiu nos últimos meses?');
  expect(L).toContain('Monta o orçamento da casa para este mês');
});
