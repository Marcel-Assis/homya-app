/* O fim do Hoje (Gus, 02/11): os passos da tarefa logo abaixo dela, cada um marcável, e o Resumo com uma linha por seção */
import { montarHoje, passosNoHoje, type Tarefa } from '../src/dados/regras/hoje';
import { linhasDoResumo, type EntradaDoResumo } from '../src/dados/regras/resumo-hoje';

const base: EntradaDoResumo = {
  tarefas: { abertas: 0, atrasadas: 0 },
  habitos: null,
  compras: null,
  dinheiro: null,
  metas: { atras: 0, ativas: 0 },
  casa: null,
};
const valor = (e: Partial<EntradaDoResumo>, k: string) => linhasDoResumo({ ...base, ...e }).find(l => l.k === k);

describe('passos no Hoje', () => {
  const t = (subtasks: Tarefa['subtasks']) => ({ subtasks });
  test('a tarefa comum mostra os passos; vazio e o dia da faxina não', () => {
    expect(passosNoHoje(t([{ id: 'a', t: 'Supino', done: true }, { id: 'b', t: 'Remada', done: false }]))).toHaveLength(2);
    expect(passosNoHoje(t(null))).toEqual([]);
    expect(passosNoHoje(t([{ id: 'a', t: 'Cozinha', done: false, u: 'eu' }]))).toEqual([]);
    expect(passosNoHoje(t([{ id: 'a', t: 'Sala', done: false, r: true }]))).toEqual([]);
    expect(passosNoHoje(t([{ id: 'a', t: '  ', done: false }]))).toEqual([]);
  });
  test('o detalhe da linha diz quantos passos já foram', () => {
    const tarefa = { id: 't1', title: 'Treino', due_date: '2026-11-02', due_time: '18:00:00', status: 'open', assigned_to: 'eu', private: true, recurrence_days: null, created_by: 'eu', subtasks: [{ id: 'a', t: 'Supino', done: true }, { id: 'b', t: 'Remada', done: false }, { id: 'c', t: 'Puxada', done: false }] } as unknown as Tarefa;
    const d = { tarefas: [tarefa], conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: 'eu', display_name: 'Eu' }] } as never;
    const h = montarHoje(d, 'eu', '2026-11-02', 600);
    expect(h.itens.find(i => i.id === 't1')?.detalhe).toEqual(['18h', '1 de 3 passos']);
  });
});

describe('Resumo do Hoje', () => {
  test('a ordem é fixa e só entra o que está ligado', () => {
    const L = linhasDoResumo({
      tarefas: { abertas: 4, atrasadas: 0 },
      habitos: { feitos: 1, de: 3 },
      compras: { itens: 5, hoje: false, alerta: '' },
      dinheiro: { falta: 300, contas: 2, hoje: 0, atrasadas: 0 },
      metas: { atras: 0, ativas: 2 },
      casa: { titulo: 'Casa', valor: 'faltam 3 tarefas' },
    });
    expect(L.map(l => [l.titulo, l.valor])).toEqual([
      ['Tarefas', '4 abertas'],
      ['Hábitos', '1 de 3 hoje'],
      ['Compras', '5 itens'],
      ['Dinheiro', 'falta R$ 300 no mês'],
      ['Metas', '2 ativas'],
      ['Casa', 'faltam 3 tarefas'],
    ]);
    expect(linhasDoResumo(base).map(l => l.k)).toEqual(['tarefas']);
  });
  test('o que pede atenção vem primeiro na linha, em vermelho', () => {
    expect(valor({ tarefas: { abertas: 5, atrasadas: 2 } }, 'tarefas')).toMatchObject({ valor: '2 atrasadas', alerta: true });
    expect(valor({ dinheiro: { falta: 90, contas: 3, hoje: 1, atrasadas: 1 } }, 'dinheiro')).toMatchObject({ valor: '1 conta atrasada', alerta: true });
    expect(valor({ dinheiro: { falta: 90, contas: 3, hoje: 2, atrasadas: 0 } }, 'dinheiro')?.valor).toBe('2 contas vencem hoje');
    expect(valor({ metas: { atras: 1, ativas: 3 } }, 'metas')).toMatchObject({ valor: '1 atrás do ritmo', alerta: true });
    expect(valor({ compras: { itens: 8, hoje: false, alerta: 'R$ 40 acima da verba' } }, 'compras')).toMatchObject({ valor: 'R$ 40 acima da verba', alerta: true });
  });
  test('os dias calmos também dizem algo', () => {
    expect(valor({}, 'tarefas')?.valor).toBe('em dia');
    expect(valor({ habitos: { feitos: 3, de: 3 } }, 'habitos')?.valor).toBe('todos feitos hoje');
    expect(valor({ habitos: { feitos: 0, de: 0 } }, 'habitos')).toBeUndefined();
    expect(valor({ compras: { itens: 0, hoje: false, alerta: '' } }, 'compras')?.valor).toBe('lista vazia');
    expect(valor({ compras: { itens: 2, hoje: true, alerta: '' } }, 'compras')?.valor).toBe('mercado hoje · 2 itens');
    expect(valor({ dinheiro: { falta: 0, contas: 0, hoje: 0, atrasadas: 0 } }, 'dinheiro')?.valor).toBe('tudo pago no mês');
  });
});
