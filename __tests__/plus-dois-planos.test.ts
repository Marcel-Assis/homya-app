/* Os dois planos do Plus (Casa e Só Eu), o cartão "Seu plano" e o que fica guardado no Grátis (Gus, 06/12/2026, plano de vender o Plus) */
import { economiaDoAnual, mesesGratisNoAnual, PLAN_IA, PLAN_MONEY, resumoDoPlano } from '@/dados/regras/planos';
import { pacoteDe } from '@/dados/regras/loja';
import { textoGuardados } from '@/dados/regras/resultadoPlus';

describe('preços e cotas aprovados (Gus 06/12 20:32Z)', () => {
  it('Casa R$24,90/R$219,90 com 300 pedidos; Só Eu R$14,90/R$129,90 com 100', () => {
    expect(PLAN_MONEY.plus).toEqual({ mes: 24.9, ano: 219.9 });
    expect(PLAN_MONEY.eu).toEqual({ mes: 14.9, ano: 129.9 });
    expect(PLAN_IA).toMatchObject({ gratis: 0, teste: 10, plus: 300, eu: 100 });
  });
  it('o anual sai mais barato: meses grátis e economia', () => {
    expect(mesesGratisNoAnual('plus')).toBe(3);
    expect(mesesGratisNoAnual('eu')).toBe(3);
    expect(economiaDoAnual('plus')).toBeGreaterThan(20);
  });
});

describe('pacoteDe com o Plus Só Eu', () => {
  const pacotes = [
    { identifier: '$rc_monthly' },
    { identifier: '$rc_annual' },
    { identifier: 'eu_mes' },
    { identifier: 'eu_ano' },
  ];
  it('Casa usa os pacotes padrão; Só Eu, eu_mes e eu_ano', () => {
    expect(pacoteDe(pacotes as never, 'mes')?.identifier).toBe('$rc_monthly');
    expect(pacoteDe(pacotes as never, 'ano', 'eu')?.identifier).toBe('eu_ano');
    expect(pacoteDe(pacotes as never, 'mes', 'eu')?.identifier).toBe('eu_mes');
  });
});

describe('cartão Seu plano', () => {
  const mes = '2026-12-01';
  it('no Grátis, mostra os limites que mais pesam e chama para o Plus', () => {
    const r = resumoDoPlano({ plano: 'free', uso: null, mes, usos: { rotinas: 5, goals: 2 } });
    expect(r.titulo).toBe('Grátis');
    expect(r.linhas).toEqual([
      { nome: 'Tarefas que se repetem', usados: 3, limite: 3 },
      { nome: 'Hábitos ativos', usados: 2, limite: 3 },
      { nome: 'Contas que se repetem', usados: 0, limite: 3 },
    ]);
    expect(r.botao).toBe('Ver o Homya Plus');
  });
  it('no Plus, mostra os pedidos à IA do mês (e ignora o número de outro mês)', () => {
    expect(resumoDoPlano({ plano: 'plus', uso: { mes, usados: 40, limite: 300 }, mes, usos: {} }).linhas).toEqual([
      { nome: 'Pedidos à IA neste mês', usados: 40, limite: 300 },
    ]);
    expect(resumoDoPlano({ plano: 'plus', uso: { mes: '2026-11-01', usados: 40, limite: 300 }, mes, usos: {} }).linhas).toEqual([]);
    expect(resumoDoPlano({ plano: 'plus', uso: { mes, usados: 2, limite: 10, teste: true }, mes, usos: {} }).titulo).toMatch(/teste grátis/);
  });
});

describe('Finanças no Grátis: o que já está guardado', () => {
  it('conta as contas e os gastos do mês, sem inventar', () => {
    expect(textoGuardados(6, 23, 'dezembro')).toMatch(/6 contas e 23 gastos de dezembro/);
    expect(textoGuardados(0, 0, 'dezembro')).toBeNull();
  });
});

describe('textoGuardados concorda em gênero e número', () => {
  it.each([
    [1, 0, 'Sua conta está guardada'],
    [3, 0, 'Suas 3 contas estão guardadas'],
    [0, 1, 'Seu gasto de dezembro está guardado'],
    [0, 5, 'Seus 5 gastos de dezembro estão guardados'],
  ])('%i contas, %i gastos', (c, g, esperado) => expect(textoGuardados(c, g, 'dezembro')).toBe(esperado));
});

describe('tabela e venda do Só Eu (revisão do PR #392)', () => {
  it('a linha dos pedidos acompanha o plano escolhido', () => {
    const { tabelaPlus } = jest.requireActual('@/dados/regras/planos');
    expect(tabelaPlus('plus')[1][2]).toBe('300');
    expect(tabelaPlus('eu')[1][2]).toBe('100');
  });
  it('o Só Eu só entra à venda quando o servidor separar os planos', () => {
    const { SO_EU_A_VENDA, TIPOS_A_VENDA } = jest.requireActual('@/dados/regras/planos');
    expect(TIPOS_A_VENDA.includes('eu')).toBe(SO_EU_A_VENDA);
    expect(TIPOS_A_VENDA).toContain('plus');
  });
});
