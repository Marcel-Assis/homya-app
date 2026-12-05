/* O perfil e os planos: a barra da surpresa (a mesma conta de private.gift_points), as bordas liberadas e os limites. */
import { barraDaSurpresa, bordaDe, bordaLiberada, catalogo, nivelDe, proximasBordas, titulos, type CtxPerfil } from '../src/dados/regras/perfil';
import { fraseDoLimite, limite, planoDe, planosLigados, usado } from '../src/dados/regras/planos';

const EU = 'eu',
  H = '2026-10-21';
const ctx = (o: Partial<CtxPerfil> = {}): CtxPerfil => ({
  eu: EU,
  hoje: H,
  stats: {
    members: [{ user_id: EU, total_points: 400, tasks_done: 30, best_streak: 8, streak: { n: 3 } }],
    weeks_hit: 1,
    weeks: 4,
    purchases_priced: 0,
    badges: [],
  } as unknown as CtxPerfil['stats'],
  presente: { from: '2026-10-20', carry: 20, owned: [103], today: false },
  membros: [{ user_id: EU, display_name: 'Gus' }],
  conclusoes: [],
  idas: [],
  precos: [],
  usos: [],
  ...o,
});

test('nível: 400 pts é o 4 (Mão amiga), a caminho do 5', () => {
  expect(nivelDe(400)).toMatchObject({ n: 4, nome: 'Mão amiga', proximo: 600, pct: 17 });
  expect(nivelDe(9999)).toMatchObject({ n: 10, pct: 100, proximo: null });
});

test('surpresa: 15 por parte usada no dia, até 90, mais a sobra; pronta com 150', () => {
  const usos = [
    ['2026-10-20', 'tasks'],
    ['2026-10-20', 'shop'],
    ['2026-10-20', 'tasks'],
    ['2026-10-21', 'goals'],
  ].map(([dia, parte]) => ({ dia, parte }));
  expect(barraDaSurpresa(ctx({ usos }))).toEqual({ pts: 20 + 30 + 15, hoje: 15, pronta: false, abriuHoje: false });
  const muito = ['tasks', 'shop', 'bills', 'goals', 'a', 'b', 'c'].flatMap(parte => [
    { dia: '2026-10-20', parte },
    { dia: H, parte },
  ]);
  expect(barraDaSurpresa(ctx({ usos: muito }))).toMatchObject({ pts: 20 + 90 + 90, hoje: 90, pronta: true });
  expect(barraDaSurpresa(ctx({ usos: muito, presente: { from: '2026-10-20', carry: 0, owned: [], today: true, day: H } })).pronta).toBe(false);
});

test('bordas: a do nível, a da sequência e a da surpresa; a escolhida só vale liberada', () => {
  const c = ctx();
  expect(bordaLiberada(c, EU, 4)).toBe(true);
  expect(bordaLiberada(c, EU, 5)).toBe(false);
  expect(bordaLiberada(c, EU, 103)).toBe(true);
  expect(bordaLiberada(c, EU, 104)).toBe(false);
  /* o anel de luz segue o nível (Gus 04/12/2026): a borda guardada não vale mais */
  expect(bordaDe(ctx({ membros: [{ user_id: EU, display_name: 'Gus', border: 103 }] }), EU)).toBe(4);
  expect(bordaDe(ctx({ membros: [{ user_id: EU, display_name: 'Gus', border: 9 }] }), EU)).toBe(4);
  expect(catalogo(c, EU).filter(b => b.on).length).toBeGreaterThanOrEqual(5);
  expect(proximasBordas(c, EU)[0]).toBe('Nível 5 · faltam 200 pts');
});

