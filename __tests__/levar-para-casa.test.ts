import { textoDoLevar } from '../src/dados/regras/levarParaCasa';

describe('Levar para outra casa (v209)', () => {
  it('mover explica que leva o histórico e diz a casa no botão', () => {
    const t = textoDoLevar('tarefa', 'mover', 'Casa da praia');
    expect(t.explica).toBe('A tarefa sai desta casa e vai com o histórico.');
    expect(t.botao).toBe('Mover para Casa da praia');
    expect(t.feito.replace('{titulo}', 'Lavar o banheiro')).toBe('Lavar o banheiro: foi para Casa da praia');
  });
  it('copiar começa do zero e concorda com o hábito', () => {
    const t = textoDoLevar('habito', 'copiar', 'Apê');
    expect(t.explica).toMatch(/começa do zero/);
    expect(t.feito).toBe('{titulo}: copiado para Apê');
    expect(textoDoLevar('habito', 'mover', 'Apê').explica).toBe('O hábito sai desta casa e vai com o histórico.');
  });
});

describe('Tirar da casa (v209)', () => {
  it('diz o que fica sem dono, no singular e no plural', () => {
    const { fraseDeTirar } = require('../src/dados/regras/levarParaCasa');
    expect(fraseDeTirar('Léo', 3, 2)).toBe('Léo deixa de ver as tarefas, compras e contas desta casa. as 3 tarefas e as 2 contas de Léo ficam sem dono, para a casa dividir de novo. Para voltar, precisa de um convite novo.'.replace('. as 3', '. As 3'));
    expect(fraseDeTirar('Bia', 0, 1)).toContain('A conta de Bia fica sem dono');
    expect(fraseDeTirar('Bia', 0, 0)).toBe('Bia deixa de ver as tarefas, compras e contas desta casa. Para voltar, precisa de um convite novo.');
  });
});
