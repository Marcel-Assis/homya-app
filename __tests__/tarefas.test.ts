/* Tarefas: a lista por dia, repetir (dias da semana, dia do mês, a cada N dias) e o formulário. Hoje é quarta, 21/10/2026. */
import type { Tarefa } from '../src/dados/regras/hoje';
import { IDEIAS, diaCurto, agendaDoDia, agrupar, comExtras, caiNoDia, colunasDe, comodoDaIdeia, compraDoPasso, detalheDaTarefa, fmtMin, frequenciaDaIdeia, proximoDaVez, tarefaDaIdeia, tarefasDaIdeia, temIdeia, tempoGasto, gradeDoMes, erroDaTarefa, formDe, passosDosComodos, historicoDaTarefa, sugestoesDeTarefa, lerTarefaEscrita, comEscrita, comEscolha, atrasadasDe, previsaoDoDia, porDia, proximaData, proximasVezes, quandoVolta, rotuloRepetir, acompanhamentoDeTarefas } from '../src/dados/regras/tarefas';

const H = '2026-10-21';
const t = (p: Partial<Tarefa>) => ({ id: p.title ?? 'x', title: 'x', due_date: H, due_time: null, recurrence_days: null, opts: null, status: 'open', ...p }) as Tarefa;

test('a lista por dia: atrasadas, hoje, amanhã, os próximos dias juntos e depois', () => {
  const gs = porDia([t({ title: 'b', due_date: '2026-10-30' }), t({ title: 'a', due_date: '2026-10-19' }), t({ title: 'c' }), t({ title: 'd', due_date: '2026-10-22' }), t({ title: 'e', due_date: '2026-10-24' })], H);
  expect(gs.map(g => g.rotulo)).toEqual(['Atrasadas', 'Hoje', 'Amanhã', 'Próximos dias', 'Depois']);
  expect(gs[0].atrasado).toBe(true);
});

test('venceu igual em todo lugar: "venceu ontem" ou a data; a limpeza por frequência fica em Hoje, pedindo atenção', () => {
  const [g] = porDia([t({ title: 'Varanda', due_date: '2026-10-20', recurrence_days: 2 })], H);
  expect(g.rotulo).toBe('Atrasadas');
  expect(detalheDaTarefa(g.tarefas[0], 'a', [], H)[0]).toBe('atrasada desde ontem');
  expect(detalheDaTarefa(t({ due_date: '2026-10-12' }), 'a', [], H)[0]).toBe('atrasada desde 12/10');
  const [f] = porDia([t({ title: 'Roupa de cama', due_date: '2026-10-20', recurrence_days: 15, opts: { f: true } })], H);
  expect(f.rotulo).toBe('Hoje');
  expect(detalheDaTarefa(f.tarefas[0], 'a', [], H)[0]).toBe('pede atenção');
});

test('a mãe com uma de dentro vencida vai para Atrasadas; sem nenhuma vencida, fica no dia dela', () => {
  const mae = t({ id: 'm', title: 'Rotina', due_date: '2026-10-21', opts: { b: true } });
  const k = t({ id: 'k', title: 'Regar', due_date: '2026-10-19', opts: { in: 'm' } });
  const J = agrupar([mae, k]);
  expect(porDia(J.soltas, H, J.dentro).map(g => g.rotulo)).toEqual(['Atrasadas']);
  const J2 = agrupar([mae, { ...k, due_date: H }]);
  expect(porDia(J2.soltas, H, J2.dentro).map(g => g.rotulo)).toEqual(['Hoje']);
});

test('a hora vem antes do que não tem hora, no mesmo dia', () => {
  const [g] = porDia([t({ title: 'sem hora' }), t({ title: 'às 8', due_time: '08:00' })], H);
  expect(g.tarefas.map(x => x.title)).toEqual(['às 8', 'sem hora']);
});

