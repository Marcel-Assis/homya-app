/* A Casa no app novo: o Dia da faxina (o horário de cada passo), a linha curta de cada cômodo e o "Na casa" */
import { horariosDaFaxina, naCasa, numerosDaCasa, pedidosDaCasa, podeProporTirar, resumoDoComodo, tarefasDoParado, tarefaDaFaxina, votoDaTarefa, INFO_VAZIA, type CtxCasa, type Voto } from '../src/dados/regras/casa';

const hoje = '2026-10-21';
const membros = [
  { user_id: 'eu', display_name: 'Gus', avatar: null, role: 'adult' },
  { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult' },
];
const t = (id: string, due_date: string, o = {}) => ({
  id,
  household_id: 'c',
  title: id,
  due_date,
  due_time: null,
  status: 'open',
  assigned_to: null,
  private: false,
  recurrence_days: 7,
  opts: { c: 'cozinha' },
  ...o,
});
const ctx = (o: Partial<CtxCasa> = {}): CtxCasa => ({
  eu: 'eu',
  hoje,
  agora: new Date(hoje + 'T12:00:00'),
  info: INFO_VAZIA,
  membros,
  tarefas: [],
  conclusoes: [],
  metas: {},
  votos: [],
  ...o,
});

test('cada um faz os seus passos em sequência, a partir da hora marcada', () => {
  const ps = horariosDaFaxina(
    [
      { id: 'a', t: 'Banheiro', done: false, m: 45, u: 'eu' },
      { id: 'b', t: 'Cozinha', done: false, m: 30, u: 'ma' },
      { id: 'c', t: 'Lixo', done: false, m: 10, u: 'eu' },
    ],
    '09:00',
  );
  expect(ps.map(x => [x.h, x.fim])).toEqual([
    ['09:00', '09:45'],
    ['09:00', '09:30'],
    ['09:45', '09:55'],
  ]);
  const row = tarefaDaFaxina({ dia: '2026-10-24', inicio: '09:00', semanal: true, passos: ps });
  expect(row.opts).toEqual({ w: [6], e: '09:55' });
  expect(row.recurrence_days).toBe(7);
});

test('a linha do cômodo: atrasadas antes, depois a sua vez hoje, depois quando é a próxima', () => {
  expect(resumoDoComodo(ctx({ tarefas: [t('a', '2026-10-19'), t('b', '2026-10-20'), t('c', hoje)] }), 'cozinha')).toEqual({ texto: '2 atrasadas', estado: 'atrasado' });
  expect(resumoDoComodo(ctx({ tarefas: [t('c', hoje, { assigned_to: 'eu' })] }), 'cozinha')).toEqual({ texto: 'Sua vez hoje', estado: 'hoje' });
  expect(resumoDoComodo(ctx({ tarefas: [t('d', '2026-10-22')] }), 'cozinha').texto).toBe('Limpar amanhã');
  expect(resumoDoComodo(ctx(), 'cozinha').texto).toBe('Sem tarefas');
});

test('Na casa: a votação em que é a sua vez vem primeiro; o que é só seu ou "só eu" não aparece', () => {
  const v = {
    id: 'v',
    kind: 'goal' as const,
    task_id: null,
    change: { week_goal: 300 },
    created_by: 'ma',
    yes_ids: ['ma'],
    no_ids: [],
    status: 'open',
    created_at: hoje + 'T08:00:00',
    ends_at: '2026-10-23T08:00:00',
  };
  const c = ctx({
    votos: [v],
    conclusoes: [
      { id: '1', task_id: null, title: 'Louça', user_id: 'ma', completed_at: hoje + 'T11:00:00', points: 10 },
      { id: '2', task_id: null, title: 'Minha', user_id: 'eu', completed_at: hoje + 'T11:00:00', points: 10 },
      { id: '3', task_id: null, title: 'Remédio', user_id: 'ma', completed_at: hoje + 'T11:00:00', points: 10, private: true },
    ],
  });
  const e = naCasa(c, { compras: [], pagamentos: [], contas: [], recados: [] });
  expect(e.map(x => x.texto)).toEqual(['Marcel propõe desafio de 300 pts', 'Marcel fez: Louça']);
  expect(e[0].tipo === 'voto' && e[0].minhaVez).toBe(true);
});

test('para você responder: só as votações em que é a sua vez, a que fecha hoje primeiro', () => {
  const voto = (id: string, o = {}) => ({
    id,
    kind: 'goal' as const,
    task_id: null,
    change: { week_goal: 300 },
    created_by: 'ma',
    yes_ids: ['ma'],
    no_ids: [],
    status: 'open',
    created_at: '2026-10-20T10:00:00Z',
    ends_at: '2026-10-23T10:00:00Z',
    ...o,
  });
  const c = ctx({
    tarefas: [t('Lixo', hoje)],
    votos: [
      voto('depois'),
      voto('hoje', { kind: 'task', task_id: 'Lixo', change: null, ends_at: hoje + 'T22:00:00' }),
      voto('meu', { created_by: 'eu', yes_ids: ['eu'] }),
      voto('votei', { yes_ids: ['ma', 'eu'] }),
      voto('sumiu', { kind: 'task', task_id: 'Apagada', change: null }),
      voto('fechada', { ends_at: '2026-10-20T10:00:00Z' }),
    ],
  });
  const p = pedidosDaCasa(c);
  expect(p.map(x => [x.id, x.texto, x.fecha, x.sim])).toEqual([
    ['hoje', 'Marcel pediu para tirar “Lixo”', 'Fecha hoje', 'Tirar'],
    ['depois', 'Marcel propõe desafio de 300 pts', 'Fecha em 2 dias', 'Concordo'],
  ]);
  expect(p[0].hoje).toBe(true);
  /* sem Pontos e ranking, a de meta não aparece; o dependente não vota */
  expect(pedidosDaCasa(c, false).map(x => x.id)).toEqual(['hoje']);
  expect(pedidosDaCasa({ ...c, membros: [{ ...membros[0], role: 'dependent' }, membros[1]] })).toEqual([]);
});

test('propor tirar a tarefa: só a de outra pessoa, da casa e aberta, por responsável, e uma votação por vez', () => {
  const dela = t('Lavar o carro', hoje, { created_by: 'ma' });
  expect(podeProporTirar(ctx(), dela)).toBe(true);
  expect(podeProporTirar(ctx(), { ...dela, created_by: 'eu' })).toBe(false);
  expect(podeProporTirar(ctx(), { ...dela, private: true })).toBe(false);
  expect(podeProporTirar(ctx(), { ...dela, status: 'done' })).toBe(false);
  expect(podeProporTirar(ctx({ membros: [{ ...membros[0], role: 'dependent' }, membros[1]] }), dela)).toBe(false);
  const v = { id: 'v', kind: 'task', task_id: dela.id, change: null, created_by: 'eu', yes_ids: ['eu'], no_ids: [], status: 'open', created_at: hoje + 'T10:00:00Z', ends_at: '2026-10-23T10:00:00Z' } as Voto;
  expect(votoDaTarefa(ctx({ votos: [v] }), dela)).toBe(v);
  expect(podeProporTirar(ctx({ votos: [v] }), dela)).toBe(false);
});

test('as tarefas de hoje com quem parou de abrir o app: abertas, da casa, até hoje, menos as que você deixou', () => {
  const a = t('a', hoje, { assigned_to: 'ma' }),
    b = t('b', '2026-10-19', { assigned_to: 'ma' }),
    amanha = t('c', '2026-10-22', { assigned_to: 'ma' }),
    so = t('d', hoje, { assigned_to: 'ma', private: true }),
    minha = t('e', hoje, { assigned_to: 'eu' });
  const c = ctx({ tarefas: [a, b, amanha, so, minha] });
  expect(tarefasDoParado(c, ['ma']).map(x => x.id)).toEqual(['a', 'b']);
  expect(tarefasDoParado(c, ['ma'], ['a']).map(x => x.id)).toEqual(['b']);
  expect(tarefasDoParado(c, [])).toEqual([]);
});

/* a capa da Casa (Gus 02/11): quanto a casa está em dia (a média dos cômodos que têm o que medir) e as tarefas da casa de hoje */
test('o resumo da Casa: em dia pela média dos cômodos, hoje sem o que é pessoal', () => {
  const C = ctx({
    tarefas: [t('Fogão', '2026-10-19'), t('Louça', hoje), t('Pia', '2026-10-25'), t('Minha', hoje, { private: true })] as CtxCasa['tarefas'],
    conclusoes: [
      { id: '1', task_id: null, title: 'Louça', user_id: 'ma', completed_at: hoje + 'T11:00:00', points: 10, on_time: true },
      { id: '2', task_id: null, title: 'Remédio', user_id: 'eu', completed_at: hoje + 'T09:00:00', points: 10, private: true },
    ] as CtxCasa['conclusoes'],
  });
  const N = numerosDaCasa(C);
  /* a cozinha: 1 feita no prazo e 1 atrasada; os outros cômodos não têm o que medir */
  expect(N.emDia).toBeCloseTo(0.5);
  expect(N).toMatchObject({ feitas: 1, total: 3, atrasadas: 1 });
  expect(numerosDaCasa(ctx()).emDia).toBeNull();
});
