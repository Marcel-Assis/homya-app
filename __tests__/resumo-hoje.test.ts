/* O fim do Hoje (Gus, 02/11): os passos da tarefa logo abaixo dela, cada um marcável, e o Resumo com uma linha por seção */
import { montarHoje, passosNoHoje, type Tarefa } from '../src/dados/regras/hoje';
import { cartoesDoResumo, type EntradaDoResumo } from '../src/dados/regras/resumo-hoje';

const base: EntradaDoResumo = {
  tarefas: { abertas: 0, atrasadas: 0 },
  habitos: null,
  compras: null,
  dinheiro: null,
  metas: { atras: 0, ativas: 0 },
  casa: null,
};
const cartao = (e: Partial<EntradaDoResumo>, k: string) => cartoesDoResumo({ ...base, ...e }).find(l => l.k === k);

describe('passos no Hoje', () => {
  const t = (subtasks: Tarefa['subtasks']) => ({ subtasks });
  test('mostra os seus passos e os de ninguém, com os cômodos; o de outra pessoa e o vazio não', () => {
    expect(passosNoHoje(t([{ id: 'a', t: 'Supino', done: true }, { id: 'b', t: 'Remada', done: false }]), 'eu')).toHaveLength(2);
    expect(passosNoHoje(t(null), 'eu')).toEqual([]);
    expect(passosNoHoje(t([{ id: 'a', t: 'Cozinha', done: false, u: 'eu' }]), 'eu')).toHaveLength(1);
    expect(passosNoHoje(t([{ id: 'a', t: 'Cozinha', done: false, u: 'outra' }, { id: 'b', t: 'Sala', done: false }]), 'eu').map(p => p.id)).toEqual(['b']);
    expect(passosNoHoje(t([{ id: 'a', t: 'Sala', done: false, r: true }]), 'eu')).toHaveLength(1);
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
    const L = cartoesDoResumo({
      tarefas: { abertas: 4, atrasadas: 0 },
      habitos: { feitos: 1, de: 4 },
      compras: { itens: 5, hoje: false, alerta: '' },
      dinheiro: { falta: 300, contas: 2, hoje: 0, atrasadas: 0 },
      metas: { atras: 0, ativas: 2 },
      casa: { titulo: 'Casa', numero: '80', unidade: 'de 150 pts', detalhe: 'faltam 3 tarefas' },
    });
    expect(L.map(l => [l.titulo, l.numero, l.unidade, l.detalhe])).toEqual([
      ['Tarefas', '4', 'abertas', 'nenhuma atrasada'],
      ['Hábitos', '1', 'de 4 hoje', undefined],
      ['Compras', '5', 'itens', 'na lista'],
      ['Dinheiro', 'R$ 300', 'a pagar', '2 contas no mês'],
      ['Metas', '2', 'ativas', undefined],
      ['Casa', '80', 'de 150 pts', 'faltam 3 tarefas'],
    ]);
    expect(L[1].pct).toBe(0.25);
    expect(cartoesDoResumo(base).map(l => l.k)).toEqual(['tarefas']);
  });
  test('o que pede atenção vai no detalhe, em vermelho', () => {
    expect(cartao({ tarefas: { abertas: 5, atrasadas: 2 } }, 'tarefas')).toMatchObject({ numero: '5', detalhe: '2 atrasadas', alerta: true });
    expect(cartao({ dinheiro: { falta: 90, contas: 3, hoje: 1, atrasadas: 1 } }, 'dinheiro')).toMatchObject({ detalhe: '1 conta atrasada', alerta: true });
    expect(cartao({ dinheiro: { falta: 90, contas: 3, hoje: 2, atrasadas: 0 } }, 'dinheiro')).toMatchObject({ detalhe: '2 vencem hoje', alerta: false });
    expect(cartao({ metas: { atras: 1, ativas: 3 } }, 'metas')).toMatchObject({ detalhe: '1 atrás do ritmo', alerta: true });
    expect(cartao({ compras: { itens: 8, hoje: false, alerta: 'R$ 40 acima da verba' } }, 'compras')).toMatchObject({ detalhe: 'R$ 40 acima da verba', alerta: true });
  });
  test('os dias calmos também dizem algo', () => {
    expect(cartao({}, 'tarefas')).toMatchObject({ numero: '0', detalhe: 'tudo em dia' });
    expect(cartao({ habitos: { feitos: 3, de: 3 } }, 'habitos')?.detalhe).toBe('todos feitos');
    expect(cartao({ habitos: { feitos: 0, de: 0 } }, 'habitos')).toBeUndefined();
    expect(cartao({ compras: { itens: 0, hoje: false, alerta: '' } }, 'compras')?.detalhe).toBe('lista vazia');
    expect(cartao({ compras: { itens: 2, hoje: true, alerta: '' } }, 'compras')?.detalhe).toBe('mercado hoje');
    expect(cartao({ dinheiro: { falta: 0, contas: 0, hoje: 0, atrasadas: 0 } }, 'dinheiro')).toMatchObject({ numero: 'R$ 0', detalhe: 'tudo pago no mês' });
  });
});