test('próxima data: dias da semana, a cada 2 semanas, dia do mês, último dia e a cada N dias', () => {
  expect(proximaData(H, H, 7, { w: [1, 5] })).toBe('2026-10-23'); // sexta
  expect(proximaData('2026-10-23', '2026-10-23', 7, { w: [1, 5] })).toBe('2026-10-26'); // segunda
  expect(proximaData('2026-10-19', '2026-10-19', 14, { w: [1], n: 2 })).toBe('2026-11-02');
  expect(proximaData(H, H, 30, { m: 10 })).toBe('2026-11-10');
  expect(proximaData('2026-01-31', '2026-01-31', 30, { m: 31 })).toBe('2026-02-28');
  expect(proximaData(H, H, 30, { m: -1 })).toBe('2026-10-31');
  expect(proximaData(H, H, 3)).toBe('2026-10-24');
  expect(proximaData('2026-10-10', H, 7, { fix: true })).toBe('2026-10-24'); // contando da data marcada
});

test('cai no dia: o Mês mostra as próximas vezes', () => {
  const s = { due_date: H, recurrence_days: 7, opts: { w: [3] } };
  expect(caiNoDia(s, '2026-10-28')).toBe(true);
  expect(caiNoDia(s, '2026-10-27')).toBe(false);
  expect(caiNoDia({ due_date: H, recurrence_days: null }, '2026-10-28')).toBe(false);
  expect(caiNoDia({ due_date: H, recurrence_days: 2 }, '2026-10-25')).toBe(true);
});

test('o rótulo do repetir, nas palavras da pessoa', () => {
  expect(rotuloRepetir(null)).toBe('Não repete');
  expect(rotuloRepetir(7, { w: [1, 2, 3, 4, 5] })).toBe('Dias úteis');
  expect(rotuloRepetir(7, { w: [6, 0] })).toBe('Fim de semana');
  expect(rotuloRepetir(7, { w: [5, 1, 3] })).toBe('Seg, qua e sex');
  expect(rotuloRepetir(7, { w: [2] })).toBe('Toda terça');
  expect(rotuloRepetir(7, { w: [0] })).toBe('Todo domingo');
  expect(rotuloRepetir(14, { w: [1], n: 2 })).toBe('A cada 2 semanas: segunda');
  expect(rotuloRepetir(30, { m: 5 })).toBe('Todo dia 5');
  expect(rotuloRepetir(30, { m: -1 })).toBe('Último dia do mês');
  expect(rotuloRepetir(1)).toBe('Todo dia');
  expect(rotuloRepetir(3, { ad: true })).toBe('3 dias depois de feita');
});

test('o formulário ida e volta guarda o resto da regra (rodízio, a cada 2 semanas, cômodos)', () => {
  const antes = t({ title: 'Lixo', due_date: '2026-10-19', recurrence_days: 14, opts: { w: [1], n: 2, r: ['a', 'b'], c: 'Cozinha', cs: ['Cozinha', 'Sala'] } });
  const c = colunasDe(formDe(antes, H), antes.opts as Record<string, unknown>);
  expect(c.recurrence_days).toBe(14);
  expect(c.opts).toEqual({ w: [1], n: 2, r: ['a', 'b'], c: 'Cozinha', cs: ['Cozinha', 'Sala'] });
  expect(c.due_date).toBe('2026-10-19');
});

test('repetir nos dias da semana: a primeira vez cai num dia da regra', () => {
  const f = { ...formDe(null, H), titulo: '  Academia  ', repete: 'w' as const, semana: [1, 5] };
  const c = colunasDe(f);
  expect(c.title).toBe('Academia');
  expect(c.due_date).toBe('2026-10-23');
  expect(proximasVezes(f)).toEqual(['2026-10-23', '2026-10-26', '2026-10-30']);
});

test('deixar de repetir tira o rodízio; só eu tira o "com quem"', () => {
  const antes = t({ recurrence_days: 7, opts: { w: [3], r: ['a', 'b'] }, assigned_to: 'a' });
  const c = colunasDe({ ...formDe(antes, H), repete: '', soEu: true }, antes.opts as Record<string, unknown>);
  expect(c.recurrence_days).toBeNull();
  expect(c.opts).toBeNull();
  expect(c.assigned_to).toBeNull();
  expect(c.private).toBe(true);
});

test('o erro fica embaixo do campo, dizendo o que fazer', () => {
  expect(erroDaTarefa({ ...formDe(null, H), titulo: ' ' }).titulo).toMatch(/nome da tarefa/);
  expect(erroDaTarefa({ ...formDe(null, H), titulo: 'a', hora: '25:00' }).hora).toMatch(/18:30/);
  expect(erroDaTarefa({ ...formDe(null, H), titulo: 'a' })).toEqual({});
});

