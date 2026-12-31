/* Adicionar a um toque (DEC-M-217): o tipo em que o + abre */
import { temPagina, tipoDaAba, tipoDoEndereco, TIPOS_RAPIDOS } from '@/dados/regras/adicionar';
import { comEscolha, formDe, lerTarefaEscrita } from '@/dados/regras/tarefas';

describe('tipoDaAba', () => {
  it('Finanças abre na Conta, Compras na Compra, o resto na Tarefa', () => {
    expect(tipoDaAba('financas')).toBe('conta');
    expect(tipoDaAba('dinheiro')).toBe('conta');
    expect(tipoDaAba('compras')).toBe('compra');
    expect(tipoDaAba('casa')).toBe('tarefa');
    expect(tipoDaAba('hoje')).toBe('tarefa');
    expect(tipoDaAba('eu')).toBe('tarefa');
    expect(tipoDaAba(null)).toBe('tarefa');
  });
});

describe('Gasto e Conta têm página própria (DEC-M-256)', () => {
  it('os dois abrem direto na página; Tarefa e Compra ficam na janela rápida', () => {
    expect(TIPOS_RAPIDOS.filter(temPagina)).toEqual(['gasto', 'conta']);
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
