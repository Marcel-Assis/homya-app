/* Seu perfil na Seda (redesenho etapa 2): o selo do plano, "Quem mora aqui" e o nome do limite de avisos */
import { nomeDoLimite, quemMora, seloDoPlano } from '@/dados/regras/perfilSeda';

const agora = new Date('2026-12-10T12:00:00Z');
const plano = (o: Partial<{ user_id: string; until: string | null; lifetime: boolean; source: string; casa: boolean }>) => ({
  user_id: 'eu', tier: 'plus', until: null, lifetime: null, ...o,
});

describe('seloDoPlano', () => {
  it('sem plano ativo é Grátis', () => {
    expect(seloDoPlano('eu', [], agora)).toEqual({ texto: 'Grátis', plus: false });
    expect(seloDoPlano('eu', [plano({ until: '2026-11-01T00:00:00Z' })], agora).texto).toBe('Grátis');
  });
  it('Plus Casa com a data de fim', () => {
    expect(seloDoPlano('eu', [plano({ until: '2027-03-31T23:59:00Z' })], agora)).toEqual({ texto: 'Plus Casa · até 31/03/2027', plus: true });
  });
  it('Plus Só Eu e presente', () => {
    expect(seloDoPlano('eu', [plano({ casa: false })], agora).texto).toBe('Plus Só Eu');
    expect(seloDoPlano('eu', [plano({ source: 'presente', until: '2026-12-20T00:00:00Z' })], agora).texto).toBe('Presente de Plus · até 20/12/2026');
  });
  it('o Plus Casa de quem mora com você vale; o Só Eu dele não', () => {
    expect(seloDoPlano('eu', [plano({ user_id: 'outro' })], agora).plus).toBe(true);
    expect(seloDoPlano('eu', [plano({ user_id: 'outro', casa: false })], agora).plus).toBe(false);
  });
  it('para sempre fica sem data', () => {
    expect(seloDoPlano('eu', [plano({ lifetime: true, until: '2020-01-01T00:00:00Z' })], agora).texto).toBe('Plus Casa');
  });
});

describe('quemMora', () => {
  const m = (user_id: string, display_name: string) => ({ user_id, display_name });
  it('só você, um, dois e muitos', () => {
    expect(quemMora('eu', [m('eu', 'Gus')])).toBe('Só você');
    expect(quemMora('eu', [m('eu', 'Gus'), m('a', 'Marcel Assis')])).toBe('Marcel e você');
    expect(quemMora('eu', [m('eu', 'Gus'), m('a', 'Ana'), m('b', 'Léo')])).toBe('Ana, Léo e você');
    expect(quemMora('eu', [m('eu', 'Gus'), m('a', 'Ana'), m('b', 'Léo'), m('c', 'Bia')])).toBe('4 pessoas');
  });
});

it('nomeDoLimite', () => {
  expect(nomeDoLimite(2)).toBe('Poucos');
  expect(nomeDoLimite(4)).toBe('Normal');
  expect(nomeDoLimite(6)).toBe('Mais');
  expect(nomeDoLimite(5)).toBe('5 por dia');
});