test('o Dia: hoje mostra o que venceu primeiro; um dia que vem mostra as próximas vezes; o compromisso só seu é só de quem criou', () => {
  const ts = [t({ title: 'Lixo', due_date: H, recurrence_days: 7, opts: { w: [3] } }), t({ title: 'Conta', due_date: '2026-10-20' }), t({ title: 'Às 9', due_time: '09:00' })];
  const es = [
    { id: 'e1', title: 'Dentista', on_day: '2026-10-28', at_time: '14:00', end_day: null, private: false, created_by: 'b', yearly: false },
    { id: 'e2', title: 'Segredo', on_day: '2026-10-28', at_time: null, end_day: null, private: true, created_by: 'b', yearly: false },
  ];
  expect(agendaDoDia(ts, es, H, H, 'a').map(i => i.titulo)).toEqual(['Conta', 'Às 9', 'Lixo']);
  const dia28 = agendaDoDia(ts, es, '2026-10-28', H, 'a');
  expect(dia28.map(i => i.titulo)).toEqual(['Dentista', 'Lixo']);
  expect(dia28[1].tipo === 'tarefa' && dia28[1].previsto).toBe(true);
  expect(agendaDoDia(ts, es, '2026-10-28', H, 'b').map(i => i.titulo)).toEqual(['Dentista', 'Lixo', 'Segredo']);
});

test('a grade do mês começa na segunda', () => {
  const g = gradeDoMes('2026-10-01'); // 1/10/2026 é quinta
  expect(g.slice(0, 4)).toEqual([null, null, null, '2026-10-01']);
  expect(g.length % 7).toBe(0);
  expect(g.filter(Boolean)).toHaveLength(31);
});

describe('passo que vai para a lista de Compras', () => {
  test('"Comprar desinfetante" entra como "Desinfetante"; o resto fica como está', () => {
    expect(compraDoPasso({ t: 'Comprar desinfetante' })).toBe('Desinfetante');
    expect(compraDoPasso({ t: 'saco de lixo' })).toBe('Saco de lixo');
    expect(compraDoPasso({ t: 'Comprar' })).toBe('Comprar');
  });
  test('a ligação com Compras fica gravada no passo', () => {
    const f = formDe(t({ subtasks: [{ id: 'p1', t: 'Comprar desinfetante', done: false, shop: true }] }), H);
    expect((colunasDe(f).subtasks as { shop?: boolean }[])[0].shop).toBe(true);
  });
});

describe('rodízio', () => {
  const membros = [{ user_id: 'a', display_name: 'Gus' }, { user_id: 'b', display_name: 'Marcel' }, { user_id: 'c', display_name: 'Ana' }] as never[];
  test('a linha diz "sua vez" ou de quem é a vez; quem saiu da casa sai da ordem', () => {
    const r = t({ recurrence_days: 7, opts: { w: [3], r: ['a', 'b', 'x'] }, assigned_to: 'b' });
    expect(proximoDaVez(r, membros)).toBe('a');
    expect(detalheDaTarefa(r, 'b', membros, H)).toEqual(['sua vez']);
    expect(detalheDaTarefa(r, 'c', membros, H)).toEqual(['vez de Marcel']);
    expect(detalheDaTarefa(r, 'a', membros, H)).toEqual(['vez de Marcel']);
  });
  test('revezar grava a ordem e começa pela primeira; sem repetir ou só seu não há rodízio', () => {
    const f = { ...formDe(null, H), titulo: 'Lixo', repete: 'd' as const, cada: 2, revezar: ['b', 'a'] };
    expect(colunasDe(f).opts).toEqual({ r: ['b', 'a'] });
    expect(colunasDe(f).assigned_to).toBe('b');
    expect(colunasDe({ ...f, repete: '' }).opts).toBeNull();
    expect(colunasDe({ ...f, soEu: true }).opts).toBeNull();
    expect(erroDaTarefa({ ...f, revezar: ['a'] }).revezar).toMatch(/duas pessoas/);
  });
  test('a só sua leva "só eu", como no Hoje; os passos vêm antes', () => {
    expect(detalheDaTarefa(t({ private: true }), 'a', [], H)).toEqual(['só eu']);
    expect(detalheDaTarefa(t({ private: true, subtasks: [{ id: '1', t: 'a', done: false }] }), 'a', [], H)).toEqual(['0 de 1 passos']);
  });
  test('a linha conta os passos feitos', () => {
    expect(detalheDaTarefa(t({ subtasks: [{ id: '1', t: 'a', done: true }, { id: '2', t: 'b', done: false }] }), 'a', [], H)).toEqual(['1 de 2 passos']);
  });
});

