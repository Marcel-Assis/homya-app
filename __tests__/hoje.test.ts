/* O Hoje: só o que é seu, na ordem certa (venceu, com hora, sem hora), e o "Agora". Hoje é terça, 21/10/2026, 9h. */
import { cortar, guardarDe, maeQueFecha, montarHoje, resumoDoDia, textoDoResumo, type Conta, type Dados, type Tarefa } from '../src/dados/regras/hoje';
import { contasPagasHoje, etapasFeitasHoje, etapasNoHoje, filmesNoHoje, habitosFeitosHoje, linhaDoMercado } from '../src/dados/regras/hoje-mais';
import type { Ctx as HCtx, Habito } from '../src/dados/regras/habitos';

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
  expect(h.itens[0]).toMatchObject({ estado: 'atrasado', detalhe: ['atrasada desde ontem'] });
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
  expect(h.itens.map(i => [i.titulo, i.detalhe[0]])).toEqual([['Luz', 'atrasada desde 10/10'], ['Água', 'vence hoje']]);
});

test('limpeza por frequência não "atrasa"; a que só se repete atrasa, como em Tarefas e no PWA (isLate)', () => {
  const h = montarHoje(base({ tarefas: [t({ title: 'Varrer', due_date: '2026-10-19', recurrence_days: 15, opts: { f: true } })] }), EU, H, 540);
  expect(h.itens[0]).toMatchObject({ estado: 'normal' });
  const r = montarHoje(base({ tarefas: [t({ title: 'Varanda', due_date: '2026-10-19', recurrence_days: 2 })] }), EU, H, 540);
  expect(r.itens[0]).toMatchObject({ estado: 'atrasado', detalhe: ['atrasada desde 19/10'] });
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
  expect(h.itens.map(i => [i.titulo, i.detalhe, i.tipo === 'conta' ? i.valor : null])).toEqual([['Condomínio', ['atrasada desde 10/10', 'sua parte'], 320]]);
  const paga = montarHoje(base({ contas: [cond], partes: [{ id: 'x', bill_id: 'Condomínio', month: '2026-10-01', user_id: EU, amount: 320, paid_on: H }] }), EU, H, 540);
  expect(paga.itens).toHaveLength(0);
});

test('as contas atrasadas de meses anteriores viram uma linha só, que abre Finanças', () => {
  const pg = (id: string) => ({ id, bill_id: 'Outra', month: '2026-09-01', amount: 1, paid: true, paid_by: EU, paid_on: '2026-09-01' });
  const h = montarHoje(
    base({ contas: [c({ title: 'Geladeira', amount: 320, due_day: 12 }), c({ title: 'Celular', amount: 59.9, due_day: 20 }), c({ title: 'Outra', due_day: 1 })], pagamentos: [pg('p1')] }),
    EU,
    H,
    540,
  );
  const j = h.itens.find(i => i.tipo === 'atrasadas');
  /* a mesma conta atrasada em setembro e outubro fica numa linha só (a das antigas), com a soma dos dois meses */
  expect(j).toMatchObject({ titulo: '2 contas atrasadas', detalhe: ['desde 12/09'], valor: 759.8 });
  expect(h.itens.filter(i => i.tipo === 'conta').map(i => i.titulo)).toEqual(['Outra']);
  expect(h.nAtrasadas).toBe(5);
});

test('o dia da faxina conta só os seus passos', () => {
  const fax = t({ title: 'Dia da faxina', due_time: '09:00', subtasks: [{ id: 'a', t: 'Banheiro', done: false, u: EU }, { id: 'b', t: 'Cozinha', done: false, u: 'ma' }, { id: 'c', t: 'Pó', done: true, u: EU }, { id: 'd', t: 'Lixo', done: false, u: EU }] });
  const L = montarHoje(base({ tarefas: [fax] }), EU, H, 8 * 60).itens.find(i => i.id === fax.id)!;
  /* os seus passos aparecem abaixo da tarefa (Gus, 02/11); o de outra pessoa fica com ela */
  expect(L.detalhe).toEqual(['9h', '1 de 3 passos']);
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
  expect(textoDoResumo(r)).toEqual({ titulo: '2 de 6 feitas', linha: '1 venceu · depois: Dentista, 15h30', botao: null });
});

