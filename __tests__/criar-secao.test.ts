/* o + abre o Criar com os blocos da seção onde a pessoa está primeiro (Gus, 01/11) */
import { GRUPOS_CRIAR, gruposDaSecao, PRIMEIRO_DA_SECAO, secaoDaAba, sugeridas, type SecaoCriar } from '@/dados/regras/busca';

const ids = (gs: { opcoes: { id: string }[] }[]) => gs.flatMap(g => g.opcoes.map(o => o.id));
const todos = ids(GRUPOS_CRIAR).sort();

describe('gruposDaSecao', () => {
  it.each(Object.keys(PRIMEIRO_DA_SECAO) as SecaoCriar[])('%s: o primeiro bloco é o da seção e nada some nem se repete', s => {
    const gs = gruposDaSecao(s);
    expect(gs[0].titulo).toBe(PRIMEIRO_DA_SECAO[s].titulo);
    expect(gs[0].opcoes.map(o => o.id)).toEqual(PRIMEIRO_DA_SECAO[s].ids);
    expect(ids(gs).sort()).toEqual(todos);
    expect(gs.every(g => g.opcoes.length > 0)).toBe(true);
  });
  it('A Rotina começa pela tarefa; Finanças pelo gasto; o Hoje pelo rápido (tarefa, anotação, gasto)', () => {
    expect(gruposDaSecao('rotina')[0].opcoes[0].id).toBe('tarefa');
    expect(gruposDaSecao('dinheiro')[0].opcoes[0].id).toBe('gasto');
    expect(gruposDaSecao().slice(0, 1).flatMap(g => g.opcoes.map(o => o.id))).toEqual(expect.arrayContaining(['tarefa', 'compra', 'gasto']));
  });
  it('todo id do primeiro bloco existe no Criar', () => {
    for (const s of Object.values(PRIMEIRO_DA_SECAO)) for (const id of s.ids) expect(todos).toContain(id);
  });
});

describe('secaoDaAba', () => {
  it('as abas com seção própria; o resto cai no Hoje', () => {
    expect(secaoDaAba('rotina')).toBe('rotina');
    expect(secaoDaAba('eu')).toBe('eu');
    expect(secaoDaAba('casa')).toBe('casa');
    expect(secaoDaAba('dinheiro')).toBe('dinheiro');
    expect(secaoDaAba('index')).toBe('hoje');
    expect(secaoDaAba(null)).toBe('hoje');
  });
});

describe('Criar com pouca decisão (Gus 16/11)', () => {
  it.each(Object.keys(PRIMEIRO_DA_SECAO) as SecaoCriar[])('%s: no máximo 4 à vista', s => {
    expect(PRIMEIRO_DA_SECAO[s].ids.length).toBeLessThanOrEqual(4);
  });
});

describe('sugeridas (Gus 16/11)', () => {
  it.each(Object.keys(PRIMEIRO_DA_SECAO) as SecaoCriar[])('%s: até 4, nenhuma repete as da seção', s => {
    const sg = sugeridas(s).map(o => o.id);
    expect(sg.length).toBeLessThanOrEqual(4);
    for (const id of sg) expect(PRIMEIRO_DA_SECAO[s].ids).not.toContain(id);
  });
  it('o que a pessoa mais abre pelo + vem primeiro', () => {
    expect(sugeridas('hoje', { treino: 5, dieta: 2 })[0].id).toBe('treino');
    expect(sugeridas('hoje', { treino: 5, dieta: 2 })[1].id).toBe('dieta');
  });
  it('sem uso, a ordem fixa; o que não aparece para a pessoa fica de fora', () => {
    expect(sugeridas('hoje').map(o => o.id)).toEqual(['compromisso', 'habito', 'conta', 'remedio']);
    expect(sugeridas('hoje', {}, o => o.id !== 'conta').map(o => o.id)).toEqual(['compromisso', 'habito', 'remedio', 'abastecer']);
  });
});