test('tarefa com outras dentro: as de dentro saem da lista solta e a mãe cai no dia da primeira', () => {
  const mae = t({ title: 'Arrumar a casa', due_date: '2026-10-30', opts: { b: true } });
  const k1 = t({ title: 'Lixo', due_date: '2026-10-22', opts: { in: 'Arrumar a casa' } });
  const k2 = t({ title: 'Pó', due_date: '2026-10-24', opts: { in: 'Arrumar a casa' } });
  const solta = t({ title: 'Outra' });
  const { soltas, dentro } = agrupar([mae, k1, k2, solta]);
  expect(soltas.map(x => [x.title, x.due_date])).toEqual([['Arrumar a casa', '2026-10-22'], ['Outra', H]]);
  expect(dentro.get('Arrumar a casa')!.map(x => x.title)).toEqual(['Lixo', 'Pó']);
  expect(agrupar([mae]).soltas[0].due_date).toBe('2026-10-30'); // sem nenhuma dentro, é uma tarefa comum
});

test('a sessão de filme entra no Dia, com o fim pela duração', () => {
  const ini = new Date(2026, 9, 21, 21, 0).toISOString();
  const xs = agendaDoDia([], [], H, H, 'a', [{ id: 'f', title: 'Duna', session_at: ini, runtime: 166 }, { id: 'g', title: 'Sem sessão', session_at: null, runtime: 90 }]);
  expect(xs).toEqual([{ tipo: 'filme', id: 'f', titulo: 'Duna', hora: '21:00', fim: '23:46' }]);
});

test('ideias para a casa: frequência nas palavras da pessoa, a que já existe e a tarefa pronta', () => {
  expect(frequenciaDaIdeia(30)).toBe('todo mês');
  expect(frequenciaDaIdeia(90)).toBe('a cada 3 meses');
  const comodos = [{ id: 'c1', n: 'Cozinha' }, { id: 'quartos', n: 'Quartos' }];
  expect(comodoDaIdeia('cozinha', comodos)?.id).toBe('c1');
  const fogao = IDEIAS.find(x => x.id === 'fogao')!;
  expect(temIdeia(fogao, [t({ title: 'limpar o fogão' })], 'c1')).toBe(true);
  expect(tarefaDaIdeia(fogao, 'c1', H)).toMatchObject({ title: 'Limpar o fogão', recurrence_days: 7, opts: { w: [3], c: 'c1' } });
  expect(tarefaDaIdeia(IDEIAS.find(x => x.id === 'forno')!, null, H).opts).toEqual({ f: true });
});

test('tempo gasto: semana a partir da segunda, comparação e por tarefa', () => {
  const c = (title: string, d: string, minutes: number | null, user_id = 'a') => ({ title, user_id, completed_at: new Date(`${d}T12:00:00`).toISOString(), minutes });
  const cs = [c('Louça', '2026-10-19', 20), c('Louça', '2026-10-21', 10, 'b'), c('Pó', '2026-10-20', 30), c('Lixo', '2026-10-21', null), c('Louça', '2026-10-13', 40)];
  const T = tempoGasto(cs, [{ user_id: 'a' }, { user_id: 'b' }] as never[], 'semana', H, 'a');
  expect(T.ini).toBe('2026-10-19');
  expect(T.total).toBe(60);
  expect(T.meu).toBe(50);
  expect(T.comparado).toBe('+50% que o mesmo trecho da semana passada');
  expect(T.porTarefa.map(x => [x.titulo, x.min, x.n])).toEqual([['Louça', 30, 2], ['Pó', 30, 1]]);
  expect(T.porDia).toHaveLength(7);
  expect([T.comTempo, T.feitas]).toEqual([3, 4]);
  expect(fmtMin(95)).toBe('1 h 35 min');
});

