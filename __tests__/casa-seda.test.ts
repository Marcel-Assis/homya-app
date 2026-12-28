/* A Casa na Homya Seda (Gus, 04/12/2026, mockup v19): a semana de segunda a domingo, filtrada por morador, a linha de cada cômodo e
   as sugestões do campo da IA. */
import { INFO_VAZIA, type CtxCasa, type Feita, type TarefaCasa } from '../src/dados/regras/casa';
import { cartaoDaSemana, iniciais, linhaDoComodo, sugestoesDaCasa, tarefasDaSemana } from '../src/dados/regras/casaSeda';

// sexta, 4 de dezembro de 2026: a semana vai de seg 30/11 a dom 06/12
const HOJE = '2026-12-04';
const tarefa = (id: string, due: string, o: Partial<TarefaCasa> = {}): TarefaCasa => ({
  id,
  household_id: 'h',
  title: id,
  due_date: due,
  due_time: null,
  status: 'open',
  assigned_to: null,
  private: false,
  recurrence_days: 7,
  ...o,
});
const feita = (id: string, dia: string, u: string, o: Partial<Feita> = {}): Feita => ({ id, task_id: null, title: id, user_id: u, completed_at: `${dia}T15:00:00Z`, on_time: true, ...o });
const ctx = (tarefas: TarefaCasa[], conclusoes: Feita[] = []): CtxCasa => ({
  eu: 'eu',
  hoje: HOJE,
  agora: new Date(`${HOJE}T15:00:00Z`),
  info: INFO_VAZIA,
  membros: [
    { user_id: 'eu', display_name: 'Gus', avatar: null },
    { user_id: 'ana', display_name: 'Ana Paula', avatar: null },
  ],
  tarefas,
  conclusoes,
  metas: {},
  votos: [],
});

describe('a agenda da semana', () => {
  const c = ctx([
    tarefa('depois', '2026-12-07'),
    tarefa('sabado', '2026-12-05', { assigned_to: 'ana' }),
    tarefa('atrasada', '2026-12-02', { assigned_to: 'eu' }),
    tarefa('so-minha', '2026-12-04', { private: true }),
    tarefa('feita', '2026-12-04', { status: 'done' }),
    tarefa('hoje', '2026-12-04'),
  ]);
  test('só as abertas da casa até domingo, as atrasadas primeiro', () => {
    expect(tarefasDaSemana(c).map(t => t.id)).toEqual(['atrasada', 'hoje', 'sabado']);
  });
  test('na aba de um morador, só as dele', () => {
    expect(tarefasDaSemana(c, 'ana').map(t => t.id)).toEqual(['sabado']);
  });
  test('a de dentro de um bloco aberto some: o bloco aparece no lugar', () => {
    const b = ctx([tarefa('faxina', '2026-12-05', { opts: { b: true } }), tarefa('pia', '2026-12-05', { opts: { in: 'faxina' } })]);
    expect(tarefasDaSemana(b).map(t => t.id)).toEqual(['pia']);
  });
});

describe('o cartão "A casa na semana"', () => {
  const c = ctx(
    [tarefa('atrasada', '2026-12-02'), tarefa('hoje', '2026-12-04', { assigned_to: 'ana' }), tarefa('sabado', '2026-12-05')],
    [feita('a', '2026-11-30', 'ana'), feita('b', '2026-12-01', 'ana'), feita('c', '2026-12-04', 'eu'), feita('semana-passada', '2026-11-29', 'eu'), feita('so-eu', '2026-12-04', 'eu', { private: true })],
  );
  test('feitas da semana, o total, as atrasadas e a pílula', () => {
    const k = cartaoDaSemana(c);
    expect(k).toMatchObject({ feitas: 3, total: 6, atrasadas: 1, pilula: { tom: 'erro', texto: '1 atrasada' } });
    expect(k.feito).toBeCloseTo(3 / 6); // o que já foi feito, não o que não atrasou
  });
  test('hoje: as feitas de hoje e o que vence até hoje', () => {
    expect(cartaoDaSemana(c).hoje).toEqual({ feitas: 1, total: 3 });
  });
  test('quem mais fez só na casa toda', () => {
    expect(cartaoDaSemana(c).quemMais).toEqual({ u: 'ana', n: 2 });
    expect(cartaoDaSemana(c, 'ana').quemMais).toBeNull();
  });
  test('tudo feito ganha a pílula verde; semana vazia não mede nada', () => {
    expect(cartaoDaSemana(ctx([], [feita('a', '2026-12-01', 'eu')])).pilula).toEqual({ tom: 'ok', texto: 'tudo feito' });
    expect(cartaoDaSemana(ctx([])).feito).toBeNull();
  });
  test('a semana sem nada feito não aparece 100% (Marcel 07/12)', () => {
    const k = cartaoDaSemana(ctx([tarefa('hoje', '2026-12-04'), tarefa('sabado', '2026-12-05')]));
    expect(k).toMatchObject({ feitas: 0, total: 2, atrasadas: 0, feito: 0 });
  });
});

describe('a linha do cômodo', () => {
  test('a atrasada fica vermelha; o cômodo em dia, cinza', () => {
    const c = ctx([tarefa('pia', '2026-12-02', { opts: { c: 'cozinha' } }), tarefa('box', '2026-12-08', { opts: { c: 'banheiro' } })], [feita('x', '2026-12-01', 'eu', { task_id: 'box', title: 'box' })]);
    expect(linhaDoComodo(c, 'cozinha')).toMatchObject({ tom: 'erro', texto: expect.stringContaining('1 atrasada') });
    expect(linhaDoComodo(c, 'banheiro').tom).toBeNull();
    expect(linhaDoComodo(c, 'sala')).toEqual({ parte: null, texto: 'sem tarefas', tom: null });
  });
});

test('iniciais e sugestões', () => {
  expect(iniciais('Ana Paula Souza')).toBe('AP');
  expect(iniciais('  ')).toBe('?');
  expect(sugestoesDaCasa({ outro: 'Ana' })[0]).toBe('Reveza a louça da semana entre mim e Ana');
  expect(sugestoesDaCasa({}).length).toBeGreaterThanOrEqual(3);
});

test('as frases do campo seguem o que a casa já tem (Gus 10/12/2026)', () => {
  const L = sugestoesDaCasa({ outro: 'Ana', louca: true, lixoReveza: true });
  expect(L).not.toContain('Monta o rodízio do lixo entre todos');
  expect(L).toContain('O rodízio do lixo está justo?');
  expect(L[0]).toBe('Quem lavou mais a louça este mês?');
});
