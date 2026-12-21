/* Adicionar a um toque (DEC-M-205): o tipo em que o + abre e a leitura do gasto da janela rápida */
import { lerGastoRapido, tipoDaAba, TIPOS_DE_GASTO_RAPIDOS } from '@/dados/regras/adicionar';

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
