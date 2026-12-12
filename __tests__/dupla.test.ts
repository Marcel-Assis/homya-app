/* Fazer um hábito junto (Gus 12/12/2026, DEC-M-121 e DEC-M-122): o resumo que a outra pessoa vê (nada do registro), a evolução de
   cada um comparada consigo mesmo (sem competição, Gus 19:10), o resumo velho que não vale mais, o limite do Grátis e a leitura. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import {
  contarDuplas,
  convitesParaMim,
  desdeADupla,
  duplaDoHabito,
  evolucao,
  fraseDoOutro,
  lados,
  mesmoResumo,
  partesDaBarra,
  podeFazerJunto,
  resumoParaDupla,
  vistaValida,
  type Dupla,
} from '../src/dados/regras/habitos/dupla';
import { limite, usado } from '../src/dados/regras/planos';
import { RPC_TABELAS, TABELA_PARTES } from '../src/dados/regras/leitura';
import { somarDias } from '../src/lib/datas';

const HOJE = '2026-12-10'; // quinta
const corrida = { id: 'r', title: 'Corrida', kind: 'run', target: 15, unit: 'km', period: 'week', cfg: { mode: 'km' }, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;
const agua = { id: 'a', title: 'Beber água', kind: 'water', target: 2000, unit: 'ml', period: 'day', cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;
const peso = { id: 'p', title: 'Peso', kind: 'number', target: 75, start_value: 82, unit: 'kg', period: null, cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;
const humor = { id: 'h', title: 'Humor', kind: 'mood', target: 7, period: 'week', cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;

type E = [string, string, number, string?];
const ctx = (habitos: Habito[], es: E[]) =>
  ({
    eu: 'eu',
    hoje: HOJE,
    agora: new Date(HOJE + 'T12:00:00'),
    habitos,
    entradas: es.map(([g, d, v, note], i) => ({ id: String(i), goal_id: g, user_id: 'eu', on_day: d, amount: v, note: note ?? null, created_at: d + 'T10:00:00' })),
    conclusoes: [],
    idas: [],
    membros: [{ user_id: 'eu', display_name: 'Gus' }, { user_id: 'ana', display_name: 'Ana Souza' }],
    tarefas: [],
  }) as unknown as Ctx;
const dupla = (x: Partial<Dupla> = {}): Dupla => ({
  id: 'd',
  household_id: 'c',
  created_by: 'eu',
  partner: 'ana',
  goal_a: 'r',
  goal_b: 'rb',
  kind: 'run',
  title: 'Corrida',
  status: 'active',
  view_a: null,
  view_b: null,
  cheer_a: null,
  cheer_b: null,
  created_at: '2026-12-01T10:00:00Z',
  accepted_at: '2026-12-01T10:05:00Z',
  ...x,
});

test('o resumo da corrida leva o progresso, a evolução e os dias, nunca a anotação nem o tempo', () => {
  // semana passada (seg a qui): 8 km; esta (seg a qui): 9 km, com uma anotação
  const c = ctx([corrida], [['r', '2026-12-01', 4], ['r', '2026-12-03', 4], ['r', '2026-12-08', 5, 'joelho doendo'], ['r', HOJE, 4]]);
  const r = resumoParaDupla(corrida, c);
  expect(r.t).toBe('9 de 15 km');
  expect(r.e).toBe('13% mais que na semana passada');
  expect(r.d).toBe('0101---'); // a semana começa na segunda
  expect(r.h).toBe(1);
  expect(r.q).toBe(HOJE);
  expect(JSON.stringify(r)).not.toMatch(/joelho/);
  expect(Object.keys(r).sort()).toEqual(['d', 'e', 'h', 'p', 'q', 't']);
});

test('peso: o outro vê só os dias, nunca o número', () => {
  const c = ctx([peso], [['p', '2026-12-08', 81.4]]);
  const r = resumoParaDupla(peso, c);
  expect(r.t).toBe('1 de 7 dias');
  expect(JSON.stringify(r)).not.toMatch(/81/);
});

test('cada um só contra si mesmo: mais hidratado que ontem, igual, dias a mais', () => {
  expect(evolucao(agua, ctx([agua], [['a', somarDias(HOJE, -1), 1500], ['a', HOJE, 1800]]))).toBe('mais hidratado que ontem');
  expect(evolucao(agua, ctx([agua], [['a', somarDias(HOJE, -1), 1500], ['a', HOJE, 1520]]))).toBe('no mesmo ritmo de ontem');
  expect(evolucao(peso, ctx([peso], [['p', '2026-12-01', 82], ['p', '2026-12-08', 81], ['p', '2026-12-09', 81]]))).toBe('1 dia a mais que na semana passada');
  expect(evolucao(corrida, ctx([corrida], []))).toBe('');
});

test('o resumo da outra pessoa de outra semana zera; de outro dia, perde o "fez hoje"', () => {
  expect(vistaValida({ p: 0.8, t: '12 de 15 km', h: 1, q: '2026-12-05' }, HOJE)).toEqual({ p: 0, d: '0000---', h: 0 });
  expect(vistaValida({ p: 0.4, h: 1, q: '2026-12-09' }, HOJE)?.h).toBe(0);
  expect(vistaValida({ p: 0.4, h: 1, q: HOJE }, HOJE)?.h).toBe(1);
  // hábito diário de outro dia: o progresso e a frase eram daquele dia e zeram; os dias da semana ficam
  expect(vistaValida({ p: 0.9, t: '7 de 8 copos', e: 'mais hidratado que ontem', d: '11-----', h: 1, q: '2026-12-09' }, HOJE, 'day')).toEqual({ p: 0, d: '1100---', h: 0 });
});

test('a frase do outro diz se fez hoje, sem número', () => {
  expect(fraseDoOutro('Ana', 'run', { h: 1 })).toBe('Ana correu hoje');
  expect(fraseDoOutro('Ana', 'run', { h: 0 })).toBe('Ana ainda não correu hoje');
  expect(fraseDoOutro('Ana', 'diet', { h: 0 })).toBe('Ana ainda não anotou hoje');
  expect(fraseDoOutro('Ana', 'run', null)).toBe('Ana ainda não começou');
});

test('as barras: quantidade em 10 pedaços, dias em 7', () => {
  expect(partesDaBarra('run', { p: 0.6 }).filter(Boolean)).toHaveLength(6);
  expect(partesDaBarra('diet', { d: '1101---' })).toEqual([true, true, false, true, false, false, false]);
});

test('o banco devolve as chaves em outra ordem: não manda de novo o mesmo resumo', () => {
  expect(mesmoResumo({ p: 0.5, t: 'x', q: HOJE }, { q: HOJE, t: 'x', p: 0.5 })).toBe(true);
  expect(mesmoResumo({ p: 0.5 }, { p: 0.6 })).toBe(false);
  expect(mesmoResumo(null, { p: 0 })).toBe(false);
});

test('ciclo e humor ficam fora; a dupla viva, os lados e os convites', () => {
  expect(podeFazerJunto(humor)).toBe(false);
  expect(podeFazerJunto(corrida)).toBe(true);
  const ds = [dupla(), dupla({ id: 'velha', status: 'left', goal_a: 'r' }), dupla({ id: 'conv', status: 'open', created_by: 'ana', partner: 'eu', goal_a: 'x', goal_b: null })];
  expect(duplaDoHabito(corrida, ds)?.id).toBe('d');
  expect(lados(ds[0], 'ana')).toMatchObject({ outro: 'eu', meuGoal: 'rb' });
  expect(convitesParaMim(ds, 'eu', [{ user_id: 'ana' }]).map(d => d.id)).toEqual(['conv']);
  expect(convitesParaMim(ds, 'eu', [])).toEqual([]); // quem chamou saiu da casa
  expect(contarDuplas(ds, 'eu')).toBe(1); // o convite recebido não ocupa a vaga até ser aceito
});

test('no Grátis, uma dupla; no Plus, quantas quiser', () => {
  const d = { tarefas: [], contas: [], habitos: [], objetivos: [], outros: [], gastos: [], compromissos: [], duplas: [dupla()] };
  expect(usado('duplas', 'eu', d, HOJE)).toBe(1);
  expect(limite('duplas', true, 'free')).toBe(1);
  expect(limite('duplas', true, 'plus')).toBe(Infinity);
});

test('a leitura relê a dupla quando a tabela ou uma função dela muda', () => {
  expect(TABELA_PARTES.habit_duos).toEqual(['duplas']);
  for (const f of ['dupla_convidar', 'dupla_responder', 'dupla_sair', 'dupla_mostrar', 'dupla_forca']) expect(RPC_TABELAS[f]).toEqual(['habit_duos']);
});

test('"Como vocês estão": a pessoa contra ela mesma antes da dupla, só com 2 semanas', () => {
  const antes = Array.from({ length: 4 }, (_, i) => ['r', somarDias('2026-11-03', i * 7), 5] as E); // 5 km por semana antes
  const depois: E[] = [['r', '2026-12-01', 6], ['r', '2026-12-02', 4]];
  expect(desdeADupla(corrida, ctx([corrida], [...antes, ...depois]), '2026-12-01T10:00:00Z')).toBeNull(); // menos de 2 semanas
  const c = { ...ctx([corrida], [...antes.map(([g, d, v]) => [g, somarDias(d, -7), v] as E), ['r', '2026-11-24', 7], ['r', '2026-12-01', 7]]), hoje: '2026-12-08' } as Ctx;
  expect(desdeADupla(corrida, c, '2026-11-24T10:00:00Z')?.frase).toBe('Desde que a dupla começou, você faz 40% mais por semana do que antes.');
});
