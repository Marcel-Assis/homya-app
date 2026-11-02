/* Metas: o % de cada parte (dinheiro, projeto, hábito, marco) e da meta, como cada medida conta, o ritmo contra o ideal, os
   modelos sugeridos pelo que a pessoa já usa e o que se cria para cada parte nova. */
import {
  conferirMeta,
  destinoDa,
  estadoDaMeta,
  passoDaParte,
  trilhaDaMeta,
  PASSOS_DO_MODELO,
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
  expect(destinoDa('diet')).toEqual({ k: 'habito', kind: 'diet' });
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
  expect(ehHabito({ kind: 'meta' })).toBe(false); // e não aparece como hábito em Pessoal
});

/* ---------- curadoria 31/10: cada parte com a medida do assunto ---------- */
import { conferirMeta as conferir, lerDataFinal, DIVIDE, medidasDe, MEDIDAS } from '../src/dados/regras/metas';

test('nenhum modelo pede alvo e unidade soltos: toda parte tem uma medida do tipo dela', () => {
  for (const m of MODELOS)
    for (const p of m.partes) {
      const ms = medidasDe(p.liga);
      expect(MEDIDAS[p.liga]).toBeDefined();
      expect(ms.some(x => x.como === p.como)).toBe(true);
    }
});

test('o bolso do Parar de…: os dias sem vezes o que gastava, com o alvo do fim dos dias sem', () => {
  const g = hab({ id: 'q', kind: 'quit', title: 'Parar de fumar', target: 30, unit: null, cfg: { since: '2026-10-01', cost: 12 } as never });
  const f = fontes({ habitos: [g] });
  const m = meta([{ k: 'habito', id: 'q', t: 'Dias sem', como: 'sequencia' }, { k: 'habito', id: 'q', t: 'O que sobrou no bolso', como: 'bolso' }], {
    created_at: '2026-10-01T10:00:00Z',
  });
  const [dias, bolso] = progressoDaMeta(m, f, '2026-10-11').partes;
  expect(dias.texto).toBe('10 de 30 dias');
  expect(bolso.texto).toBe('R$ 120 de R$ 360');
  expect(Math.round(bolso.pct * 100)).toBe(33);
});

test('livros terminados e dias no alvo da água', () => {
  const l = hab({ id: 'l', kind: 'read', title: 'Leitura', cfg: { books: [{ id: 'a', t: 'A', done: '2026-09-20' }, { id: 'b', t: 'B', done: '2026-08-01' }] } as never });
  const w = hab({ id: 'w', kind: 'water', title: 'Água', target: 2000 });
  const f = fontes({ habitos: [l, w], entradas: [ent('w', '2026-09-02', 2100), ent('w', '2026-09-03', 1500)] });
  const m = meta([
    { k: 'habito', id: 'l', como: 'livros', alvo: 12 },
    { k: 'habito', id: 'w', como: 'noalvo', alvo: 10 },
  ]);
  const [livros, agua] = progressoDaMeta(m, f, '2026-09-30').partes;
  expect(livros.texto).toBe('1 de 12 livros');
  expect(agua.texto).toBe('1 de 10 dias');
});

test('conferir: o que falta diz onde tocar (o valor, o quanto gastava, o alvo do contador)', () => {
  const base = { alvo: null, un: '', usa: null };
  expect(conferir('X', [{ ...base, t: 'Dias sem', liga: 'quit', como: 'sequencia' }, { ...base, t: 'Bolso', liga: 'quit', como: 'bolso', junto: true }])?.frase).toMatch(
    /gastava por dia: toque em “Dias sem”/,
  );
  expect(
    conferir('X', [
      { ...base, t: 'Dias sem', liga: 'quit', como: 'sequencia', rascunho: { habito: { kind: 'quit', title: 'Parar', priv: true, why: '', qcost: '12' } } },
      { ...base, t: 'Bolso', liga: 'quit', como: 'bolso', junto: true },
    ]),
  ).toBeNull();
  expect(conferir('X', [{ ...base, t: 'Currículos', liga: 'contador', como: 'soma' }])?.frase).toMatch(/aonde quer chegar/);
  expect(conferir('X', [{ ...base, t: 'Maior distância', liga: 'run', como: 'recorde' }])?.frase).toMatch(/21 km/);
  expect(conferir('X', [{ ...base, t: 'Reserva', liga: 'save', como: 'soma', rascunho: { objetivo: { titulo: 'Reserva', tipo: 'save', alvo: 9000, prazo: null, soEu: true, criarConta: false, porMes: null, conta: null } } }])).toBeNull();
});

test('duas partes do mesmo hábito pronto dividem um só; contadores não', () => {
  expect(DIVIDE('gym')).toBe(true);
  expect(DIVIDE('quit')).toBe(true);
  expect(DIVIDE('contador')).toBe(false);
  expect(destinoDa('tarefa').k).toBe('tarefa');
});

