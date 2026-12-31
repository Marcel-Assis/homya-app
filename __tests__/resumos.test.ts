/* As abas organizam, o Hoje executa (DEC-M-240): as frases dos blocos de resumo da Casa e de Compras e o setor das linhas do Hoje */
import { fraseAcabando, haQuanto, numeroDoSeuDia, outrasComItens, resumoDasNotas, resumoDasTarefas, resumoDoMural, resumoDosComodos, setorDoItem } from '../src/dados/regras/resumos';

describe('Tarefas', () => {
  test('quanto falta até domingo, com a atrasada pelo nome', () => {
    expect(resumoDasTarefas({ feitas: 8, total: 12, atrasadas: 1 }, 'Limpar o banheiro')).toEqual({ frase: 'Faltam 4 até domingo', detalhe: '8 de 12 feitas · 1 atrasada: Limpar o banheiro', parte: 8 / 12 });
    expect(resumoDasTarefas({ feitas: 2, total: 3, atrasadas: 0 }).frase).toBe('Falta 1 até domingo');
    expect(resumoDasTarefas({ feitas: 3, total: 3, atrasadas: 0 }).frase).toBe('Tudo feito até domingo');
    expect(resumoDasTarefas({ feitas: 1, total: 5, atrasadas: 2 }, 'X').detalhe).toBe('1 de 5 feitas · 2 atrasadas');
  });
  test('sem nada na semana, uma frase e nenhuma barra', () => {
    expect(resumoDasTarefas({ feitas: 0, total: 0, atrasadas: 0 })).toEqual({ frase: 'Nada marcado até domingo', detalhe: null, parte: null });
  });
});

describe('Cômodos', () => {
  test('o que mais pede limpeza vira a frase', () => {
    expect(resumoDosComodos([{ nome: 'Banheiro', texto: 'há 9 dias' }, { nome: 'Cozinha', texto: 'sua vez' }], 2, 1)).toEqual({ frase: 'Banheiro: há 9 dias', detalhe: 'mais 1 pede limpeza · 2 em dia · 1 sem tarefas' });
  });
  test('todos em dia ou nenhum cômodo', () => {
    expect(resumoDosComodos([], 3, 0)).toEqual({ frase: 'Todos os cômodos em dia', detalhe: '3 em dia' });
    expect(resumoDosComodos([], 0, 0)).toBeNull();
  });
});

describe('Mural e Anotações', () => {
  const agora = new Date('2026-12-24T22:00:00Z');
  test('há quanto tempo', () => {
    expect(haQuanto('2026-12-24T21:59:40Z', agora)).toBe('agora');
    expect(haQuanto('2026-12-24T21:30:00Z', agora)).toBe('há 30 min');
    expect(haQuanto('2026-12-24T20:00:00Z', agora)).toBe('há 2 horas');
    expect(haQuanto('2026-12-22T22:00:00Z', agora)).toBe('há 2 dias');
  });
  test('o recado mais novo, cortado', () => {
    const r = resumoDoMural([{ user_id: 'a', body: 'antigo', created_at: '2026-12-20T10:00:00Z' }, { user_id: 'm', body: 'chego tarde hoje', created_at: '2026-12-24T20:00:00Z' }], u => (u === 'm' ? 'Marcel' : 'Ana'), agora);
    expect(r).toEqual({ frase: 'Marcel: "chego tarde hoje"', detalhe: 'há 2 horas' });
    expect(resumoDoMural([], () => '', agora)).toBeNull();
    expect(resumoDoMural([{ user_id: 'm', body: 'x'.repeat(80), created_at: '2026-12-24T20:00:00Z' }], () => 'M', agora)!.frase.length).toBeLessThan(70);
  });
  test('as anotações: quantas e a mais nova (as arquivadas ficam fora)', () => {
    const n = (body: string, updated_at: string, archived = false) => ({ body, updated_at, created_at: updated_at, archived });
    expect(resumoDasNotas([n('Senha do wi-fi\nabc', '2026-12-24'), n('Contatos', '2026-12-01'), n('velha', '2026-12-25', true)])).toEqual({ frase: '2 anotações', detalhe: 'a última: Senha do wi-fi' });
    expect(resumoDasNotas([n('x', '2026-12-01', true)])).toBeNull();
  });
});

describe('Compras', () => {
  test('o que está acabando, em uma frase', () => {
    expect(fraseAcabando(['Café'])).toBe('Café pode estar acabando');
    expect(fraseAcabando(['Café', 'Ovos'])).toBe('Café e ovos podem estar acabando');
    expect(fraseAcabando(['Café', 'Ovos', 'Leite', 'Pão'])).toBe('Café, ovos e mais 2 podem estar acabando');
    expect(fraseAcabando([])).toBe('');
  });
  test('as outras listas com o que falta (as vazias saem)', () => {
    const o = [{ list: 'Farmácia', done: false }, { list: 'Farmácia', done: true }, { list: 'Pet', done: false }];
    expect(outrasComItens(o, ['Farmácia', 'Pet', 'Presentes'])).toEqual([{ l: 'Farmácia', n: 1 }, { l: 'Pet', n: 1 }]);
  });
});

describe('Hoje', () => {
  test('o número do dia em palavras', () => {
    expect(numeroDoSeuDia(4, 9)).toEqual({ valor: '5 coisas', frase: 'ainda faltam para você hoje · 4 já feitas' });
    expect(numeroDoSeuDia(0, 1)).toEqual({ valor: '1 coisa', frase: 'ainda falta para você hoje' });
    expect(numeroDoSeuDia(3, 3).valor).toBe('Tudo feito');
    expect(numeroDoSeuDia(0, 0)).toEqual({ valor: null, frase: 'Nada para hoje' });
  });
  test('cada linha diz de qual aba veio', () => {
    expect(setorDoItem('tarefa')!.texto).toBe('Casa');
    expect(setorDoItem('tarefa', true)!.texto).toBe('Pets');
    expect(setorDoItem('conta')!.texto).toBe('Finanças');
    expect(setorDoItem('refeicao')!.texto).toBe('Compras');
    expect(setorDoItem('habito')).toBeNull();
    expect(setorDoItem('feito')).toBeNull();
  });
});
