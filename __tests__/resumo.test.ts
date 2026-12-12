/* O resumo da semana e do mês por regra fixa (P2 da avaliação crítica, 12/12/2026; desenho C-06): src/dados/regras/resumo.ts */
import {
  contasNoPeriodo, emDiaNoPeriodo, ideiaDoResumo, ligaNoResumo, mercadoNoPeriodo, montarResumo, periodoDoResumo, quemFezNoPeriodo,
  resumoDeHoje, rotuloDoPeriodo, textoParaCompartilhar, type DadosDoResumo,
} from '@/dados/regras/resumo';

const membro = (user_id: string, display_name: string) => ({ user_id, display_name, avatar: null });
const tarefa = (id: string, title: string, o: Record<string, unknown> = {}) =>
  ({ id, household_id: 'h', title, due_date: '2026-12-14', due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: 7, ...o }) as never;
const feita = (id: string, task_id: string | null, title: string, user_id: string, dia: string, on_time = true, priv = false) =>
  ({ id, task_id, title, user_id, completed_at: `${dia}T12:00:00`, on_time, private: priv }) as never;
const conta = (id: string, title: string, due_day: number, o: Record<string, unknown> = {}) =>
  ({ id, title, amount: 100, due_day, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: 'a', created_at: '2026-01-01', ...o }) as never;

const base = (): DadosDoResumo => ({
  tarefas: [tarefa('lixo', 'Lixo'), tarefa('louca', 'Lavar a louça', { recurrence_days: 1 })],
  conclusoes: [
    feita('1', 'lixo', 'Lixo', 'a', '2026-12-08'),
    feita('2', 'lixo', 'Lixo', 'b', '2026-12-11'),
    feita('3', 'louca', 'Lavar a louça', 'a', '2026-12-09'),
    feita('4', 'louca', 'Lavar a louça', 'b', '2026-12-10'),
    feita('5', 'louca', 'Lavar a louça', 'a', '2026-12-12', false),
    feita('6', null, 'Remédio', 'a', '2026-12-12', true, true), // só eu: fica fora
    feita('7', 'lixo', 'Lixo', 'a', '2026-12-01'), // fora da semana
  ],
  contas: [conta('luz', 'Luz', 10), conta('net', 'Internet', 13), conta('agua', 'Água', 20)],
  pagamentos: [
    { id: 'p1', bill_id: 'luz', month: '2026-12-01', amount: 100, paid: true, paid_by: 'a', paid_on: '2026-12-09' },
    { id: 'p2', bill_id: 'net', month: '2026-12-01', amount: 100, paid: true, paid_by: 'b', paid_on: '2026-12-14' },
  ],
  idas: [
    { id: 'i1', purchased_on: '2026-12-10', store: 'X', total: 200, item_count: 12, priced_count: 0, created_by: 'a' },
    { id: 'i2', purchased_on: '2026-12-02', store: 'X', total: 90, item_count: 5, priced_count: 0, created_by: 'a' },
  ],
  membros: [membro('a', 'Bia'), membro('b', 'Rafa')],
});

describe('resumo: quando e qual período', () => {
  it('a semana no domingo e na segunda; o mês do dia 1 ao 3', () => {
    expect(resumoDeHoje('2026-12-13')).toBe('semana'); // domingo
    expect(resumoDeHoje('2026-12-14')).toBe('semana'); // segunda
    expect(resumoDeHoje('2026-12-15')).toBeNull();
    expect(resumoDeHoje('2026-12-01')).toBe('mes');
    expect(resumoDeHoje('2026-12-04')).toBeNull(); // sexta
  });
  it('no domingo, a semana que termina hoje; na segunda, a que fechou ontem; o mês que passou', () => {
    expect(periodoDoResumo('2026-12-13', 'semana')).toEqual({ tipo: 'semana', de: '2026-12-07', ate: '2026-12-13' });
    expect(periodoDoResumo('2026-12-14', 'semana')).toEqual({ tipo: 'semana', de: '2026-12-07', ate: '2026-12-13' });
    expect(periodoDoResumo('2026-12-01', 'mes')).toEqual({ tipo: 'mes', de: '2026-11-01', ate: '2026-11-30' });
    expect(rotuloDoPeriodo({ tipo: 'semana', de: '2026-12-07', ate: '2026-12-13' })).toBe('7 a 13 de dez');
    expect(rotuloDoPeriodo({ tipo: 'semana', de: '2026-11-30', ate: '2026-12-06' })).toBe('30 de nov a 6 de dez');
    expect(rotuloDoPeriodo({ tipo: 'mes', de: '2026-11-01', ate: '2026-11-30' })).toBe('novembro');
  });
});