test('resumo do dia: nada feito, tudo feito e o dia livre', () => {
  const h = montarHoje(base({ tarefas: [t({ title: 'Sem hora' })] }), EU, H, 540);
  expect(textoDoResumo(resumoDoDia(h, 0, 540))).toEqual({ titulo: '1 para hoje', linha: 'Comece por: Sem hora', botao: null });
  const feito = montarHoje(base({ conclusoes: [{ id: 'k', task_id: 'z', title: 'Louça', user_id: EU, completed_at: '2026-10-21T08:00:00' }] }), EU, H, 540);
  expect(textoDoResumo(resumoDoDia(feito, 0, 540))).toEqual({ titulo: 'Tudo feito por hoje', linha: 'Você fez 1 hoje. Bom trabalho.', botao: null });
  expect(textoDoResumo(resumoDoDia(montarHoje(base({}), EU, H, 540), 0, 540)).titulo).toBe('Seu dia está livre');
});

/* tarefa com tarefas dentro (blockRowHtml do PWA): a mãe com as de dentro de hoje; a feita por alguém da casa continua, riscada */
test('a mãe junta as de dentro; a que o Marcel fez hoje continua no meu Hoje', () => {
  const mae = t({ title: 'Arrumar a casa', due_time: '08:00:00', opts: { b: true } });
  const areia = t({ title: 'Limpar areia', due_date: '2026-10-22', recurrence_days: 1, opts: { in: 'Arrumar a casa' } });
  const lixo = t({ title: 'Tirar o lixo', opts: { in: 'Arrumar a casa' } });
  const velha = t({ title: 'Regar', due_date: '2026-10-20', opts: { in: 'Arrumar a casa' } });
  const feita = { id: 'k', task_id: 'Limpar areia', title: 'Limpar areia', user_id: 'ma', completed_at: '2026-10-21T08:10:00' };
  const h = montarHoje(base({ tarefas: [mae, areia, lixo, velha], conclusoes: [feita] }), EU, H, 540);
  /* a de dentro que venceu fica solta, com as atrasadas; a mãe não aparece sozinha */
  expect(h.itens.map(i => i.titulo)).toEqual(['Regar', 'Arrumar a casa']);
  const b = h.itens[1];
  expect(b).toMatchObject({ tipo: 'bloco', hora: '08:00', detalhe: ['8h', '1 de 2 tarefas'] });
  if (b.tipo !== 'bloco') throw new Error();
  expect(b.dentro.map(x => x.title)).toEqual(['Tirar o lixo']);
  expect(b.feitas.map(x => x.user_id)).toEqual(['ma']);
  /* tudo feito: o bloco fica, com a mãe marcada, e não vira o "Agora" */
  const tudo = montarHoje(base({ tarefas: [mae, areia], conclusoes: [feita] }), EU, H, 540);
  expect(tudo.itens).toHaveLength(1);
  expect(tudo.itens[0]).toMatchObject({ tipo: 'bloco', detalhe: ['8h', '1 de 1 tarefa'] });
  expect(tudo.agora).toBeNull();
  /* a só sua de outra pessoa não entra */
  const sozinha = montarHoje(base({ tarefas: [mae, areia], conclusoes: [{ ...feita, private: true }] }), EU, H, 540);
  expect(sozinha.itens).toHaveLength(0);
});

test('concluir a última de dentro encerra a mãe (a que repete, não)', () => {
  const mae = t({ title: 'Mãe', opts: { b: true } });
  const a = t({ title: 'A', opts: { in: 'Mãe' } }), b2 = t({ title: 'B', opts: { in: 'Mãe' } });
  expect(maeQueFecha(a, [mae, a, b2])).toBeNull();
  expect(maeQueFecha(a, [mae, a, b2], ['B'])?.title).toBe('Mãe');
  expect(maeQueFecha(a, [mae, a, { ...b2, status: 'done' }])?.title).toBe('Mãe');
  expect(maeQueFecha(a, [mae, a, { ...b2, status: 'done', recurrence_days: 7 }])).toBeNull();
  expect(maeQueFecha(a, [{ ...mae, recurrence_days: 7 }, a])).toBeNull();
});