test('a lista mostra os compromissos e o mercado no dia deles, e um dia só com compromisso aparece', () => {
  const es = [
    { id: 'e1', title: 'Dentista', on_day: '2026-10-23', at_time: '14:00', end_day: null, private: false, created_by: 'b', yearly: false },
    { id: 'e2', title: 'Segredo', on_day: H, at_time: null, end_day: null, private: true, created_by: 'b', yearly: false },
  ];
  const gs = comExtras(porDia([t({ title: 'a' }), t({ title: 'z', due_date: '2026-10-30' })], H), es, { dia: '2026-10-24', hora: null, n: 4 }, H, 'a');
  expect(gs.map(g => g.rotulo)).toEqual(['Hoje', 'Próximos dias', 'Depois']);
  expect(gs[0].extras).toEqual([]);
  expect(gs[1].extras.map(x => [x.tipo, x.dia])).toEqual([['compromisso', '2026-10-23'], ['mercado', '2026-10-24']]);
  expect(diaCurto('2026-10-24')).toBe('sáb');
});

/* a janela da tarefa com o que o protótipo tem: termina, avisos, até quando, depois de feita, 2 semanas, atenção aos poucos, cômodos */
test('o formulário grava e lê o fim, os avisos, a regra e os cômodos (em opts, como o PWA)', () => {
  const f = { ...formDe(null, H), titulo: 'Remédio', hora: '08:00', fim: '08:30', aviso: 10, aviso2: 0, repete: 'd' as const, cada: 3, depoisDeFeita: true, freq: true, ate: '2026-11-05', comodos: ['cozinha', 'sala'] };
  const c = colunasDe(f);
  expect(c.opts).toMatchObject({ e: '08:30', a: 10, a2: 0, ad: true, f: true, c: 'cozinha', cs: ['cozinha', 'sala'] });
  expect(c.repeat_until).toBe('2026-11-05');
  const volta = formDe(t({ ...c, title: 'Remédio' }), H);
  expect(volta).toMatchObject({ fim: '08:30', aviso: 10, aviso2: 0, depoisDeFeita: true, freq: true, ate: '2026-11-05', comodos: ['cozinha', 'sala'] });
  /* sem hora, o fim e os avisos saem; sem repetir, o até quando sai */
  expect(colunasDe({ ...f, hora: '', repete: '' }).opts).toEqual({ c: 'cozinha', cs: ['cozinha', 'sala'] });
  expect(colunasDe({ ...f, repete: '' }).repeat_until).toBeNull();
  /* a cada 2 semanas */
  const w = colunasDe({ ...formDe(null, H), titulo: 'Feira', repete: 'w', semana: [6], semanas: 2 });
  expect(w).toMatchObject({ recurrence_days: 14, opts: { w: [6], n: 2 } });
  expect(formDe(t({ ...w }), H).semanas).toBe(2);
});

test('erros: termina antes de começar e o até quando antes do dia', () => {
  const f = { ...formDe(null, H), titulo: 'x', hora: '10:00', fim: '09:00' };
  expect(erroDaTarefa(f).fim).toMatch(/Termina depois/);
  expect(erroDaTarefa({ ...f, fim: '', repete: 'd', ate: '2026-10-01' }).ate).toMatch(/data final/);
  expect(proximasVezes({ ...formDe(null, H), titulo: 'x', repete: 'd', cada: 1, ate: '2026-10-22' })).toEqual(['2026-10-21', '2026-10-22']);
});

test('vários cômodos viram passos; tirar o cômodo tira o passo', () => {
  let n = 0;
  const id = () => `id${++n}aaaaaa`;
  const meu = { id: 'p', t: 'Comprar sabão', done: false };
  const ps = passosDosComodos([meu], [{ id: 'cozinha', n: 'Cozinha' }, { id: 'sala', n: 'Sala' }], id);
  expect(ps.map(p => [p.t, !!p.r])).toEqual([['Cozinha', true], ['Sala', true], ['Comprar sabão', false]]);
  expect(passosDosComodos(ps, [{ id: 'cozinha', n: 'Cozinha' }], id)).toEqual([meu]);
});

