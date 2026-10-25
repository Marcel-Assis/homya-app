/* Amanhã, depois das 20h: o que amanhã tem para você. Hoje é quarta, 21/10/2026; amanhã, quinta, 22/10. */
import { caiNoDia, montarAmanha, mostraAmanha } from '../src/dados/regras/amanha';
import type { Conta, Dados, Tarefa } from '../src/dados/regras/hoje';

const EU = 'eu', H = '2026-10-21', A = '2026-10-22';
const t = (o: Partial<Tarefa>): Tarefa => ({ id: o.title ?? 'x', household_id: 'c', title: 'x', due_date: A, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o });
const c = (o: Partial<Conta>): Conta => ({ id: o.title ?? 'c', title: 'c', amount: 100, due_day: 22, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T00:00:00Z', ...o });
const base = (o: Partial<Dados>): Dados => ({ tarefas: [], conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: EU, display_name: 'Gus', avatar: null }, { user_id: 'ma', display_name: 'Marcel', avatar: null }], ...o });

test('só o que é seu: a tarefa do Marcel e a conta que ele paga ficam fora', () => {
  const a = montarAmanha(
    base({
      tarefas: [t({ title: 'Minha', assigned_to: EU }), t({ title: 'Da casa' }), t({ title: 'Do Marcel', assigned_to: 'ma' }), t({ title: 'Hoje', due_date: H })],
      contas: [c({ title: 'Luz' }), c({ title: 'Internet', assigned_to: 'ma' }), c({ title: 'Água', due_day: 10 })],
    }),
    EU, H,
  );
  expect(a.itens.map(i => i.titulo)).toEqual(['Minha', 'Da casa', 'Luz']);
  expect(a.resumo).toBe('2 tarefas, 1 conta');
});

test('a repetição que cai amanhã conta (todo dia, dias da semana), a de hoje que ainda está aberta não duplica', () => {
  const diaria = t({ title: 'Lixo', due_date: H, recurrence_days: 1 });
  const terQui = t({ title: 'Academia', due_date: '2026-10-20', recurrence_days: 7, opts: { w: [2, 4] } });
  const semanal = t({ title: 'Faxina', due_date: '2026-10-18', recurrence_days: 7 });
  const comFim = t({ title: 'Remédio', due_date: H, recurrence_days: 1, opts: {}, ...({ repeat_until: H } as object) });
  const a = montarAmanha(base({ tarefas: [diaria, terQui, semanal, comFim] }), EU, H);
  expect(a.itens.map(i => i.titulo)).toEqual(['Lixo', 'Academia']);
  expect(a.itens[0]).toMatchObject({ repete: true, detalhe: 'repete' });
  expect(caiNoDia(semanal, '2026-10-25')).toBe(true);
});

test('a conta já paga e o compromisso de outra pessoa "só eu" ficam fora; o com hora vem primeiro', () => {
  const a = montarAmanha(
    base({
      contas: [c({ id: 'luz', title: 'Luz' })],
      pagamentos: [{ id: 'p', bill_id: 'luz', month: '2026-10-01', amount: 100, paid: true, paid_by: EU, paid_on: H }],
      tarefas: [t({ title: 'Sem hora' })],
      compromissos: [
        { id: 'd', title: 'Dentista', on_day: A, at_time: '09:30:00', end_day: null, private: false, created_by: 'ma', yearly: false },
        { id: 's', title: 'Segredo', on_day: A, at_time: null, end_day: null, private: true, created_by: 'ma', yearly: false },
      ],
    }),
    EU, H,
  );
  expect(a.itens.map(i => i.titulo)).toEqual(['Dentista', 'Sem hora']);
  expect(a.resumo).toBe('1 tarefa, 1 compromisso');
});

test('só aparece depois das 20h e quando amanhã tem algo', () => {
  const cheio = montarAmanha(base({ tarefas: [t({ title: 'X' })] }), EU, H);
  expect(mostraAmanha(cheio, 19)).toBe(false);
  expect(mostraAmanha(cheio, 20)).toBe(true);
  expect(mostraAmanha(montarAmanha(base({}), EU, H), 21)).toBe(false);
});

test('amanhã: a mãe com tarefas dentro não conta sozinha', () => {
  const am = '2026-10-22';
  const ts = [
    { id: 'm', household_id: 'c', title: 'Arrumar a casa', due_date: am, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, opts: { b: true } },
    { id: 'k', household_id: 'c', title: 'Lixo', due_date: am, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, opts: { in: 'm' } },
  ];
  const a = montarAmanha({ tarefas: ts, conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: 'eu', display_name: 'Gus', avatar: null }] }, 'eu', '2026-10-21');
  expect(JSON.stringify(a)).not.toContain('Arrumar a casa');
  expect(JSON.stringify(a)).toContain('Lixo');
});
