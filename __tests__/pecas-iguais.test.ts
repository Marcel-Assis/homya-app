/* Peças iguais no app todo (Gus 14/12/2026, DEC-M-186 a DEC-M-188): o próximo passo da Finanças, a linha do acerto e a linha do
   cartão dos hábitos. Só regras, sem tela. */
import { proximoPasso } from '../src/dados/regras/caminho';
import { linhaDoAcerto } from '../src/dados/regras/dinheiroSeda';
import { fraseDosHabitos } from '../src/dados/regras/pessoalSeda';

const base = { contasDoMes: 2000, temPlano: false, temRenda: true, temLimites: false, fezCheckup: false };
const divida = { nome: 'Cartão Nubank', parcela: 750, dia: 15, livre: 'mai/27' };

describe('Seu próximo passo (DEC-M-188)', () => {
  it('a parcela da dívida vem primeiro, com Feito', () => {
    const p = proximoPasso({ ...base, divida });
    expect(p).toMatchObject({ etapa: 1, acao: 'divida', botao: 'Feito' });
    expect(p.titulo).toBe('Pagar R$ 750,00 em Cartão Nubank até dia 15');
    expect(p.detalhe).toBe('Sair do vermelho · livres em mai/27');
  });
  it('a parcela já paga no mês passa a vez aos limites', () => {
    expect(proximoPasso({ ...base, divida, parcelaPaga: true })).toMatchObject({ etapa: 1, acao: 'limites', botao: 'Montar' });
  });
  it('sem dívida: os limites (com renda), depois o check-up, depois o caminho', () => {
    expect(proximoPasso(base).acao).toBe('limites');
    expect(proximoPasso({ ...base, temRenda: false }).acao).toBe('checkup');
    expect(proximoPasso({ ...base, temLimites: true }).acao).toBe('checkup');
    const c = proximoPasso({ ...base, temLimites: true, fezCheckup: true });
    expect(c).toMatchObject({ acao: 'caminho', etapa: 2, botao: 'Guardar' });
    expect(c.titulo.startsWith('Criar a reserva')).toBe(true);
  });
});

describe('linhaDoAcerto (DEC-M-187)', () => {
  const nome = (u: string) => (u === 'ma' ? 'Marcel' : 'Ana');
  it('quem deve e quanto no título; a quem e o mês no detalhe', () => {
    expect(linhaDoAcerto('eu', 'ma', 'eu', nome, 'R$ 21,33', 'dezembro')).toEqual({ titulo: 'Você deve R$ 21,33', detalhe: 'a Marcel · acerto de dezembro' });
    expect(linhaDoAcerto('ma', 'eu', 'eu', nome, 'R$ 10,00', 'dezembro')).toEqual({ titulo: 'Marcel te deve R$ 10,00', detalhe: 'acerto de dezembro' });
    expect(linhaDoAcerto('an', 'ma', 'eu', nome, 'R$ 5,00', 'dezembro').detalhe).toBe('a Marcel · acerto de dezembro');
  });
});

describe('fraseDosHabitos (DEC-M-186)', () => {
  it('fala dos hábitos, como o número', () => {
    expect(fraseDosHabitos([], 3)).toBe('Nenhum ainda hoje');
    expect(fraseDosHabitos(['Beber água'], 3)).toBe('Beber água já foi');
    expect(fraseDosHabitos(['Beber água', 'Meditar'], 10)).toBe('Beber água e Meditar já foram');
    expect(fraseDosHabitos(['Ler', 'Treinar', 'Água', 'Sono'], 10)).toBe('Ler, Treinar e mais 2 já foram');
    expect(fraseDosHabitos(['Ler', 'Treinar'], 2)).toBe('Todos em dia hoje');
    expect(fraseDosHabitos([], 0)).toBe('');
  });
});