test('o estado contra o ideal de hoje e o próximo passo (curadoria 31/10)', () => {
  /* nasceu em 01/09, vence em 01/09/2027: em 01/03/2027 o ideal é perto de 50% */
  const m = meta(
    [
      { k: 'marco', id: 'a', t: 'Inscrição', feito: '2026-09-02' },
      { k: 'marco', id: 'b', t: 'Tênis', feito: null },
    ],
    { created_at: '2026-09-01T10:00:00Z' },
  );
  const E = estadoDaMeta(m, fontes(), '2027-03-01');
  expect(E.pct).toBe(0.5);
  expect(E.estado).toBe('no ritmo');
  expect(E.prox?.titulo).toBe('Tênis');
  expect(estadoDaMeta(m, fontes(), '2027-08-01').estado).toBe('atrás');
  expect(estadoDaMeta(m, fontes(), '2026-09-20').estado).toBe('adiantada');
  expect(estadoDaMeta({ ...m, due: null }, fontes(), '2026-10-01').estado).toBe('sem data');
});

test('o passo: quanto falta por semana, por mês no dinheiro e quando dá menos de 1 por semana', () => {
  const x = (n: { feito: number; alvo: number; un: string; dinheiro?: boolean }) => ({ p: { k: 'habito' as const, id: 'h' }, titulo: 'X', onde: '', pct: n.feito / n.alvo, texto: '', rota: null, n });
  /* 50 dias em 140 dias (20 semanas): 2,5 por semana, arredonda para cima */
  expect(passoDaParte(x({ feito: 10, alvo: 60, un: 'dias' }), '2027-03-01', '2026-10-12')).toBe('3 dias por semana');
  expect(passoDaParte(x({ feito: 0, alvo: 300, un: 'dias' }), '2026-11-12', '2026-10-12')).toBe('todo dia');
  expect(passoDaParte(x({ feito: 1000, alvo: 5000, un: 'R$', dinheiro: true }), '2027-02-10', '2026-10-12')).toBe('R$ 1.000 por mês');
  expect(passoDaParte(x({ feito: 5, alvo: 12, un: 'livros' }), '2026-12-31', '2026-10-31')).toBe('3,5 livros por mês');
  /* sem data, já feita ou sem números: nada */
  expect(passoDaParte(x({ feito: 10, alvo: 60, un: 'dias' }), null)).toBeNull();
  expect(passoDaParte(x({ feito: 60, alvo: 60, un: 'dias' }), '2027-03-01')).toBeNull();
});

test('o peso da parte: a mais importante vale 2× na média', () => {
  const m = meta([
    { k: 'marco', id: 'a', t: 'A', feito: '2026-09-02', peso: 2 },
    { k: 'marco', id: 'b', t: 'B', feito: null },
  ]);
  expect(progressoDaMeta(m, fontes()).pct).toBeCloseTo(2 / 3);
  expect(progressoDaMeta(meta([{ k: 'marco', id: 'a', t: 'A', feito: '2026-09-02', peso: 0.5 }, { k: 'marco', id: 'b', t: 'B', feito: null }]), fontes()).pct).toBeCloseTo(1 / 3);
});

test('a trilha: passos em ordem, o de agora é o primeiro que falta e o feito antes da hora não pula a vez', () => {
  const m = hab({
    id: 'm',
    kind: 'meta',
    title: 'Meia maratona',
    due: '2027-03-01',
    cfg: {
      passos: [
        { id: 'a', t: 'Básico' },
        { id: 'b', t: 'Ritmo' },
        { id: 'c', t: 'Exames' },
        { id: 'd', t: 'Prova', feito: null },
      ],
      partes: [
        { k: 'marco', id: 'x', t: 'Tênis', feito: '2026-09-02', passo: 'a' },
        { k: 'marco', id: 'y', t: 'Planilha', feito: null, passo: 'b' },
        { k: 'marco', id: 'z', t: 'Corrida longa', feito: '2026-09-03', passo: 'b' },
        { k: 'marco', id: 'w', t: 'Check-up', feito: '2026-09-04', passo: 'c' },
      ],
    },
  });
  const T = trilhaDaMeta(m, fontes());
  expect(T.map(x => [x.titulo, x.estado, x.pct])).toEqual([
    ['Básico', 'feito', 1],
    ['Ritmo', 'agora', 0.5],
    ['Exames', 'adiantado', 1],
    ['Prova', 'depois', 0],
  ]);
  /* a meta é a média dos passos; o cartão diz em que passo a pessoa está */
  const E = estadoDaMeta(m, fontes(), '2026-10-01');
  expect(E.pct).toBeCloseTo(2.5 / 4);
  expect(E.agora).toMatchObject({ n: 2, de: 4 });
  expect(E.agora?.passo.titulo).toBe('Ritmo');
});

