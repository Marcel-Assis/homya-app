import { sugestoesDaIA, sugestoesDoChat } from '../src/dados/regras/sugestoesIA';
import type { Conta, Membro, Tarefa } from '../src/dados/regras/hoje';

const hoje = '2026-12-04';
const conta = (id: string, title: string, due_day: number, o: Partial<Conta> = {}) =>
  ({ id, title, amount: 100, due_day, recurring: true, month: null, active: true, variable: false, private: false, start_month: '2026-01-01', created_at: '2026-01-01T00:00:00Z', ...o }) as Conta;
const tarefa = (id: string, o: Partial<Tarefa> = {}) =>
  ({ id, household_id: 'c', title: id, due_date: hoje, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o }) as Tarefa;
const membros = [{ user_id: 'eu' }, { user_id: 'ma' }] as Membro[];
const vazio = { contas: [conta('x', 'Internet', 20)], pagamentos: [], tarefas: [], membros, compras: [] };

describe('sugestões da IA no Hoje', () => {
  it('a conta que vence hoje ou amanhã e não foi paga vira "Já paguei"', () => {
    const r = sugestoesDaIA({ ...vazio, contas: [conta('a', 'Luz', 5), conta('b', 'Água', 20)] }, 'eu', hoje, false);
    expect(r[0]).toEqual({ id: 'conta', frase: 'Luz vence amanhã', acao: 'Já paguei', pedido: 'Já paguei a conta Luz' });
  });
  it('a conta já paga não aparece; duas vencendo viram uma linha só', () => {
    const pg = { id: 'p', bill_id: 'a', month: '2026-12-01', amount: 100, paid: true, paid_by: 'eu', paid_on: hoje };
    expect(sugestoesDaIA({ ...vazio, contas: [conta('a', 'Luz', 4)], pagamentos: [pg] }, 'eu', hoje, false)).toEqual([]);
    expect(sugestoesDaIA({ ...vazio, contas: [conta('a', 'Luz', 4), conta('b', 'Gás', 5)] }, 'eu', hoje, false)[0].frase).toBe('2 contas vencem até amanhã');
  });
  it('no último dia do mês, a conta do dia 1 do mês seguinte vence amanhã (e paga no mês dela some)', () => {
    const c = conta('a', 'Aluguel', 1);
    expect(sugestoesDaIA({ ...vazio, contas: [c] }, 'eu', '2026-12-31', false)[0].frase).toBe('Aluguel vence amanhã');
    const pg = { id: 'p', bill_id: 'a', month: '2027-01-01', amount: 100, paid: true, paid_by: 'eu', paid_on: '2026-12-30' };
    expect(sugestoesDaIA({ ...vazio, contas: [c], pagamentos: [pg] }, 'eu', '2026-12-31', false).map(x => x.id)).not.toContain('conta');
  });
  it('três atrasadas, tarefas da casa sem dono e lista grande; no máximo 3', () => {
    const tarefas = [
      ...['a', 'b', 'c'].map(id => tarefa(id, { due_date: '2026-12-01' })),
      tarefa('d', { recurrence_days: 7 }), tarefa('e', { recurrence_days: 3 }),
    ];
    const compras = Array.from({ length: 9 }, () => ({ checked: false }));
    const r = sugestoesDaIA({ ...vazio, contas: [conta('a', 'Luz', 4)], tarefas, compras }, 'eu', hoje, false);
    expect(r.map(x => x.id)).toEqual(['conta', 'atrasadas', 'dono']);
  });
  it('quem mora só não recebe "sem dono"; casa sem contas recebe "Cadastrar"', () => {
    const tarefas = [tarefa('d', { recurrence_days: 7 }), tarefa('e', { recurrence_days: 3 })];
    expect(sugestoesDaIA({ ...vazio, tarefas }, 'eu', hoje, true)).toEqual([]);
    expect(sugestoesDaIA({ ...vazio, contas: [] }, 'eu', hoje, true).map(x => x.id)).toEqual(['sem-contas']);
  });
  it('a tarefa só de outra pessoa não conta como atrasada', () => {
    const tarefas = ['a', 'b', 'c'].map(id => tarefa(id, { due_date: '2026-12-01', private: true, created_by: 'ma' }));
    expect(sugestoesDaIA({ ...vazio, tarefas }, 'eu', hoje, false)).toEqual([]);
  });
});

describe('sugestões do chat (sem próximos pedidos na resposta)', () => {
  it('o que está acontecendo vem primeiro, depois as de costume; até 4 sem repetir', () => {
    const r = sugestoesDoChat({ ...vazio, contas: [conta('a', 'Luz', 5)] }, 'eu', hoje, false, 9);
    expect(r[0]).toBe('Já paguei a conta Luz');
    expect(r).toHaveLength(4);
    expect(new Set(r).size).toBe(4);
  });
  it('mudam com a hora e com o que a casa tem', () => {
    const manha = sugestoesDoChat({ ...vazio, contas: [] }, 'eu', hoje, false, 9);
    const noite = sugestoesDoChat({ ...vazio, compras: [{ checked: false }] }, 'eu', hoje, false, 20);
    expect(manha[0]).toBe('Quero cadastrar as contas fixas da casa');
    expect(manha).toContain('O que falta hoje?');
    expect(manha).toContain('Põe leite e café na lista');
    expect(noite[0]).toBe('O que tenho amanhã?');
    expect(noite).toContain('O que falta comprar?');
    expect(noite).toContain('Quanto falta pagar este mês?');
  });
});