describe('resumo: as telas', () => {
  const p = periodoDoResumo('2026-12-13', 'semana');
  it('em dia: no prazo sobre feitas + atrasadas, sem o "só eu"; destaque na que se repete sempre no prazo', () => {
    const d = base();
    d.tarefas.push(tarefa('banho', 'Banheiro', { due_date: '2026-12-12', recurrence_days: 7 }));
    const r = emDiaNoPeriodo(d, p, '2026-12-13');
    expect(r.feitas).toBe(5);
    expect(r.noPrazo).toBe(4);
    expect(r.atrasadas).toBe(1);
    expect(r.pct).toBe(67);
    expect(r.destaque).toBe('Lixo nunca esquecido.');
    expect(r.antes).toBe(1); // a semana de antes teve 1
    expect(r.diaForte).toBeNull(); // nenhum dia com 2 ou mais
  });
  it('quem fez o quê: por pessoa, quase meio a meio, e a mais feita', () => {
    const r = quemFezNoPeriodo(base(), p);
    expect(r.total).toBe(5);
    expect(r.pessoas.map(x => [x.nome, x.n])).toEqual([['Bia', 3], ['Rafa', 2]]);
    expect(r.frase).toBe('5 tarefas, quase meio a meio.');
    expect(r.maisFeita).toEqual({ titulo: 'Lavar a louça', n: 3 });
    expect(r.pessoas[0]).toMatchObject({ nome: 'Bia', noPrazo: 2, top: 'Lavar a louça', pagou: 1 });
    expect(r.top3.map(x => x.titulo)).toEqual(['Lavar a louça', 'Lixo']);
    const d = base();
    d.conclusoes = d.conclusoes.map(c => ({ ...(c as object), user_id: 'a' }) as never);
    expect(quemFezNoPeriodo(d, p).frase).toBe('5 tarefas. Bia puxou a fila.');
  });
  it('contas: as que venceram na semana, pagas até o vencimento; a "só eu" fica fora', () => {
    const d = base();
    d.contas.push(conta('cartao', 'Cartão', 11, { private: true }));
    const r = contasNoPeriodo(d, p);
    expect(r.total).toBe(2); // Luz (10) e Internet (13); Água vence dia 20
    expect(r.pagas).toBe(2);
    expect(r.noPrazo).toBe(1); // a Internet foi paga dia 14
    expect(r.lista).toEqual([
      { titulo: 'Luz', dia: 10, paga: true, noPrazo: true, quem: 'Bia' },
      { titulo: 'Internet', dia: 13, paga: true, noPrazo: false, quem: 'Rafa' },
    ]);
  });
  it('mercado: idas e itens, sem reais', () => {
    const r = mercadoNoPeriodo(base(), p);
    expect(r).toMatchObject({ idas: 1, itens: 12, frase: '1 ida ao mercado, 12 itens.', lojas: ['X'] });
    const d = { ...base(), itensIdas: [{ purchase_id: 'i1', title: 'Leite' }, { purchase_id: 'i1', title: 'Leite' }, { purchase_id: 'i1', title: 'Pão' }, { purchase_id: 'i2', title: 'Café' }] };
    expect(mercadoNoPeriodo(d, p).maisComprados).toEqual(['Leite', 'Pão']);
  });
  it('liga: lugar e quanto falta para a casa de cima', () => {
    const rows = [{ pos: 1, pts: 90, me: false, name: 'A' }, { pos: 2, pts: 60, me: false, name: 'B' }, { pos: 3, pts: 42, me: true, name: 'Nós' }];
    const l = ligaNoResumo({ nome: 'Safira', rows, publica: true });
    expect(l).toMatchObject({ nome: 'Safira', pos: 3, faltam: 19, frase: 'Faltam 19 pts para o 2º.', pts: 42, casas: 3 });
    expect(l?.vizinhas.map(v => v.pos)).toEqual([2, 3]);
    expect(ligaNoResumo({ nome: 'Safira', rows, publica: false })?.pos).toBeNull();
    expect(ligaNoResumo(null)).toBeNull();
  });
  it('ideia: a tarefa semanal que atrasou 2 vezes passa para o dia seguinte', () => {
    const d = base();
    d.tarefas = [tarefa('banho', 'Banheiro', { due_date: '2026-12-19', recurrence_days: 7 })]; // sábado
    d.conclusoes = [feita('x', 'banho', 'Banheiro', 'a', '2026-12-07', false), feita('y', 'banho', 'Banheiro', 'a', '2026-12-13', false)];
    const i = ideiaDoResumo(d, { tipo: 'mes', de: '2026-12-01', ate: '2026-12-31' }, '2026-12-14');
    expect(i?.texto).toBe('Banheiro atrasou 2 vezes no mês, sempre no sábado. Que tal passar para o domingo?');
    expect(i?.acao).toEqual({ tipo: 'mudarDia', tarefa: 'banho', para: '2026-12-20' });
  });
  it('ideia: sem atraso, a conta sem dono; sem nada, nenhuma ideia', () => {
    const d = base();
    d.contas = [conta('gas', 'Gás', 25, { assigned_to: null })];
    expect(ideiaDoResumo(d, p, '2026-12-13')).toEqual({ texto: 'A conta Gás não tem dono. Que tal escolher quem paga?', acao: { tipo: 'conta', conta: 'gas' } });
    d.contas = [];
    expect(ideiaDoResumo(d, p, '2026-12-13')).toBeNull();
  });
  it('o resumo inteiro e o texto que sai do app (sem reais)', () => {
    const r = montarResumo(base(), p, '2026-12-13');
    expect(r.vazio).toBe(false);
    const t = textoParaCompartilhar(r, 'contas', null);
    expect(t).toBe('Semana de 7 a 13 de dez no Homya: 1 de 2 contas pagas no prazo. homya.app');
    expect(t).not.toMatch(/R\$/);
    const vazio = montarResumo({ ...base(), conclusoes: [], contas: [], idas: [] }, p, '2026-12-13');
    expect(vazio.vazio).toBe(true);
  });
});

describe('resumo: barras e reais', () => {
  it('as barras da semana têm 7 dias; as do mês, as semanas; os reais ficam só para a tela privada', () => {
    const p = periodoDoResumo('2026-12-13', 'semana');
    const r = montarResumo(base(), p, '2026-12-13');
    expect(r.emDia.barras).toHaveLength(7);
    expect(r.emDia.barras[0]).toEqual({ rotulo: 'seg', n: 0 });
    expect(r.emDia.barras[1]).toEqual({ rotulo: 'ter', n: 1 });
    const m = montarResumo(base(), periodoDoResumo('2026-12-01', 'mes'), '2026-12-01');
    expect(m.emDia.barras.map(b => b.rotulo)).toEqual(['S1', 'S2', 'S3', 'S4', 'S5']);
    expect(r.reais).toEqual({ contas: 100, mercado: 200, mercadoAntes: 90 }); // a Internet foi paga dia 14, fora da semana
  });
});
