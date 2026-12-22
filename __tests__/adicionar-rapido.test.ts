/* Adicionar a um toque (DEC-M-217): o tipo em que o + abre e a leitura do gasto da janela rápida */
import { lerGastoRapido, tipoDaAba, tipoDoEndereco, TIPOS_DE_GASTO_RAPIDOS } from '@/dados/regras/adicionar';
import { comEscolha, formDe, lerTarefaEscrita } from '@/dados/regras/tarefas';

describe('tipoDaAba', () => {
  it('Finanças abre no Gasto, Compras na Compra, o resto na Tarefa', () => {
    expect(tipoDaAba('financas')).toBe('gasto');
    expect(tipoDaAba('dinheiro')).toBe('gasto');
    expect(tipoDaAba('compras')).toBe('compra');
    expect(tipoDaAba('casa')).toBe('tarefa');
    expect(tipoDaAba('hoje')).toBe('tarefa');
    expect(tipoDaAba('eu')).toBe('tarefa');
    expect(tipoDaAba(null)).toBe('tarefa');
  });
});

describe('lerGastoRapido', () => {
  const MAX = 10000000;
  it('pede o valor', () => {
    expect(lerGastoRapido('', 'Padaria', null, MAX)).toEqual({ ok: false, erro: 'Escreva quanto foi, como 12,50.' });
    expect(lerGastoRapido('0', 'Padaria', null, MAX).ok).toBe(false);
  });
  it('o nome escolhe o tipo, como no Novo gasto', () => {
    expect(lerGastoRapido('45', 'Farmácia', null, MAX)).toEqual({ ok: true, titulo: 'Farmácia', valor: 45, tipo: 'Saúde' });
  });
  it('sem nome, o nome é o tipo tocado, sem o emoji', () => {
    expect(lerGastoRapido('12,50', '', '🍽️ Comer fora', MAX)).toEqual({ ok: true, titulo: 'Comer fora', valor: 12.5, tipo: '🍽️ Comer fora' });
  });
  it('o tipo tocado vale por cima do nome', () => {
    expect(lerGastoRapido('30', 'Uber', 'Mercado', MAX)).toMatchObject({ ok: true, titulo: 'Uber', tipo: 'Mercado' });
  });
  it('sem nome e sem tipo, pede um dos dois', () => {
    expect(lerGastoRapido('30', '  ', null, MAX).ok).toBe(false);
  });
  it('confere o limite', () => {
    expect(lerGastoRapido('99999999', 'Casa', null, MAX).ok).toBe(false);
  });
  it('os tipos rápidos existem nos tipos de gasto', () => {
    expect(TIPOS_DE_GASTO_RAPIDOS).toHaveLength(5);
  });
});

/* a janela rápida monta a tarefa como a Nova tarefa: o escrito e, por cima, o que a pessoa tocou e o Quem vê (revisão do Codex no #516) */
describe('tarefa da janela rápida', () => {
  const hoje = '2026-12-21';
  const membros = [
    { user_id: 'eu', display_name: 'Gus', avatar: null },
    { user_id: 'ana', display_name: 'Ana', avatar: null },
  ];
  const montar = (nome: string, escolha: object, soEu: boolean) =>
    comEscolha({ ...formDe(null, hoje), titulo: nome }, lerTarefaEscrita(nome, membros, 'eu', hoje), { ...escolha, soEu, ...(soEu ? { quem: '' } : {}) });
  it('Só eu vale mesmo com uma pessoa escrita no nome', () => {
    expect(montar('Lavar o carro com Ana', {}, true)).toMatchObject({ soEu: true, quem: '' });
  });
  it('sem escolha, o dia e a pessoa escritos valem', () => {
    expect(montar('Lavar o carro com Ana sexta', {}, false)).toMatchObject({ quem: 'ana', dia: '2026-12-25' });
  });
  it('a pílula tocada vale por cima do escrito', () => {
    expect(montar('Lavar o carro sexta', { dia: '2026-12-22' }, false)).toMatchObject({ dia: '2026-12-22', titulo: 'Lavar o carro' });
  });
});

describe('tipoDoEndereco (os botões dos widgets, DEC-M-214)', () => {
  it('abre no tipo do endereço; o resto abre em Tarefa', () => {
    expect(tipoDoEndereco('gasto')).toBe('gasto');
    expect(tipoDoEndereco('compra')).toBe('compra');
    expect(tipoDoEndereco(['compra', 'gasto'])).toBe('compra');
    expect(tipoDoEndereco('habito')).toBe('tarefa');
    expect(tipoDoEndereco()).toBe('tarefa');
  });
});

describe('"paguei a luz" marca a conta do mês (DEC-M-225)', () => {
  const { contaDoGasto, tirarPaguei } = require('../src/dados/regras/adicionar');
  const luz = { id: 'l', title: 'Luz', private: false, created_by: 'eu' };
  const agua = { id: 'a', title: 'Conta de água', private: false, created_by: 'eu' };
  it('acha a conta aberta pelo nome, sem paguei, acento nem "conta de"', () => {
    expect(contaDoGasto('paguei a luz', [luz, agua], 'eu')?.id).toBe('l');
    expect(contaDoGasto('Luz', [luz], 'eu')?.id).toBe('l');
    expect(contaDoGasto('paguei a conta de água', [luz, { ...agua, title: 'Agua' }], 'eu')?.id).toBe('a');
    expect(contaDoGasto('paguei a conta de água', [luz, agua], 'eu')?.id).toBe('a');
    expect(contaDoGasto('água', [luz, agua], 'eu')?.id).toBe('a');
  });
  it('não marca com nome diferente, com duas contas iguais nem a "só eu" de outra pessoa', () => {
    expect(contaDoGasto('Luz do escritório', [luz], 'eu')).toBeNull();
    expect(contaDoGasto('luz', [luz, { ...luz, id: 'l2' }], 'eu')).toBeNull();
    expect(contaDoGasto('luz', [{ ...luz, private: true, created_by: 'outro' }], 'eu')).toBeNull();
  });
  it('tira o paguei do nome', () => expect(tirarPaguei('Paguei a luz')).toBe('luz'));
});
