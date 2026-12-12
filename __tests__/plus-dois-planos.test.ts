/* Os dois planos do Plus (Casa e Só Eu), o cartão "Seu plano" e o que fica guardado no Grátis (Gus, 06/12/2026, plano de vender o Plus) */
import { economiaDoAnual, mesesGratisNoAnual, PLAN_IA, PLAN_MONEY, resumoDoPlano } from '@/dados/regras/planos';
import { pacoteDe } from '@/dados/regras/loja';
import { textoGuardados } from '@/dados/regras/resultadoPlus';

describe('preços e cotas aprovados (Gus 06/12 20:32Z)', () => {
  it('Casa R$24,90/R$219,90 com 300 pedidos; Só Eu R$14,90/R$129,90 com 100', () => {
    expect(PLAN_MONEY.plus).toEqual({ mes: 24.9, ano: 219.9 });
    expect(PLAN_MONEY.eu).toEqual({ mes: 14.9, ano: 129.9 });
    expect(PLAN_IA).toMatchObject({ gratis: 0, teste: 10, plus: 300, eu: 100 }); // Grátis sem pedidos (DEC-M-062)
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
  it('no Plus, mostra o uso da IA no mês em % (e ignora o número de outro mês)', () => {
    expect(resumoDoPlano({ plano: 'plus', uso: { mes, usados: 40, limite: 300 }, mes, usos: {} }).linhas).toEqual([
      { nome: 'Uso da Mya neste mês', usados: 13, limite: 100, porcento: true },
    ]);
    expect(resumoDoPlano({ plano: 'plus', uso: { mes, usados: 400, limite: 300 }, mes, usos: {} }).linhas[0].usados).toBe(100);
    expect(resumoDoPlano({ plano: 'plus', uso: { mes: '2026-11-01', usados: 40, limite: 300 }, mes, usos: {} }).linhas).toEqual([]);
    expect(resumoDoPlano({ plano: 'plus', uso: { mes, usados: 2, limite: 10, teste: true }, mes, usos: {} }).titulo).toMatch(/teste grátis/);
  });
});

describe('Finanças no Grátis: o que já está guardado', () => {
  it('conta as contas e os gastos do mês, sem inventar', () => {
    expect(textoGuardados(6, 23, 'dezembro')).toBe('Suas 6 contas e seus 23 gastos de dezembro estão guardados');
    // cada grupo com o seu possessivo (antes: "Suas conta e 5 gastos")
    expect(textoGuardados(1, 5, 'dezembro')).toBe('Sua conta e seus 5 gastos de dezembro estão guardados');
    expect(textoGuardados(1, 0, 'dezembro')).toBe('Sua conta está guardada');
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
  it('a tabela Grátis ou Plus não fala de pedidos nem de números da IA (DEC-M-064)', () => {
    const { TABELA_PLANOS, PLAN_FAQ } = jest.requireActual('@/dados/regras/planos');
    const tudo = JSON.stringify([TABELA_PLANOS, PLAN_FAQ]);
    expect(tudo).not.toMatch(/pedido|\b7 dias|300|100 por/i);
    const cancelar = PLAN_FAQ.find(([q]: [string]) => q === 'Como cancelo?')[1];
    expect(cancelar).not.toMatch(/site/);
    expect(TABELA_PLANOS).toHaveLength(16);
    expect(TABELA_PLANOS[0]).toEqual(['Tarefas, lista do mercado e contas', '✓', '✓']);
    /* a Finanças primeiro entre o que é só do Plus (vender o Plus com a Finanças, Gus 12/12/2026) */
    const soPlus = TABELA_PLANOS.filter(([, g]: [string, string]) => g === '');
    expect(soPlus[0][0]).toBe('Seu plano do mês e limites por área');
  });
  it('o presente: livre até alguém da casa usar; o convite muda junto; "a partir de" é fixo no Plus Casa anual (P2, 12/12/2026)', () => {
    const { presenteLivre, textoDoConvite, aPartirDe, A_PARTIR_DE, PLAN_MONEY, SO_EU_A_VENDA } = jest.requireActual('@/dados/regras/planos');
    expect(presenteLivre(null)).toBe(true);
    expect(presenteLivre([{ user_id: 'a', tier: 'plus', until: null, lifetime: false, source: 'admin' }])).toBe(true);
    expect(presenteLivre([{ user_id: 'b', tier: 'plus', until: '2026-01-01', lifetime: false, source: 'presente' }])).toBe(false);
    expect(textoDoConvite(true)).toBe('Começar 14 dias de presente');
    expect(textoDoConvite(false)).toBe('Ver o Homya Plus');
    // fixo: não muda quando o Só Eu entra ou sai da venda; mudou o preço do Casa, este teste obriga a revisar o texto do botão
    expect(aPartirDe()).toBe(A_PARTIR_DE);
    expect(A_PARTIR_DE).toBeCloseTo(PLAN_MONEY.plus.ano / 12, 2);
    expect(typeof SO_EU_A_VENDA).toBe('boolean');
  });
  it('o Só Eu só entra à venda quando o servidor separar os planos', () => {
    const { SO_EU_A_VENDA, TIPOS_A_VENDA } = jest.requireActual('@/dados/regras/planos');
    expect(TIPOS_A_VENDA.includes('eu')).toBe(SO_EU_A_VENDA);
    expect(TIPOS_A_VENDA).toContain('plus');
  });
});

describe('planoDe com o Plus Só Eu (v202)', () => {
  const { planoDe } = jest.requireActual('@/dados/regras/planos');
  const base = { tier: 'plus', until: null, lifetime: true };
  it('o Só Eu de outra pessoa da casa não libera; o Casa libera', () => {
    expect(planoDe('eu', [{ ...base, user_id: 'outra', casa: false }])).toBe('free');
    expect(planoDe('eu', [{ ...base, user_id: 'eu', casa: false }])).toBe('plus');
    expect(planoDe('eu', [{ ...base, user_id: 'outra', casa: true }])).toBe('plus');
    expect(planoDe('eu', [{ ...base, user_id: 'outra' }])).toBe('plus');
  });
});

describe('fim do presente de 14 dias', () => {
  const { presenteQueAcabou, feitoNoPresente } = jest.requireActual('@/dados/regras/planos');
  const agora = new Date('2026-12-22T12:00:00Z');
  const presente = { user_id: 'eu', tier: 'plus', until: '2026-12-20T10:00:00Z', lifetime: false, source: 'presente', teste: true };
  it('aparece para quem ficou no Grátis, até 30 dias depois', () => {
    expect(presenteQueAcabou('eu', [presente], agora)).toEqual({ de: '2026-12-06', ate: '2026-12-20' });
    expect(presenteQueAcabou('eu', [presente], new Date('2027-02-01T00:00:00Z'))).toBeNull();
    expect(presenteQueAcabou('eu', [{ ...presente, until: '2026-12-30T00:00:00Z' }], agora)).toBeNull();
    expect(presenteQueAcabou('eu', [presente, { user_id: 'eu', tier: 'plus', until: null, lifetime: true, source: 'apple' }], agora)).toBeNull();
  });
  it('conta só o que aconteceu no período e esconde o que é zero', () => {
    const r = feitoNoPresente(
      { pagamentos: [{ paid: true, paid_on: '2026-12-10' }, { paid: true, paid_on: '2026-11-01' }], conclusoes: [], gastos: [{ day: '2026-12-07' }, { day: '2026-12-20' }] },
      '2026-12-06', '2026-12-20',
    );
    expect(r).toEqual([['Contas pagas', 1], ['Gastos anotados', 2]]);
  });
});

describe('Seu plano no presente', () => {
  it('diz até quando vale e que volta ao Grátis sem cobrar', () => {
    const r = resumoDoPlano({ plano: 'plus', uso: null, mes: '2026-12-01', usos: {}, presenteAte: '20/12' });
    expect(r.titulo).toBe('Presente de Homya Plus');
    expect(r.detalhe).toMatch(/até 20\/12.*sem cobrar/);
  });
});
