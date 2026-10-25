/* O Hoje: só o que é seu, na ordem certa (venceu, com hora, sem hora), e o "Agora". Hoje é terça, 21/10/2026, 9h. */
import { cortar, montarHoje, resumoDoDia, textoDoResumo, type Conta, type Dados, type Tarefa } from '../src/dados/regras/hoje';
import { filmesNoHoje } from '../src/dados/regras/hoje-mais';

const EU = 'eu', H = '2026-10-21';
const t = (o: Partial<Tarefa>): Tarefa => ({ id: o.title ?? 'x', household_id: 'c', title: 'x', due_date: H, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o });
const c = (o: Partial<Conta>): Conta => ({ id: o.title ?? 'c', title: 'c', amount: 100, due_day: 10, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T00:00:00Z', ...o });
const base = (o: Partial<Dados>): Dados => ({ tarefas: [], conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: EU, display_name: 'Gus', avatar: null }, { user_id: 'ma', display_name: 'Marcel', avatar: null }], ...o });

test('só o que é seu: a tarefa de outra pessoa fica fora', () => {
  const h = montarHoje(base({ tarefas: [t({ title: 'Minha', assigned_to: EU }), t({ title: 'Da casa' }), t({ title: 'Do Marcel', assigned_to: 'ma' })] }), EU, H, 540);
  expect(h.itens.map(i => i.titulo)).toEqual(['Minha', 'Da casa']);
});

test('ordem: o que venceu, o que tem hora (em ordem), o resto', () => {
  const h = montarHoje(
    base({
      tarefas: [t({ title: 'Sem hora' }), t({ title: 'Às 18h', due_time: '18:00:00' }), t({ title: 'Às 8h', due_time: '08:00:00' }), t({ title: 'Ontem', due_date: '2026-10-20' })],
      compromissos: [{ id: 'e', title: 'Dentista', on_day: H, at_time: '15:00:00', end_day: null, private: false, created_by: 'ma', yearly: false }],
    }),
    EU, H, 540,
  );
  expect(h.itens.map(i => i.titulo)).toEqual(['Ontem', 'Às 8h', 'Dentista', 'Às 18h', 'Sem hora']);
  expect(h.agora?.titulo).toBe('Ontem');
  expect(h.itens[0]).toMatchObject({ estado: 'atrasado', detalhe: ['venceu ontem'] });
});

test('Agora: sem nada vencido, o próximo com hora (o que começou há pouco ainda conta)', () => {
  const ts = [t({ title: 'Cedo', due_time: '07:00:00' }), t({ title: 'Às 8h40', due_time: '08:40:00' }), t({ title: 'Tarde', due_time: '14:00:00' })];
  expect(montarHoje(base({ tarefas: ts }), EU, H, 540).agora?.titulo).toBe('Às 8h40');
});

test('contas: a vencida e a de hoje entram; a paga e a que outra pessoa paga, não', () => {
  const h = montarHoje(
    base({
      contas: [c({ title: 'Luz', due_day: 10 }), c({ title: 'Água', due_day: 21 }), c({ title: 'Net', due_day: 5 }), c({ title: 'Aluguel', due_day: 1, assigned_to: 'ma' }), c({ title: 'Escola', due_day: 28 })],
      pagamentos: [{ id: 'p', bill_id: 'Net', month: '2026-10-01', amount: 100, paid: true, paid_by: EU, paid_on: '2026-10-05' }],
    }),
    EU, H, 540,
  );
  expect(h.itens.map(i => [i.titulo, i.detalhe[0]])).toEqual([['Luz', 'venceu dia 10'], ['Água', 'vence hoje']]);
});

test('limpeza por frequência não "atrasa"; a que só se repete atrasa, como em Tarefas e no PWA (isLate)', () => {
  const h = montarHoje(base({ tarefas: [t({ title: 'Varrer', due_date: '2026-10-19', recurrence_days: 15, opts: { f: true } })] }), EU, H, 540);
  expect(h.itens[0]).toMatchObject({ estado: 'normal' });
  const r = montarHoje(base({ tarefas: [t({ title: 'Varanda', due_date: '2026-10-19', recurrence_days: 2 })] }), EU, H, 540);
  expect(r.itens[0]).toMatchObject({ estado: 'atrasado', detalhe: ['venceu 19/10'] });
});

