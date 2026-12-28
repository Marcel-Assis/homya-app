/* Peças iguais no app todo (Gus 14/12/2026, DEC-M-186 a DEC-M-188): o próximo passo da Finanças, a linha do acerto e a linha do
   cartão dos hábitos. Só regras, sem tela. */
import { linhaDoAcerto } from '../src/dados/regras/dinheiroSeda';
import { fraseDosHabitos } from '../src/dados/regras/pessoalSeda';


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