test('linha do mercado: o dia, quanto deve dar e quanto passa da verba; a ida que passou fica em vermelho', () => {
  const lista = [
    { id: '1', title: 'Leite', quantity: null, checked: false },
    { id: '2', title: 'Café', quantity: null, checked: false },
    { id: '3', title: 'Pão', quantity: null, checked: true },
  ] as Parameters<typeof linhaDoMercado>[1];
  const precos = new Map([['leite', { preco: 54.9 }], ['cafe', { preco: 21.5 }]]) as unknown as Parameters<typeof linhaDoMercado>[2];
  const m = { dia: '2026-10-22', hora: null, repete: null, val: null };
  expect(linhaDoMercado(m, lista, precos, null, H)).toEqual({ titulo: 'Mercado amanhã', detalhe: ['2 itens · uns R$ 76'], estado: 'normal' });
  expect(linhaDoMercado(m, lista, precos, 50, H)).toMatchObject({ detalhe: ['R$ 27 acima do limite', '2 itens'], estado: 'atrasado' });
  expect(linhaDoMercado({ ...m, dia: '2026-10-18' }, lista, precos, null, H)).toMatchObject({ titulo: 'Mercado', detalhe: ['era 18/10', '2 itens'] });
  expect(linhaDoMercado(m, lista.slice(2), precos, null, H)).toBeNull();
});

test('dia sem nada a fazer: leva a Tarefas quando há tarefa nos próximos dias; o dependente espera a casa; só compromisso, "Nenhuma tarefa hoje"', () => {
  const livre = resumoDoDia(montarHoje(base({}), EU, H, 540), 0, 540);
  expect(textoDoResumo(livre, { outrosDias: true, podeCriar: true })).toMatchObject({ titulo: 'Seu dia está livre', botao: 'tarefas' });
  expect(textoDoResumo(livre, { outrosDias: false, podeCriar: false })).toEqual({ titulo: 'Seu dia está livre', linha: 'Quando combinarem uma tarefa com você, ela aparece aqui.', botao: null });
  const comp = montarHoje(base({ compromissos: [{ id: 'e', title: 'Dentista', on_day: H, at_time: '15:30:00', end_day: null, private: false, created_by: EU, yearly: false }] }), EU, H, 540);
  expect(textoDoResumo(resumoDoDia(comp, 0, 540))).toEqual({ titulo: 'Nenhuma tarefa hoje', linha: 'depois: Dentista, 15h30', botao: 'anotar' });
});

test('o que está com você vem antes do que é de qualquer pessoa, no mesmo grupo', () => {
  const h = montarHoje(base({ tarefas: [t({ title: 'Da casa' }), t({ title: 'Minha', assigned_to: EU }), t({ title: 'Velha da casa', due_date: '2026-10-19' }), t({ title: 'Velha minha', due_date: '2026-10-20', assigned_to: EU })] }), EU, H, 540);
  expect(h.itens.map(i => i.titulo)).toEqual(['Velha minha', 'Velha da casa', 'Minha', 'Da casa']);
});

test('o resumo do dia não conta duas vezes o hábito marcado pela tarefa, nem a conta adiantada', () => {
  const H = '2026-10-25';
  const run = { id: 'r', kind: 'run', title: 'Corrida', created_by: 'eu', status: 'active', created_at: '2026-10-01', cfg: { wd: [0] } } as unknown as Habito;
  const lido = { id: 'l', kind: 'read', title: 'Ler', created_by: 'eu', status: 'active', created_at: '2026-10-02', cfg: {} } as unknown as Habito;
  const e = (goal_id: string) => ({ id: goal_id + '1', goal_id, user_id: 'eu', amount: 1, note: '', on_day: H, created_at: '' });
  const c = { eu: 'eu', hoje: H, habitos: [run, lido], entradas: [e('r'), e('l')], membros: [{ user_id: 'eu', role: 'adult' }], tarefas: [], conclusoes: [] } as unknown as HCtx;
  expect(habitosFeitosHoje(c, [])).toHaveLength(2);
  const correu = [{ id: 'c', task_id: 't', title: 'Correr', user_id: 'eu', completed_at: H + 'T07:00:00Z', points: 5 }] as unknown as Parameters<typeof habitosFeitosHoje>[2];
  expect(habitosFeitosHoje(c, [], correu)).toHaveLength(1);

  const luz = { id: 'b', due_day: 20 } as unknown as Parameters<typeof contasPagasHoje>[0][number];
  const pg = (month: string, paid_by = 'eu') => ({ id: month, bill_id: 'b', month, amount: 100, paid: true, paid_by, paid_on: H + 'T10:00:00Z' });
  expect(contasPagasHoje([luz], [pg('2026-10-01')], 'eu', H)).toBe(1);
  /* a de novembro paga adiantada e a que outra pessoa pagou não estavam no seu Para hoje */
  expect(contasPagasHoje([luz], [pg('2026-11-01'), pg('2026-10-01', 'ma')], 'eu', H)).toBe(0);
});

