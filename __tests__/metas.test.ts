/* Metas: o % de cada parte (dinheiro, projeto, hábito, marco) e da meta, como cada medida conta, o ritmo contra o ideal, os
   modelos sugeridos pelo que a pessoa já usa e o que se cria para cada parte nova. */
import {
  conferirMeta,
  destinoDa,
  lerParte,
  MODELOS,
  prazoDe,
  progressoDaMeta,
  quandoDaMeta,
  ritmoDaMeta,
  sugeridos,
  type Fontes,
  type Parte,
} from '../src/dados/regras/metas';
import { ehHabito, vaiEmHabitos, type Entrada, type Habito } from '../src/dados/regras/habitos/base';
import type { Objetivo } from '../src/dados/regras/guardar';

const hab = (o: Partial<Habito>) =>
  ({
    id: 'h',
    kind: 'run',
    title: 'Correr',
    status: 'active',
    private: true,
    created_by: 'eu',
    created_at: '2026-09-01T10:00:00Z',
    target: null,
    start_value: null,
    unit: 'km',
    cfg: null,
    ...o,
  }) as Habito;
const meta = (partes: Parte[], o: Partial<Habito> = {}) => hab({ id: 'm', kind: 'meta', title: 'Morar fora', due: '2027-09-01', cfg: { partes }, ...o });
const ent = (goal_id: string, on_day: string, amount: number): Entrada => ({
  id: goal_id + on_day + amount,
  goal_id,
  user_id: 'eu',
  amount,
  note: null,
  on_day,
  created_at: on_day + 'T10:00:00Z',
});
const obj = (o: Partial<Objetivo> = {}): Objetivo =>
  ({
    id: 'o',
    title: 'Juntar',
    emoji: null,
    kind: 'save',
    target: 1000,
    due: null,
    private: true,
    contrib: 'me',
    contributors: [],
    bill_id: null,
    status: 'active',
    created_by: 'eu',
    created_at: '2026-09-01',
    ...o,
  }) as Objetivo;
const fontes = (o: Partial<Fontes> = {}): Fontes => ({
  habitos: [],
  entradas: [],
  conclusoes: [],
  tarefas: [],
  objetivos: [],
  lancamentos: [],
  pagamentos: [],
  contas: [],
  ...o,
});

test('a meta é a média das partes; o foco é a parte mais atrasada', () => {
  const f = fontes({
    objetivos: [obj()],
    lancamentos: [{ id: 'l', goal_id: 'o', user_id: 'eu', amount: 500, note: null, on_day: '2026-09-10', created_at: '2026-09-10' }],
  });
  const m = meta([
    { k: 'objetivo', id: 'o' },
    { k: 'marco', id: 'x', t: 'Passaporte', feito: null },
  ]);
  const P = progressoDaMeta(m, f, '2026-10-30');
  expect(P.pct).toBeCloseTo(0.25);
  expect(P.foco?.titulo).toBe('Passaporte');
});

test('a parte que sumiu (o objetivo excluído) sai da conta sem quebrar', () => {
  expect(progressoDaMeta(meta([{ k: 'objetivo', id: 'nao' }]), fontes(), '2026-10-30')).toMatchObject({ pct: 0, partes: [] });
});

test('hábito: soma, dias feitos, média, melhor marca e só o que veio depois da meta', () => {
  const h = hab({});
  const es = [ent('h', '2026-08-30', 50), ent('h', '2026-09-02', 5), ent('h', '2026-09-03', 10), ent('h', '2026-09-03', 3)];
  const f = fontes({ habitos: [h], entradas: es });
  const m = meta([]);
  const ler = (p: Partial<Parte>) => lerParte(m, { k: 'habito', id: 'h', alvo: 100, ...p } as Parte, f, '2026-10-30')!;
  expect(ler({}).texto).toBe('18 de 100 km');
  expect(ler({ como: 'frequencia', alvo: 4, un: undefined }).texto).toBe('2 de 4 dias');
  expect(ler({ como: 'media', alvo: 10 }).pct).toBe(0.6);
  expect(ler({ como: 'recorde', alvo: 20 }).pct).toBe(0.5);
});

