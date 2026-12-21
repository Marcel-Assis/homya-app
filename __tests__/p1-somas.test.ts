/* P1 da avaliação (Gus 12/12/2026): as somas de dinheiro e as repetições com teste.
   IA-018 previsão do mercado na quantidade da lista; IA-021 fechamento do cartão por cartão; IA-064 o mesmo pagamento nos dois
   lugares do Guardar; IA-024 adiar não empurra o ritmo; IA-030 "depois de feita" não inventa datas. E o custo da Mya: cache e contexto. */
import { precoNaQtd, previsao, type ItemLista } from '../src/dados/regras/compras';
import { faturaDe, faturaFecha, valorDoMes } from '../src/dados/regras/dinheiro';
import { progresso, type Lancamento, type Objetivo } from '../src/dados/regras/guardar';
import type { Conta, Pagamento } from '../src/dados/regras/hoje';
import { caiNoDia, colunasDe, formDe, optsAoAdiar, proximaData, quandoVolta } from '../src/dados/regras/tarefas';
import type { Tarefa } from '../src/dados/regras/hoje';
import { assuntosDoPedido, avisoDeLimite, esforcoDoPedido, comCacheNoFim, LETRAS_FORA_DO_ASSUNTO, partesNoAssunto } from '../supabase/functions/homya-mcp/chat';

/* ---------- IA-018: previsão do mercado ---------- */
const item = (title: string, quantity: string | null): ItemLista => ({ id: title, title, quantity, checked: false });

test('IA-018: o último preço vai para a quantidade da lista quando as medidas se comparam', () => {
  expect(precoNaQtd({ preco: 10, qtd: '1 kg' }, '2 kg')).toBe(20);
  expect(precoNaQtd({ preco: 10, qtd: '1 kg' }, '500 g')).toBe(5);
  expect(precoNaQtd({ preco: 8, qtd: '2 L' }, '1 L')).toBe(4);
  expect(precoNaQtd({ preco: 6, qtd: '2 un' }, '3 un')).toBe(9);
  expect(precoNaQtd({ preco: 6, qtd: '2' }, '3')).toBe(9); // número solto é unidade
  expect(precoNaQtd({ preco: 6, qtd: null }, '3')).toBe(18); // sem quantidade da última vez: 1 unidade
  expect(precoNaQtd({ preco: 14, qtd: '2 × 700 g' }, '700 g')).toBe(7); // duas embalagens antes, uma agora
});

test('IA-018: sem quantidade na lista, ou medidas que não se comparam, fica o preço da última vez', () => {
  expect(precoNaQtd({ preco: 10, qtd: '1 kg' }, null)).toBe(10);
  expect(precoNaQtd({ preco: 10, qtd: '1 kg' }, '')).toBe(10);
  expect(precoNaQtd({ preco: 10, qtd: '1 kg' }, '2 un')).toBe(10);
  expect(precoNaQtd({ preco: 5, qtd: '1 maço' }, '2 maços')).toBe(5);
});

test('IA-018: a previsão soma cada item na quantidade de agora', () => {
  const precos = new Map([
    ['arroz', { preco: 25, dia: '2026-12-01', qtd: '5 kg' }],
    ['banana', { preco: 6, dia: '2026-12-01', qtd: '1 kg' }],
  ]);
  const r = previsao([item('Arroz', '5 kg'), item('Banana', '2 kg'), item('Sabão', null)], precos);
  expect(r).toEqual({ total: 37, conhecidos: 2, de: 3 }); // antes somava 25 + 6 = 31
});

