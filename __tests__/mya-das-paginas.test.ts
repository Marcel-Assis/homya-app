/* O campo da Mya nas abas: como o exemplo vira um chamado ("Mya, ..."). */
import { chamandoAMya } from '@/dados/regras/myaDasPaginas';

describe('chamando a Mya', () => {
  it('começa com "Mya, " e a 1ª letra minúscula', () => {
    expect(chamandoAMya('O que falta hoje?')).toBe('Mya, o que falta hoje?');
    expect(chamandoAMya('quanto sobra?')).toBe('Mya, quanto sobra?');
  });
  it('mantém a sigla do começo', () => {
    expect(chamandoAMya('TV nova em 10 vezes')).toBe('Mya, TV nova em 10 vezes');
  });
  it('texto vazio vira só o nome', () => {
    expect(chamandoAMya('  ')).toBe('Mya');
  });
});