test('teto de 8: o que venceu e o que tem hora ficam à vista; uma a mais não vale "Ver mais"', () => {
  const nove = Array.from({ length: 9 }, (_, i) => t({ title: `T${i}`, id: `t${i}` }));
  expect(cortar(montarHoje(base({ tarefas: nove }), EU, H, 540).itens).resto).toBe(0);
  const doze = Array.from({ length: 12 }, (_, i) => t({ title: `T${i}`, id: `t${i}` }));
  expect(cortar(montarHoje(base({ tarefas: doze }), EU, H, 540).itens)).toMatchObject({ resto: 4 });
});

test('conta em dólar: o valor vai na moeda dela (não vira R$); paga, fica o que foi pago em real', () => {
  const h = montarHoje(base({ contas: [c({ title: 'Curso', amount: 19.9, currency: 'USD', due_day: 10 })] }), EU, H, 540);
  expect(h.itens[0]).toMatchObject({ tipo: 'conta', valor: 19.9, moeda: 'USD', simples: false });
  const real = montarHoje(base({ contas: [c({ title: 'Luz', due_day: 10 })] }), EU, H, 540);
  expect(real.itens[0]).toMatchObject({ moeda: null, simples: true });
});

test('a sessão de filme de hoje entra em Para hoje, na hora dela; quem disse que não vai não vê', () => {
  const ini = new Date(2026, 9, 21, 21, 0).getTime(), agora = new Date(2026, 9, 21, 9, 0).getTime();
  const f = { id: 'duna', title: 'Duna', session_at: new Date(ini).toISOString(), watched_on: null, watched_by: [] } as never;
  const fs = filmesNoHoje([f], [], EU, H, agora);
  expect(fs[0]).toMatchObject({ tipo: 'filme', titulo: 'Duna', hora: '21:00', estado: 'hoje' });
  expect(fs[0].detalhe[1]).toBe('você vai?');
  const h = montarHoje(base({ tarefas: [t({ title: 'Às 8', due_time: '08:00' }), t({ title: 'Sem hora' })] }), EU, H, 540, { filmes: fs });
  expect(h.itens.map(i => i.titulo)).toEqual(['Às 8', 'Duna', 'Sem hora']);
  expect(filmesNoHoje([f], [{ movie_id: 'duna', user_id: EU, going: false, rating: null }], EU, H, agora)).toEqual([]);
});

test('a conta que varia mostra o valor do mês anterior como estimativa', () => {
  const h = montarHoje(base({ contas: [c({ title: 'Luz', variable: true, amount: null, due_day: 21 })], pagamentos: [{ id: 'p', bill_id: 'Luz', month: '2026-09-01', amount: 164.3, paid: true, paid_by: EU, paid_on: '2026-09-21' }] }), EU, H, 540);
  expect(h.itens[0]).toMatchObject({ tipo: 'conta', valor: 164.3, est: true, simples: false });
});

test('a conta dividida mostra a sua parte e sai do Hoje quando a sua parte foi paga', () => {
  const cond = c({ title: 'Condomínio', amount: 640, due_day: 10, split: { mode: 'eq', parts: [{ u: EU }, { u: 'ma' }] } });
  const h = montarHoje(base({ contas: [cond] }), EU, H, 540);
  expect(h.itens.map(i => [i.titulo, i.detalhe, i.tipo === 'conta' ? i.valor : null])).toEqual([['Condomínio', ['venceu dia 10', 'sua parte'], 320]]);
  const paga = montarHoje(base({ contas: [cond], partes: [{ id: 'x', bill_id: 'Condomínio', month: '2026-10-01', user_id: EU, amount: 320, paid_on: H }] }), EU, H, 540);
  expect(paga.itens).toHaveLength(0);
});