test('planos: desligados, tudo liberado; o Plus vale só para quem assinou', () => {
  expect(planosLigados({})).toBe(false);
  expect(limite('goals', false, 'free')).toBe(Infinity);
  /* o que se repete, hábitos e outras listas têm limite pequeno no Grátis (Gus, 02/11); no Plus, não */
  expect(limite('goals', true, 'free')).toBe(3);
  expect(limite('goals', true, 'plus')).toBe(Infinity);
  expect(limite('others', true, 'free')).toBe(1);
  expect(limite('bills', true, 'free')).toBe(3);
  expect(limite('rotinas', true, 'free')).toBe(3);
  expect(limite('bills', true, 'plus')).toBe(Infinity);
  /* compromissos e anotações seguem livres */
  for (const k of ['events', 'notes']) expect(limite(k, true, 'free')).toBe(Infinity);
  expect(limite('tasks', true, 'free')).toBe(30);
  expect(limite('gastos', true, 'free')).toBe(60);
  expect(limite('tasks', true, 'plus')).toBe(Infinity);
  expect(limite('gastos', false, 'free')).toBe(Infinity);
  /* o Plus é por pessoa (Gus, 25/10): o de quem mora junto não vale para você; o seu e o Max antigo, sim */
  expect(planoDe(EU, [{ user_id: 'ma', tier: 'plus', until: null, lifetime: false }] as never)).toBe('plus'); // o Plus vale para a casa toda (Gus 05/12/2026)
  expect(planoDe(EU, [{ user_id: EU, tier: 'plus', until: null, lifetime: false }] as never)).toBe('plus');
  expect(planoDe(EU, [{ user_id: EU, tier: 'max', until: null, lifetime: false }] as never)).toBe('plus');
  expect(planoDe(EU, [{ user_id: EU, tier: 'plus', until: '2020-01-01', lifetime: false }] as never)).toBe('free');
  const d = {
    tarefas: [],
    contas: [],
    habitos: [
      { created_by: EU, status: 'active' },
      { created_by: EU, status: 'paused' },
      { created_by: EU, status: 'active', kind: 'meta' }, // a meta não conta no limite de hábitos
    ],
    objetivos: [{ created_by: EU, status: 'active' }],
    outros: [],
    gastos: [],
    compromissos: [],
  };
  expect(usado('goals', EU, d, H)).toBe(2);
  /* só conta o que se repete, está ativo e foi criado por você; a conta de um mês e a tarefa feita não contam */
  const r = {
    ...d,
    tarefas: [
      { created_by: EU, status: 'open', recurrence_days: 7 },
      { created_by: EU, status: 'done', recurrence_days: 7 },
      { created_by: EU, status: 'open', recurrence_days: null },
      { created_by: 'ma', status: 'open', recurrence_days: 1 },
    ],
    contas: [
      { created_by: EU, active: true, recurring: true },
      { created_by: EU, active: true, recurring: false },
      { created_by: EU, active: false, recurring: true },
      { created_by: 'ma', active: true, recurring: true },
    ],
  };
  expect(usado('rotinas', EU, r, H)).toBe(1);
  expect(usado('bills', EU, r, H)).toBe(1);
  expect(usado('tasks', EU, r, H)).toBe(2);
  /* a frase diz que a nova entra assim mesmo, de uma vez */
  expect(fraseDoLimite('bills')).toMatch(/até 3 contas se repetem/);
  expect(fraseDoLimite('rotinas')).toMatch(/até 3 tarefas se repetem/);
});

test('Liberar tudo (admin): todas as bordas e títulos valem só para ele', () => {
  const c = ctx({ tudo: true, membros: [{ user_id: EU, display_name: 'Gus' }, { user_id: 'outro', display_name: 'Ana' }] });
  expect(catalogo(c, EU).every(b => b.on)).toBe(true);
  expect(titulos(c, EU).every(t => t.on)).toBe(true);
  expect(bordaLiberada(c, EU, 10)).toBe(true);
  expect(bordaLiberada(c, EU, 999)).toBe(false);
  expect(bordaLiberada(c, 'outro', 10)).toBe(false);
  expect(catalogo(ctx(), EU).every(b => b.on)).toBe(false);
});