test('a etapa de projeto que vence hoje ou venceu entra em Para hoje, com o nome do projeto; a marcada hoje conta como feita', () => {
  const H = '2026-10-25';
  const p = { id: 'p', kind: 'steps', title: 'Reforma', created_by: 'eu', status: 'active', created_at: '2026-10-01', steps: [{ id: 'a', t: 'Piso', d: H }, { id: 'b', t: 'Pintar', d: '2026-10-20' }, { id: 'c', t: 'Box', d: '2026-10-28' }] } as unknown as Habito;
  const it = etapasNoHoje([p], 'eu', H, [], []);
  expect(it.map(i => [i.titulo, i.detalhe, i.estado])).toEqual([
    ['Pintar', ['atrasada desde 20/10', 'Reforma'], 'atrasado'],
    ['Piso', ['Reforma'], 'normal'],
  ]);
  const h = montarHoje(base({}), EU, H, 600, { etapas: it });
  expect(h.itens.map(i => i.titulo)).toEqual(['Pintar', 'Piso']);
  const feita = { id: 'e', goal_id: 'p', user_id: 'eu', amount: 1, note: 'a', on_day: H, created_at: H + 'T10:00:00Z' };
  expect(etapasNoHoje([p], 'eu', H, [feita], []).map(i => i.titulo)).toEqual(['Pintar']);
  expect(etapasFeitasHoje([p], 'eu', H, [feita], [])).toBe(1);
  expect(etapasFeitasHoje([p], 'eu', H, [{ ...feita, user_id: 'ma' }], [])).toBe(0);
  /* ligada a uma tarefa: a tarefa já representa a etapa, então não aparece duas vezes */
  const ligada = { ...p, steps: [{ id: 'a', t: 'Piso', d: H, link: { k: 'task', title: 'Piso', at: H } }] } as unknown as Habito;
  expect(etapasNoHoje([ligada], 'eu', H, [], [])).toEqual([]);
});

test('a mesma conta atrasada em dois meses vira uma linha, "2 meses atrasados"; a do objetivo aparece pelo nome, com "guardar"', () => {
  const pg = { id: 'p1', bill_id: 'x', month: '2026-09-01', amount: 1, paid: true, paid_by: EU, paid_on: '2026-09-01' };
  const h = montarHoje(base({ contas: [c({ title: 'Academia', amount: 119, due_day: 18 }), c({ title: 'Guardar: Viagem', amount: 300, due_day: 21, created_at: '2026-10-01T00:00:00Z' })], pagamentos: [pg] }), EU, H, 540);
  const ac = h.itens.find(i => i.titulo === 'Academia');
  expect(ac).toMatchObject({ tipo: 'conta', detalhe: ['2 meses atrasados'], valor: 238, simples: false });
  expect(h.itens.filter(i => i.titulo === 'Academia')).toHaveLength(1);
  expect(h.itens.find(i => i.titulo === 'Viagem')).toMatchObject({ guardar: true });
  expect(h.itens.find(i => i.titulo === 'Viagem')?.detalhe).toContain('guardar');
  expect(guardarDe('Guardar: Viagem')).toBe('Viagem');
  expect(guardarDe('Academia')).toBeNull();
});
