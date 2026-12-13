/* O campo da Mya nas páginas de dentro (DEC-M-171): quais páginas ganham o campo e como o exemplo vira um chamado ("Mya, ..."). */
import { chamandoAMya, exemplosDaPagina } from '@/dados/regras/myaDasPaginas';

describe('exemplos da Mya por página', () => {
  it('as páginas de conteúdo têm exemplos', () => {
    for (const c of ['/financas/dividas', '/financas/limites', '/tarefas', '/habito/hw', '/habito/hg/e1', '/casa/pets', '/compras/cardapio', '/compras/lista/Farmácia', '/conta/b1']) {
      expect(exemplosDaPagina(c)?.length).toBeGreaterThan(0);
    }
  });
  it('ajustes, perfil, formulários, o chat e o modo mercado ficam sem o campo', () => {
    for (const c of ['/eu/ajustes', '/eu/perfil', '/eu/mya', '/eu/plus', '/pedir', '/mercado', '/nota/n1', '/entrar', '/']) {
      expect(exemplosDaPagina(c)).toBeNull();
    }
  });
  it('a barra no fim e o ?parâmetro não mudam a página', () => {
    expect(exemplosDaPagina('/financas/dividas/')).toEqual(exemplosDaPagina('/financas/dividas'));
    expect(exemplosDaPagina('/tarefas?de=hoje')).toEqual(exemplosDaPagina('/tarefas'));
  });
});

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