test('histórico e sugestões do banco de tarefas', () => {
  const cs = [
    { task_id: 'a', title: 'Lavar a louça', user_id: 'eu', completed_at: '2026-10-19T10:00:00' },
    { task_id: 'b', title: 'lavar a louca', user_id: 'ma', completed_at: '2026-10-20T10:00:00' },
    { task_id: 'c', title: 'Outra', user_id: 'ma', completed_at: '2026-10-21T10:00:00' },
  ];
  expect(historicoDaTarefa({ id: 'a', title: 'Lavar a louça' }, cs)).toMatchObject({ n: 2, ultima: { user_id: 'ma' } });
  expect(historicoDaTarefa({ id: 'z', title: 'Nova' }, cs)).toBeNull();
  const ms = [{ id: '1', title: 'Lavar a louça', uses: 9, recurrence_days: 1 }, { id: '2', title: 'Lavar o carro', uses: 3, recurrence_days: null }, { id: '3', title: 'Varrer', uses: 2, recurrence_days: 7 }];
  expect(sugestoesDeTarefa(ms, 'lav').map(m => m.title)).toEqual(['Lavar a louça', 'Lavar o carro']);
  expect(sugestoesDeTarefa(ms, 'l')).toEqual([]);
  expect(sugestoesDeTarefa(ms, 'varrer')).toEqual([]);
});

test('data e pessoa escritas no nome', () => {
  const ms = [{ user_id: 'eu', display_name: 'Gus', avatar: null }, { user_id: 'ma', display_name: 'Marcel Assis', avatar: null }];
  const r = lerTarefaEscrita('lavar o carro sexta 18h com Marcel', ms, 'eu', H);
  expect(r).toMatchObject({ titulo: 'Lavar o carro', dia: '2026-10-23', hora: '18:00', quem: 'ma' });
  expect(lerTarefaEscrita('tirar o lixo toda terça', ms, 'eu', H)).toMatchObject({ titulo: 'Tirar o lixo', repete: 7, dia: '2026-10-27' });
  expect(lerTarefaEscrita('Lavar a louça', ms, 'eu', H)).toBeNull();
});

test('a escolha da pessoa vale por cima do que foi escrito no nome (Gus, 12/12/2026)', () => {
  const ms = [{ user_id: 'eu', display_name: 'Gus', avatar: null }, { user_id: 'ma', display_name: 'Marcel Assis', avatar: null }];
  const f = { ...formDe(null, H), titulo: 'lavar o carro sexta 18h com Marcel' };
  const w = lerTarefaEscrita(f.titulo, ms, 'eu', H)!;
  /* sem escolher nada: vale o que foi escrito, com o nome limpo */
  expect(comEscrita(f, w)).toMatchObject({ titulo: 'Lavar o carro', dia: '2026-10-23', hora: '18:00', quem: 'ma', soEu: false });
  /* escolheu Hoje: o nome fica limpo, então ao salvar não há mais "sexta" para voltar por cima */
  const hoje = comEscolha(f, w, { dia: H });
  expect(hoje).toMatchObject({ titulo: 'Lavar o carro', dia: H, hora: '18:00', quem: 'ma' });
  expect(lerTarefaEscrita(hoje.titulo, ms, 'eu', H)).toBeNull();
  /* quem faz, hora e Só eu escolhidos também vencem */
  expect(comEscolha(f, w, { quem: 'eu', hora: '09:00' })).toMatchObject({ dia: '2026-10-23', hora: '09:00', quem: 'eu' });
  expect(comEscolha(f, w, { soEu: true })).toMatchObject({ soEu: true, quem: 'ma' });
  /* sem nada escrito, a escolha entra como está */
  const g = { ...formDe(null, H), titulo: 'Varrer' };
  expect(comEscolha(g, null, { dia: H })).toEqual({ ...g, dia: H });
  /* repetir escrito: o Grátis cheio não repete, e a escolha da pessoa vence */
  const r = lerTarefaEscrita('tirar o lixo toda terça', ms, 'eu', H)!;
  const l = { ...formDe(null, H), titulo: 'tirar o lixo toda terça' };
  expect(comEscrita(l, r, true).repete).toBe('');
  expect(comEscolha(l, r, { repete: '' }).repete).toBe('');
  expect(comEscrita(l, r).repete).toBe('w');
});

