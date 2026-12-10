/* As pílulas do cartão da IA (Gus 10/12/2026, print 8-ia-proposta): "Quando", "Quem faz", "Quem paga", "Quem vê", a marca de cada
   item da lista e o tempo total. Sem tela: as regras de src/dados/regras/escolhasDoCartao.ts. */
import { escolhasDe, itensComMarca, marcarItem, semInternos, totalDoPacote, valorComum } from '../src/dados/regras/escolhasDoCartao';

const casa = { eu: 'Bia', outros: ['Rafa'] };
const sozinha = { eu: 'Bia', outros: [] };
const pega = (bloco: string, c = casa, ps: Record<string, unknown>[] = [{}]) => Object.fromEntries(escolhasDe(bloco, c, ps).map(e => [e.chave, e]));

describe('tarefa: quando e quem faz', () => {
  const louca = { titulo: 'Lavar a louça', repetir_a_cada_dias: 2, so_minha: false, minutos: 10 };
  it('mostra o ritmo da IA mesmo fora dos de costume, e "Só uma vez" no fim', () => {
    const q = pega('criar_tarefa', casa, [{ ...louca, repetir_a_cada_dias: 3 }]).quando;
    expect(q.opcoes.map(o => o[1])).toEqual(['A cada 3 dias', 'Todo dia', 'A cada 2 dias', 'Toda semana', 'A cada 15 dias', 'Todo mês', 'Só uma vez']);
    expect(q.valor(louca)).toBe('2');
    expect(q.aplicar(louca, '7')).toEqual({ ...louca, repetir_a_cada_dias: 7 });
  });
  it('sem repetir, o revezamento sai e a tarefa fica da casa, sem dono', () => {
    const q = pega('criar_tarefa').quando;
    expect(q.aplicar({ ...louca, revezar: ['Bia', 'Rafa'] }, 'uma')).toEqual({ titulo: 'Lavar a louça', so_minha: false, minutos: 10 });
  });
  it('quem faz: revezar entre todos (só se repete), eu, cada morador, qualquer um e só minha', () => {
    const e = pega('criar_tarefa', casa, [louca]).quem;
    expect(e.opcoes.map(o => o[1])).toEqual(['Revezar', 'Eu', 'Rafa', 'Qualquer um', 'Só minha']);
    expect(e.aplicar(louca, 'revezar')).toEqual({ ...louca, revezar: ['Bia', 'Rafa'] });
    expect(e.aplicar({ ...louca, revezar: ['Bia', 'Rafa'] }, 'n:Rafa')).toEqual({ ...louca, quem_faz: 'Rafa' });
    expect(e.aplicar({ ...louca, quem_faz: 'Rafa' }, 'ninguem')).toEqual(louca);
    expect(e.aplicar({ ...louca, quem_faz: 'Rafa' }, 'so')).toEqual({ ...louca, so_minha: true });
    expect(e.valor({ ...louca, quem_faz: 'bia' })).toBe('eu');
    expect(e.valor({ ...louca, quem_faz: 'rafa' })).toBe('n:Rafa');
    expect(e.valor({ titulo: 'x' })).toBe('so');
    // tarefa que não repete: sem a pílula de revezar
    expect(pega('criar_tarefa', casa, [{ titulo: 'x' }]).quem.opcoes[0][1]).toBe('Eu');
  });
  it('sozinha na casa, só o "quando"', () => {
    expect(escolhasDe('criar_tarefa', sozinha, [louca]).map(e => e.chave)).toEqual(['quando']);
  });
  it('no pacote, marcada só a pílula que todas têm', () => {
    const q = pega('criar_tarefa').quando;
    expect(valorComum(q, [louca, louca])).toBe('2');
    expect(valorComum(q, [louca, { ...louca, repetir_a_cada_dias: 7 }])).toBeNull();
  });
});

describe('conta, gasto, compromisso e meta', () => {
  it('conta: repete e quem paga', () => {
    const { repete, paga } = pega('criar_conta');
    const luz = { titulo: 'Luz', dia_vencimento: 10, so_minha: false, quem_paga: 'Rafa' };
    expect(repete.aplicar(luz, 'uma')).toEqual({ ...luz, repete: 'uma_vez' });
    expect(paga.valor(luz)).toBe('n:Rafa');
    expect(paga.aplicar(luz, 'so')).toEqual({ titulo: 'Luz', dia_vencimento: 10, so_minha: true });
    expect(paga.aplicar(luz, 'casa')).toEqual({ titulo: 'Luz', dia_vencimento: 10, so_minha: false });
    expect(paga.aplicar(luz, 'eu')).toEqual({ ...luz, quem_paga: 'eu' });
  });
  it('gasto, compromisso e meta: de quem é (só com mais gente na casa)', () => {
    expect(pega('anotar_gasto').da_casa.aplicar({ valor: 10 }, 'casa')).toEqual({ valor: 10, da_casa: true });
    expect(pega('criar_compromisso').so_minha.aplicar({ titulo: 'x' }, 'casa')).toEqual({ titulo: 'x', so_minha: false });
    expect(pega('criar_meta').so_minha.valor({ tipo: 'divida' })).toBe('minha');
    expect(escolhasDe('anotar_gasto', sozinha, [{}])).toEqual([]);
    expect(escolhasDe('apagar_tarefa', casa, [{}])).toEqual([]);
  });
});

describe('lista de compras e tempo', () => {
  it('a marca tira e volta o item na mesma ordem, e o que é só do aparelho não vai ao servidor', () => {
    const a = { itens: [{ nome: 'Café' }, { nome: 'Leite', quantidade: '2 L' }, 'Pão'] };
    const sem = marcarItem(a, 'Leite');
    expect(sem.itens).toEqual([{ nome: 'Café' }, { nome: 'Pão' }]);
    expect(itensComMarca(sem).map(i => [i.nome, i.dentro])).toEqual([['Café', true], ['Leite', false], ['Pão', true]]);
    const volta = marcarItem(sem, 'Leite');
    expect(itensComMarca(volta).every(i => i.dentro)).toBe(true);
    expect(semInternos(sem)).toEqual({ itens: [{ nome: 'Café' }, { nome: 'Pão' }] });
    // o _sr_exato (Desfazer do treino) é do servidor: fica
    expect(semInternos({ ...sem, _sr_exato: true })).toEqual({ itens: [{ nome: 'Café' }, { nome: 'Pão' }], _sr_exato: true });
  });
  it('soma os minutos e divide por quem reveza', () => {
    const ps = [10, 15, 15, 10, 5].map(m => ({ minutos: m, revezar: ['Bia', 'Rafa'] }));
    expect(totalDoPacote(ps)).toEqual({ texto: '5 tarefas · ~55 min por vez', cada: '~28 min cada' });
    expect(totalDoPacote([{ minutos: 90 }])).toEqual({ texto: '1 tarefa · ~1h30 por vez', cada: null });
    expect(totalDoPacote([{}, {}])).toEqual({ texto: '2 tarefas', cada: null });
  });
});