test('a trilha: o passo sem itens se marca; a meta antiga (sem passos) vira um passo por parte; a parte fora dos passos vai no fim', () => {
  const antiga = meta([
    { k: 'marco', id: 'x', t: 'Passaporte', feito: '2026-09-02' },
    { k: 'marco', id: 'y', t: 'Visto', feito: null },
  ]);
  expect(trilhaDaMeta(antiga, fontes()).map(x => [x.titulo, x.estado])).toEqual([
    ['Passaporte', 'feito'],
    ['Visto', 'agora'],
  ]);
  const m = hab({
    id: 'm',
    kind: 'meta',
    title: 'Viagem',
    due: '2027-03-01',
    cfg: { passos: [{ id: 'a', t: 'Documentos', feito: '2026-09-05' }], partes: [{ k: 'marco', id: 'z', t: 'Hotel', feito: null }] },
  });
  expect(trilhaDaMeta(m, fontes()).map(x => [x.titulo, x.estado, x.itens.length])).toEqual([
    ['Documentos', 'feito', 0],
    ['Hotel', 'agora', 1],
  ]);
});

test('a conta da meta: feita quando foi paga depois que a meta nasceu', () => {
  const conta = { id: 'c', title: 'Taxa do visto', amount: 180, due_day: 10, recurring: false, month: '2026-09-01', active: true, variable: false, private: true } as never;
  const m = meta([{ k: 'conta', id: 'c' }]);
  const sem = lerParte(m, { k: 'conta', id: 'c' }, fontes({ contas: [conta] }));
  expect(sem).toMatchObject({ titulo: 'Taxa do visto', pct: 0, texto: 'R$ 180,00 a pagar' });
  const paga = lerParte(
    m,
    { k: 'conta', id: 'c' },
    fontes({ contas: [conta], pagamentos: [{ id: 'p', bill_id: 'c', month: '2026-09-01', amount: 180, paid: true, paid_by: 'eu', paid_on: '2026-09-12' }] as never }),
  );
  expect(paga).toMatchObject({ pct: 1, texto: 'paga' });
});

test('todo modelo tem a trilha montada, e cada parte mora em um passo só', () => {
  for (const m of MODELOS) {
    const ps = PASSOS_DO_MODELO[m.id];
    expect(ps?.length).toBeGreaterThan(0);
    const usados = ps.flatMap(([, is]) => is).sort((a, b) => a - b);
    expect(usados).toEqual(m.partes.map((_, i) => i));
  }
});

describe('data final escrita', () => {
  it('lê a data, recusa a que não existe e a que já passou', () => {
    expect(lerDataFinal('15/07/2027', '2026-10-31')).toEqual({ due: '2027-07-15' });
    expect(lerDataFinal('15/7/27', '2026-10-31')).toEqual({ due: '2027-07-15' });
    expect(lerDataFinal('31/02/2027', '2026-10-31')).toEqual({ erro: 'Essa data não existe: confira o dia e o mês.' });
    expect(lerDataFinal('julho', '2026-10-31')).toEqual({ erro: 'Escreva a data como 15/07/2027.' });
    expect(lerDataFinal('30/10/2026', '2026-10-31')).toEqual({ erro: 'Escolha uma data depois de hoje.' });
  });
});

describe('anotações e fichas da meta', () => {
  const { notasDaMeta, naVistaDaMeta, pastaDaMeta } = jest.requireActual('../src/dados/regras/metas');
  const m = { cfg: { passos: [{ id: 'p1', t: 'Passaporte' }], notas: { a: '', b: 'p1', c: 'sumiu', d: 'p1' } } };
  it('separa as da meta e as de cada passo; o passo que saiu manda as dele para a meta; arquivada não entra', () => {
    const ns = [{ id: 'a', archived: false }, { id: 'b', archived: false }, { id: 'c', archived: false }, { id: 'd', archived: true }, { id: 'x', archived: false }];
    const N = notasDaMeta(m, ns);
    expect(N.meta.map((n: { id: string }) => n.id)).toEqual(['a', 'c']);
    expect(N.porPasso.p1.map((n: { id: string }) => n.id)).toEqual(['b']);
    expect(N.total).toBe(3);
  });
  it('pessoais e da casa; a pasta cabe em 24 letras', () => {
    expect(naVistaDaMeta({ private: true }, 'minhas')).toBe(true);
    expect(naVistaDaMeta({ private: true }, 'casa')).toBe(false);
    expect(naVistaDaMeta({ private: false }, 'todas')).toBe(true);
    expect(pastaDaMeta('Uma viagem muito longa para Lisboa').length).toBeLessThanOrEqual(24);
  });
});