test('as contas atrasadas de meses anteriores viram uma linha só, que abre Dinheiro', () => {
  const pg = (id: string) => ({ id, bill_id: 'Outra', month: '2026-09-01', amount: 1, paid: true, paid_by: EU, paid_on: '2026-09-01' });
  const h = montarHoje(
    base({ contas: [c({ title: 'Geladeira', amount: 320, due_day: 12 }), c({ title: 'Celular', amount: 59.9, due_day: 20 }), c({ title: 'Outra', due_day: 1 })], pagamentos: [pg('p1')] }),
    EU,
    H,
    540,
  );
  const j = h.itens.find(i => i.tipo === 'atrasadas');
  expect(j).toMatchObject({ titulo: '2 contas atrasadas', detalhe: ['desde 12/09'], valor: 379.9 });
  expect(h.itens.filter(i => i.tipo === 'conta').map(i => i.titulo)).toEqual(['Outra', 'Geladeira', 'Celular']);
  expect(h.nAtrasadas).toBe(5);
});

test('o dia da faxina mostra quantos passos são seus e ainda faltam', () => {
  const fax = t({ title: 'Dia da faxina', due_time: '09:00', subtasks: [{ id: 'a', t: 'Banheiro', done: false, u: EU }, { id: 'b', t: 'Cozinha', done: false, u: 'ma' }, { id: 'c', t: 'Pó', done: true, u: EU }, { id: 'd', t: 'Lixo', done: false, u: EU }] });
  const L = montarHoje(base({ tarefas: [fax] }), EU, H, 8 * 60).itens.find(i => i.id === fax.id)!;
  expect(L.detalhe).toEqual(['9h', '2 passos seus']);
});

test('resumo do dia: o que já foi feito, o que venceu e a próxima com hora; o compromisso não conta como coisa a fazer', () => {
  const d = base({
    tarefas: [t({ title: 'Ontem', due_date: '2026-10-20' }), t({ title: 'Cedo', due_time: '07:00:00' }), t({ title: 'Remédio', due_time: '21:00:00' }), t({ title: 'Sem hora' })],
    compromissos: [{ id: 'e', title: 'Dentista', on_day: H, at_time: '15:30:00', end_day: null, private: false, created_by: 'ma', yearly: false }],
    conclusoes: [{ id: 'k', task_id: 'z', title: 'Louça', user_id: EU, completed_at: '2026-10-21T08:00:00' }, { id: 'k2', task_id: 'y', title: 'Sala', user_id: 'ma', completed_at: '2026-10-21T08:00:00' }],
  });
  const r = resumoDoDia(montarHoje(d, EU, H, 540), 1, 540);
  expect(r).toMatchObject({ feitas: 2, total: 6, venceu: 1 });
  expect(r.proxima?.titulo).toBe('Dentista');
  expect(textoDoResumo(r)).toEqual({ titulo: '2 de 6 feitas', linha: '1 venceu · depois: Dentista, 15h30' });
});

test('resumo do dia: nada feito, tudo feito e o dia livre', () => {
  const h = montarHoje(base({ tarefas: [t({ title: 'Sem hora' })] }), EU, H, 540);
  expect(textoDoResumo(resumoDoDia(h, 0, 540))).toEqual({ titulo: '1 para hoje', linha: 'Comece por: Sem hora' });
  const feito = montarHoje(base({ conclusoes: [{ id: 'k', task_id: 'z', title: 'Louça', user_id: EU, completed_at: '2026-10-21T08:00:00' }] }), EU, H, 540);
  expect(textoDoResumo(resumoDoDia(feito, 0, 540))).toEqual({ titulo: 'Tudo feito por hoje', linha: 'Você fez 1 hoje. Bom trabalho.' });
  expect(textoDoResumo(resumoDoDia(montarHoje(base({}), EU, H, 540), 0, 540)).titulo).toBe('Seu dia está livre');
});
