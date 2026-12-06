/* O que se cria a partir do Pessoal nasce "Só eu" (Gus, 06/12/2026): a rota decide. */
import { ehDoPessoal } from '@/dados/regras/visibilidade';
import { DO_PESSOAL } from '../supabase/functions/homya-mcp/chat';

describe('ehDoPessoal', () => {
  it('o Pessoal e as páginas dele', () => {
    for (const r of ['/eu', '/eu/listas', '/eu/rotina/x', '/rotina', '/rotina/semana', '/habito/abc']) expect(ehDoPessoal(r)).toBe(true);
  });
  it('as outras abas e rotas parecidas não', () => {
    for (const r of ['/', '/casa', '/compras', '/dinheiro', '/tarefas', '/pedir', '/euforia', '/habitos', '', null, undefined]) expect(ehDoPessoal(r)).toBe(false);
  });
});

describe('chat aberto pelo Pessoal', () => {
  it('pede à IA que crie só para a pessoa', () => {
    expect(DO_PESSOAL).toContain('so_minha=true');
  });
});