/* ---------- IA-021: fechamento do cartão ---------- */
const cartao = (o: Partial<Conta> = {}): Conta =>
  ({ id: 'card', title: 'Cartão', amount: null, due_day: 10, recurring: true, month: null, active: true, variable: true, private: false, installments: null, start_month: '2026-07-01',
    assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-07-01T12:00:00Z', created_by: 'eu', category: 'Cartão', ...o }) as Conta;

test('IA-021: sem dia de fechamento, a fatura fecha 7 dias antes do vencimento, como antes', () => {
  expect(faturaFecha(cartao(), '2026-12-01')).toBe('2026-12-03');
  expect(faturaDe(cartao(), '2026-12-03')).toBe('2026-12-01');
  expect(faturaDe(cartao(), '2026-12-04')).toBe('2027-01-01');
});

test('IA-021: com o dia escrito, fecha nele (no mesmo mês se vem antes do vencimento, senão no mês anterior)', () => {
  const c = cartao({ close_day: 3 }); // fecha 3, vence 10
  expect(faturaFecha(c, '2026-12-01')).toBe('2026-12-03');
  const nubank = cartao({ due_day: 5, close_day: 28 }); // fecha 28, vence 5 do mês seguinte
  expect(faturaFecha(nubank, '2027-01-01')).toBe('2026-12-28');
  expect(faturaDe(nubank, '2026-12-10')).toBe('2027-01-01');
  expect(faturaDe(nubank, '2026-12-28')).toBe('2027-01-01'); // o dia do fechamento ainda entra
  expect(faturaDe(nubank, '2026-12-29')).toBe('2027-02-01');
  // dia 31 num mês curto fecha no último dia
  expect(faturaFecha(cartao({ due_day: 10, close_day: 31 }), '2027-03-01')).toBe('2027-02-28');
});

test('IA-021: o valor da fatura do mês segue o fechamento do cartão', () => {
  const c = cartao({ due_day: 5, close_day: 28 });
  const g = (id: string, day: string, amount: number) => ({ id, user_id: 'eu', title: id, amount, category: null, day, private: false, bill_id: 'card' });
  const gs = [g('a', '2026-11-27', 40), g('b', '2026-11-29', 60)];
  expect(valorDoMes(c, '2026-12-01', [], gs, '2026-12-01')).toMatchObject({ v: 40, fatura: 1 });
  expect(valorDoMes(c, '2027-01-01', [], gs, '2026-12-01')).toMatchObject({ v: 60, fatura: 1 });
});

/* ---------- IA-064: Guardar sem contar duas vezes ---------- */
const obj = (o: Partial<Objetivo> = {}): Objetivo => ({
  id: 'g1', title: 'Cartão antigo', emoji: null, kind: 'debt', target: 1000, due: null, private: false, contrib: 'all', contributors: [], bill_id: 'b1', status: 'active',
  created_by: 'eu', created_at: '2026-09-01T10:00:00Z', ...o,
});
const lanc = (id: string, v: number, dia: string): Lancamento => ({ id, goal_id: 'g1', user_id: 'eu', amount: v, note: null, on_day: dia, created_at: `${dia}T10:00:00Z` });
const pago = (id: string, v: number, mes: string): Pagamento => ({ id, bill_id: 'b1', month: mes, amount: v, paid: true, paid_by: 'eu', paid_on: mes.slice(0, 8) + '12' });

test('IA-064: "Paguei" no objetivo e a conta ligada paga, com o mesmo valor no mesmo mês, contam uma vez', () => {
  const P = progresso(obj(), [lanc('e1', 200, '2026-12-12')], [pago('p1', 200, '2026-12-01')], []);
  expect(P.tem).toBe(200); // antes: 400
  expect(P.log.find(x => x.id === 'e1')?.repetida).toBe(true); // fica no histórico, para dar para desfazer
  expect(P.por).toEqual([{ uid: 'eu', v: 200 }]);
});

test('IA-064: valores diferentes, outro mês ou dois pagamentos seguem somando', () => {
  expect(progresso(obj(), [lanc('e1', 150, '2026-12-12')], [pago('p1', 200, '2026-12-01')], []).tem).toBe(350);
  expect(progresso(obj(), [lanc('e1', 200, '2026-11-12')], [pago('p1', 200, '2026-12-01')], []).tem).toBe(400);
  // dois "Paguei" de 200 e uma parcela de 200: só um "Paguei" é a mesma
  expect(progresso(obj(), [lanc('e1', 200, '2026-12-02'), lanc('e2', 200, '2026-12-20')], [pago('p1', 200, '2026-12-01')], []).tem).toBe(400);
  // outra pessoa guardando o mesmo valor no mesmo mês é outra contribuição (revisão do Codex no PR #455)
  const deB = { ...lanc('e1', 200, '2026-12-12'), user_id: 'b' };
  const P = progresso(obj(), [deB], [pago('p1', 200, '2026-12-01')], []);
  expect(P.tem).toBe(400);
  expect(P.por).toEqual(expect.arrayContaining([{ uid: 'eu', v: 200 }, { uid: 'b', v: 200 }]));
  // sem conta ligada, nada muda
  expect(progresso(obj({ bill_id: null }), [lanc('e1', 200, '2026-12-12')], [pago('p1', 200, '2026-12-01')], []).tem).toBe(200);
});

/* ---------- IA-024 e IA-030: repetições ---------- */
const tarefa = (o: Partial<Tarefa>): Tarefa => ({ id: 't', title: 'Trocar o filtro', due_date: '2026-12-01', recurrence_days: 15, opts: { fix: true }, status: 'open', ...o }) as Tarefa;

test('IA-024: adiar "a cada 15 dias" guarda a âncora e a próxima segue o ritmo antigo', () => {
  const t = tarefa({});
  const opts = optsAoAdiar(t);
  expect(opts).toEqual({ fix: true, ac: '2026-12-01' });
  const adiada = tarefa({ due_date: '2026-12-02', opts });
  // feita no dia 02: a próxima é 16/12 (do dia 01), e não 17/12 (do dia 02)
  expect(proximaData(adiada.due_date, '2026-12-02', 15, opts!)).toBe('2026-12-16');
  expect(quandoVolta(adiada, '2026-12-02')).toBe('2026-12-16');
  expect(caiNoDia(adiada, '2026-12-16')).toBe(true);
  expect(caiNoDia(adiada, '2026-12-17')).toBe(false);
  // sem âncora (o erro de antes), o ritmo andava um dia
  expect(proximaData('2026-12-02', '2026-12-02', 15, { fix: true })).toBe('2026-12-17');
});

test('IA-024: a cada 2 semanas não troca de semana ao adiar do sábado para o domingo', () => {
  const t = tarefa({ due_date: '2026-12-05', recurrence_days: 14, opts: { w: [6], n: 2 } }); // sábado
  const opts = optsAoAdiar(t)!;
  expect(opts.ac).toBe('2026-12-05');
  // adiada para domingo 06/12 (semana seguinte): a próxima é o sábado 19/12, e não 12/12
  expect(proximaData('2026-12-06', '2026-12-06', 14, opts)).toBe('2026-12-19');
  expect(proximaData('2026-12-06', '2026-12-06', 14, { w: [6], n: 2 })).toBe('2026-12-12');
});

test('IA-024: só ganha âncora o que conta da data marcada; a âncora vale uma vez e sai ao salvar pelo formulário', () => {
  expect(optsAoAdiar(tarefa({ opts: { w: [1] }, recurrence_days: 7 }))).toBeNull(); // toda segunda
  expect(optsAoAdiar(tarefa({ opts: { m: 5 }, recurrence_days: 30 }))).toBeNull(); // todo dia 5
  expect(optsAoAdiar(tarefa({ opts: { ad: true }, recurrence_days: 3 }))).toBeNull(); // depois de feita
  expect(optsAoAdiar(tarefa({ opts: null, recurrence_days: null }))).toBeNull(); // não repete
  expect(optsAoAdiar(tarefa({ opts: { fix: true, ac: '2026-11-16' } }))).toBeNull(); // já tem
  const t = tarefa({ due_date: '2026-12-02', opts: { fix: true, ac: '2026-12-01' } });
  expect(colunasDe(formDe(t, '2026-12-02'), t.opts).opts).not.toHaveProperty('ac');
});

test('IA-030: "depois de feita" não aparece em datas futuras inventadas, só na marcada', () => {
  const t = tarefa({ due_date: '2026-12-14', recurrence_days: 3, opts: { ad: true } });
  expect(caiNoDia(t, '2026-12-14')).toBe(true);
  expect(caiNoDia(t, '2026-12-17')).toBe(false);
  expect(caiNoDia(t, '2026-12-20')).toBe(false);
  // a cada 3 dias contando da data segue aparecendo
  expect(caiNoDia(tarefa({ due_date: '2026-12-14', recurrence_days: 3, opts: null }), '2026-12-17')).toBe(true);
});

/* ---------- Mya: cache da conversa, menos dados e teto da casa ---------- */
test('o cache vai no fim da última mensagem (texto ou resultado de bloco), sem mexer nas outras', () => {
  const ms = [{ role: 'user', content: 'oi' }, { role: 'assistant', content: [{ type: 'text', text: 'olá' }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'x', content: 'r' }] }];
  const c = comCacheNoFim(ms);
  expect(c[2].content).toEqual([{ type: 'tool_result', tool_use_id: 'x', content: 'r', cache_control: { type: 'ephemeral' } }]);
  expect(c[0]).toBe(ms[0]);
  expect(ms[2].content).toEqual([{ type: 'tool_result', tool_use_id: 'x', content: 'r' }]); // não muda a conversa guardada
  expect(comCacheNoFim([{ role: 'user', content: 'quanto falta pagar?' }])[0].content).toEqual([{ type: 'text', text: 'quanto falta pagar?', cache_control: { type: 'ephemeral' } }]);
  expect(comCacheNoFim([])).toEqual([]);
});

test('o assunto do pedido encurta as partes dos outros assuntos; pergunta solta leva tudo', () => {
  expect([...assuntosDoPedido('quanto falta pagar das contas?')]).toEqual(['dinheiro']);
  expect([...assuntosDoPedido('põe arroz na lista do mercado')]).toEqual(['compras']);
  expect([...assuntosDoPedido('oi, tudo bem?')]).toEqual([]);
  expect([...assuntosDoPedido('oi', 'eu')]).toEqual(['pessoal']);
  const longo = 'linha\n'.repeat(1000);
  const partes = partesNoAssunto(
    [['Perfil', longo], ['Tarefas abertas', longo, 14000, 'ver_tarefas', 'tarefas'], ['Contas do mês', longo, 6000, 'ver_contas', 'dinheiro']],
    assuntosDoPedido('a luz já foi paga?'),
  );
  expect(partes.map(p => p[2])).toEqual([undefined, LETRAS_FORA_DO_ASSUNTO, 6000]);
  expect(partesNoAssunto([['Tarefas abertas', longo, 14000, 'ver_tarefas', 'tarefas']], new Set())[0][2]).toBe(14000);
});

test('o teto da casa tem aviso próprio, sem número de pedidos', () => {
  expect(avisoDeLimite({ id: null, usados: 120, limite: 300, plus: true, motivo: 'casa' })).toMatch(/sua casa já usou bastante a Mya neste mês/);
});

it('a Mya pensa no máximo só para montar e planejar (Gus 21/12/2026: "demorando muito pra pensar")', () => {
  expect(esforcoDoPedido('anota pão')).toBe('low');
  expect(esforcoDoPedido('o que tenho hoje?')).toBe('low');
  expect(esforcoDoPedido('monta uma rotina de limpeza para a casa')).toBe('high');
  expect(esforcoDoPedido('como faço para gastar menos no mercado?')).toBe('high');
  expect(esforcoDoPedido('x'.repeat(120))).toBe('medium');
  // o segredo, quando definido, vale para todos, como antes
  expect(esforcoDoPedido('anota pão', 'high')).toBe('high');
  expect(esforcoDoPedido('anota pão', 'qualquer')).toBe('low');
});