test('do início ao alvo (o peso): para baixo também conta', () => {
  const h = hab({ kind: 'number', unit: 'kg', start_value: 90, target: 80 });
  const f = fontes({ habitos: [h], entradas: [ent('h', '2026-09-10', 88), ent('h', '2026-10-10', 85)] });
  const x = lerParte(meta([]), { k: 'habito', id: 'h' }, f, '2026-10-30')!;
  expect(x.pct).toBe(0.5);
});

test('o estudo guarda minutos e a meta fala em horas', () => {
  const h = hab({ kind: 'study', unit: null });
  const f = fontes({ habitos: [h], entradas: [ent('h', '2026-09-10', 90), ent('h', '2026-09-11', 30)] });
  expect(lerParte(meta([]), { k: 'habito', id: 'h', alvo: 10 }, f, '2026-10-30')!.texto).toBe('2 de 10 h');
});

test('parar de…: os dias desde a última recaída', () => {
  const h = hab({ kind: 'quit', cfg: { since: '2026-09-01' } as never });
  const f = fontes({ habitos: [h], entradas: [ent('h', '2026-10-20', 1)] });
  expect(lerParte(meta([]), { k: 'habito', id: 'h', alvo: 20 }, f, '2026-10-30')!.texto).toBe('10 de 20 dias');
});

test('o ritmo: parada há 14 dias perde ritmo; a comparação com o ideal anda com a data', () => {
  const h = hab({});
  const m = meta([{ k: 'habito', id: 'h', alvo: 100 }], { created_at: '2026-09-01T10:00:00Z', due: '2026-12-31' });
  const R = ritmoDaMeta(m, fontes({ habitos: [h], entradas: [ent('h', '2026-09-05', 60)] }), '2026-10-30');
  expect(R.partes[0].estado).toBe('perdendo ritmo');
  expect(R.ideal).toBeGreaterThan(0.4);
  expect(R.pontos.length).toBeGreaterThan(2);
});

test('sugeridos: o modelo que liga o que a pessoa já usa vem primeiro', () => {
  const s = sugeridos(['study', 'save']);
  expect(s[0].ligadas).toBeGreaterThan(0);
  expect(sugeridos([]).map(x => x.id)).toEqual(['reserva', 'peso', 'idioma']);
  expect(new Set(MODELOS.map(m => m.id)).size).toBe(MODELOS.length);
});

test('a data falada e o prazo escolhido', () => {
  expect(quandoDaMeta('2027-12-10', '2026-10-30')).toEqual({ ate: 'até dez/2027', falta: 'faltam 14 meses' });
  expect(quandoDaMeta(null, '2026-10-30')).toBeNull();
  expect(prazoDe('12', '2026-10-30')).toBe('2027-10-30');
  expect(prazoDe('3', '2026-11-30')).toBe('2027-02-28');
  expect(prazoDe('0', '2026-10-30')).toBeNull();
});

test('o que se cria para cada parte nova e o que se confere antes', () => {
  expect(destinoDa('save')).toEqual({ k: 'objetivo', kind: 'save' });
  expect(destinoDa('niveis')).toEqual({ k: 'projeto', kind: 'steps' });
  expect(destinoDa('contador')).toEqual({ k: 'habito', kind: 'count' });
  expect(destinoDa('diet')).toEqual({ k: 'habito', kind: 'habit' });
  expect(destinoDa('marco')).toEqual({ k: 'marco' });
  const p = { t: 'Juntar', liga: 'save', como: 'soma', alvo: null, un: '', usa: null };
  expect(conferirMeta(' ', [p])?.campo).toBe('titulo');
  expect(conferirMeta('Viagem', [])?.campo).toBe('partes');
  expect(conferirMeta('Viagem', [p])?.frase).toMatch(/Diga quanto/);
  expect(conferirMeta('Viagem', [{ ...p, alvo: 5000 }])).toBeNull();
  expect(conferirMeta('Viagem', [{ ...p, usa: { k: 'objetivo', id: 'o' } }])).toBeNull();
});

/* a meta sumia logo depois de criada (Gus, 30/10): a releitura do banco tirava o kind 'meta' de dados.habitos */
test('a meta continua depois de reler o banco', () => {
  const lidos = ['meta', 'steps', 'habit', 'number', 'save', 'debt'].map(kind => ({ kind }));
  expect(lidos.filter(vaiEmHabitos).map(g => g.kind)).toEqual(['meta', 'steps', 'habit', 'number']);
  expect(ehHabito({ kind: 'meta' })).toBe(false); // e não aparece como hábito no Eu
});