test('as atrasadas de uma vez: só as que você pode mudar, sem a mãe das de dentro', () => {
  const membros = [{ user_id: 'a', display_name: 'Gus', role: 'admin' }, { user_id: 'b', display_name: 'Marcel', role: 'admin' }] as never[];
  const ts = [t({ title: 'minha', due_date: '2026-10-19', created_by: 'a' }), t({ title: 'do Marcel', due_date: '2026-10-19', created_by: 'b' }), t({ title: 'mãe', due_date: '2026-10-19', created_by: 'a', opts: { b: true } }), t({ title: 'hoje', created_by: 'a' })];
  expect(atrasadasDe(ts, H, 'a', membros).map(x => x.title)).toEqual(['minha']);
});

test('a previsão do dia: a média das últimas vezes, menos o cronômetro; sem média não conta', () => {
  const cs = [{ title: 'Louça', minutes: 10 }, { title: 'louça ', minutes: 20 }, { title: 'Lixo', minutes: null }];
  expect(previsaoDoDia([{ id: '1', title: 'Louça' }, { id: '2', title: 'Lixo' }], cs)).toEqual({ min: 15, known: 1, n: 2 });
  expect(previsaoDoDia([{ id: '1', title: 'Louça' }], cs, () => 300)).toEqual({ min: 10, known: 1, n: 1 });
  expect(previsaoDoDia([{ id: '2', title: 'Lixo' }], cs)).toBeNull();
});

test('a página da ideia: um cômodo por tarefa, no dia escolhido, com o rodízio começando em pessoas diferentes', () => {
  const fogao = IDEIAS.find(x => x.dias === 7)!;
  const ts = tarefasDaIdeia(fogao, { c1: 5, c2: 1 }, H, 'r', ['a', 'b'], 'a');
  expect(ts.map(x => [x.due_date, x.opts, x.assigned_to])).toEqual([
    ['2026-10-23', { w: [5], c: 'c1', r: ['a', 'b'] }, 'a'],
    ['2026-10-26', { w: [1], c: 'c2', r: ['b', 'a'] }, 'b'],
  ]);
  const forno = IDEIAS.find(x => x.dias >= 15)!;
  expect(tarefasDaIdeia(forno, { c1: 0 }, H, 'v', ['a', 'b'], 'a')[0]).toMatchObject({ due_date: H, assigned_to: 'a', opts: { f: true, c: 'c1' } });
  expect(tarefasDaIdeia(forno, { c1: 0 }, H, 'q', ['a', 'b'], 'a')[0].assigned_to).toBeNull();
});

test('o acompanhamento: as suas da semana, a sua parte na casa (sem o pessoal) e as semanas do gráfico', () => {
  const c = (u: string, d: string, priv = false) => ({ user_id: u, completed_at: `${d}T15:00:00Z`, private: priv });
  const cs = [c('eu', '2026-10-20'), c('eu', '2026-10-25', true), c('ma', '2026-10-21'), c('ma', '2026-10-22'), c('eu', '2026-10-14'), c('eu', '2026-10-13'), c('eu', '2026-10-18')];
  const A = acompanhamentoDeTarefas(cs, 'eu', '2026-10-25', 3);
  expect([A.minhas, A.parte]).toEqual([2, 1 / 3]);
  expect(A.barras.map(b => [b.rotulo, b.v])).toEqual([['05/10', 0], ['12/10', 3], ['19/10', 2]]);
  expect(A.media).toBe(1.5);
});

/* o aviso de feita em Tarefas diz quando a que se repete volta (Gus 02/11), como complete_task */
describe('quandoVolta', () => {
  const r = (o: Partial<Tarefa>) => ({ due_date: H, recurrence_days: 1, opts: null, repeat_until: null, ...o });
  it('todo dia, feita hoje: amanhã', () => expect(quandoVolta(r({}), H)).toBe('2026-10-22'));
  it('não se repete: nada', () => expect(quandoVolta(r({ recurrence_days: null }), H)).toBeNull());
  it('atrasada que também cai hoje volta hoje (v173)', () => expect(quandoVolta(r({ due_date: '2026-10-19' }), H)).toBe(H));
  it('toda semana, só às quartas: a próxima quarta', () => expect(quandoVolta(r({ recurrence_days: 7, opts: { w: [3] } }), H)).toBe('2026-10-28'));
  it('passou do repetir até: nada', () => expect(quandoVolta(r({ repeat_until: H }), H)).toBeNull());
});
