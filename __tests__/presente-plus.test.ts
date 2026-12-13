/* O que o Plus fez no presente, o preço por dia e a mensagem de "Combinar com a casa" (pente fino comercial, DEC-M-163..165) */
import { anoNoMensal, feitoPeloPlus, listaCurta, mensagemDaCasa, porDia, revezaEntreVoces } from '../src/dados/regras/presentePlus';
import { PLAN_MONEY } from '../src/dados/regras/planos';
import { precoDeEntrada } from '../src/dados/regras/loja';

describe('o que o Plus fez no presente', () => {
  const contas = ['Aluguel', 'Luz', 'Internet', 'Gás', 'Água'].map(title => ({ title, active: true, recurring: true }));
  const tarefas = [
    { id: 't1', title: 'Lixo', recurrence_days: 3, opts: { r: ['a', 'b'] } },
    { id: 't2', title: 'Regar', recurrence_days: 2, opts: { r: ['a'] } },
    { id: 't3', title: 'Louça', recurrence_days: null, opts: { r: ['a', 'b'] } },
  ];
  const base = { contas, tarefas, pagamentos: [{ paid: true, paid_on: '2026-12-10' }, { paid: true, paid_on: '2026-11-30' }], gastos: [] as { day: string }[] };

  it('conta só o que aconteceu no período, com os nomes, e esconde o zero', () => {
    const conclusoes = [
      { task_id: 't1', title: 'Lixo', completed_at: '2026-12-08T10:00:00Z' },
      { task_id: 't2', title: 'Regar', completed_at: '2026-12-09T10:00:00Z' },
      { task_id: 't1', title: 'Lixo', completed_at: '2026-11-01T10:00:00Z' },
    ];
    const r = feitoPeloPlus({ ...base, conclusoes }, '2026-12-06', '2026-12-20', 9);
    expect(r.map(l => [l.chave, l.numero])).toEqual([['contas', 5], ['mya', 9], ['revezou', 1], ['pagas', 1]]);
    expect(r[0].detalhe).toBe('Aluguel, Luz, Internet e mais 2');
    expect(r[2].detalhe).toBe('lixo');
  });

  it('sem revezamento, conta as tarefas feitas; sem o uso da Mya, a linha some', () => {
    const conclusoes = [{ task_id: 't2', title: 'Regar', completed_at: '2026-12-09T10:00:00Z' }];
    const r = feitoPeloPlus({ ...base, conclusoes }, '2026-12-06', '2026-12-20', null);
    expect(r.map(l => l.chave)).toEqual(['contas', 'pagas', 'feitas']);
  });

  it('reveza só o que se repete e tem duas pessoas ou mais', () => {
    expect(tarefas.map(revezaEntreVoces)).toEqual([true, false, false]);
  });

  it('lista curta em português', () => {
    expect(listaCurta([])).toBeNull();
    expect(listaCurta(['Luz'])).toBe('Luz');
    expect(listaCurta(['Luz', 'Água'])).toBe('Luz e Água');
    expect(listaCurta(['Luz', 'Água', 'Gás'])).toBe('Luz, Água e Gás');
  });
});

describe('preço lido fácil', () => {
  it('por dia, sem arredondar para cima, e a âncora do anual é o ano no mensal', () => {
    expect(porDia(PLAN_MONEY.plus.ano, 'ano')).toBe(0.6);
    expect(porDia(PLAN_MONEY.eu.ano, 'ano')).toBe(0.35);
    expect(porDia(PLAN_MONEY.plus.mes, 'mes')).toBe(0.83);
    expect(anoNoMensal(PLAN_MONEY.plus.mes)).toBe(298.8);
  });
  it('a oferta de entrada só aparece quando a loja tem preço de entrada pago', () => {
    const p = (introPrice: unknown) => ({ identifier: 'plus_ano', product: { priceString: 'R$ 219,90', introPrice } }) as never;
    expect(precoDeEntrada(p({ price: 179.9, priceString: 'R$ 179,90' }))).toBe('R$ 179,90');
    expect(precoDeEntrada(p({ price: 0, priceString: 'R$ 0,00' }))).toBeNull();
    expect(precoDeEntrada(p(null))).toBeNull();
    expect(precoDeEntrada(null)).toBeNull();
  });
});

describe('combinar com a casa', () => {
  it('fala com quem mora junto, diz o valor por pessoa e só promete o presente quando está livre', () => {
    const m = mensagemDaCasa({ para: ['Rafa'], porPessoaMes: 'R$ 9,16', presenteLivre: true, dias: 14, link: 'https://homya.app/eu/plus' });
    expect(m).toMatch(/^Rafa, bora pôr o Homya Plus/);
    expect(m).toContain('R$ 9,16 por mês para cada um');
    expect(m).toContain('14 dias são de presente');
    expect(mensagemDaCasa({ para: ['A', 'B', 'C', 'D'], porPessoaMes: 'x', presenteLivre: false, dias: 14, link: 'l' })).toMatch(/^Bora/);
    expect(mensagemDaCasa({ para: ['Rafa'], porPessoaMes: 'x', presenteLivre: false, dias: 14, link: 'l' })).not.toContain('presente');
  });
});
