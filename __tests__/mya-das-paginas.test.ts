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

describe('o exemplo combina com a página (DEC-M-180)', () => {
  const { exemplosDoHabito, exemplosDoTipoDeDia } = require('../src/dados/regras/myaDasPaginas');
  it('o Histórico é das compras', () => {
    expect(exemplosDaPagina('/historico')?.[0]).toMatch(/mercado/);
  });
  it('as páginas do caminho das dívidas não repetem o mesmo pedido', () => {
    const primeiros = ['checkup', 'coach', 'negociar', 'imprevisto', 'quitei', 'virada'].map(p => exemplosDaPagina(`/financas/${p}`)?.[0]);
    expect(new Set(primeiros).size).toBe(6);
  });
  it('o hábito pelo tipo; o comum fica com os da página', () => {
    expect(exemplosDoHabito('sleep')[0]).toBe('dormi das 23h às 7h');
    expect(exemplosDoHabito('mood')).toBeUndefined(); // o humor saiu do app (DEC-M-200)
    expect(exemplosDoHabito('habit')).toBeUndefined();
    expect(exemplosDoTipoDeDia('Folga')[0]).toContain('dia de Folga');
  });
});
