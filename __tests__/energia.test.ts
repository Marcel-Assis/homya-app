/* Kcal e proteína: o alvo calculado pelo corpo (Mifflin-St Jeor, pouca atividade, perder -500), o alvo escrito vence o calculado,
   a proteína vem só dos alimentos de proteína e o treino e a corrida do dia somam pelo peso. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { alvoCalculado, alvoKcal, corpoDe, gastoDoDia, mediasDoBalanco, proteina, somaProteina } from '../src/dados/regras/habitos/energia';
import { montarDieta } from '../src/dados/regras/habitos/dieta';
import { refeicoesFeitasHoje, refeicoesNoHoje } from '../src/dados/regras/hoje-mais';

test('alvo pelo corpo e alvo escrito', () => {
  const b = { kg: 70, cm: 170, age: 30, sex: 'm' as const, obj: 'manter' as const };
  expect(alvoCalculado(b)).toBe(1950); // (700 + 1062,5 - 150 + 5) × 1,2 = 1941, de 50 em 50
  // perder: 1441, mas o homem não desce de 1.500
  expect(alvoCalculado({ ...b, obj: 'perder' })).toBe(1500);
  expect(alvoCalculado({ ...b, sex: 'f', kg: 50, cm: 155, obj: 'perder' })).toBe(1200);
  expect(alvoKcal({ kt: 1800, body: b })).toBe(1800);
  expect(alvoKcal({ body: b })).toBe(alvoCalculado(b));
  expect(alvoKcal({})).toBeNull();
  expect(corpoDe({ body: { kg: 70 } })).toBeNull();
});

test('proteína de todos os alimentos da base, pelo peso como se come', () => {
  expect(proteina({ id: 'a', n: 'Arroz', q: 150, u: 'g' })).toBeCloseTo(3.75);
  expect(proteina({ id: 'f', n: 'Frango', q: 150, u: 'g' })).toBeGreaterThan(20);
  expect(somaProteina([{ id: 'm', n: 'Almoço', at: '', foods: [{ id: 'f', n: 'Frango', q: 150, u: 'g' }, { id: 'a', n: 'Arroz', q: 150, u: 'g' }] }])).toBe(
    Math.round(proteina({ id: 'f', n: 'Frango', q: 150, u: 'g' }) + 3.75),
  );
});

test('o treino e a corrida do dia somam pelo peso', () => {
  const gym = { id: 't', kind: 'gym', created_by: 'eu', status: 'active', cfg: {} } as unknown as Habito;
  const run = { id: 'r', kind: 'run', created_by: 'eu', status: 'active', cfg: {} } as unknown as Habito;
  const e = (id: string, goal_id: string, amount: number, note: string) => ({ id, goal_id, user_id: 'eu', amount, note, on_day: '2026-10-22', created_at: '' });
  const c = { eu: 'eu', hoje: '2026-10-22', habitos: [gym, run], entradas: [e('1', 't', 40, 'sup|3|10'), e('2', 't', 60, 'agach|3|10'), e('3', 'r', 5, '30')] } as unknown as Ctx;
  expect(gastoDoDia(c, 70)).toEqual({ treino: 93, corrida: 350, luta: 0, total: 443, escrito: false });
  // sem o peso, só o escrito conta
  expect(gastoDoDia(c, null).total).toBe(0);
});

test('as kcal escritas no registro valem no lugar da estimativa, e a luta estima pelos rounds', () => {
  const run = { id: 'r', kind: 'run', created_by: 'eu' },
    luta = { id: 'l', kind: 'fight', created_by: 'eu', cfg: { rounds: 5, work: 180, rest: 60 } };
  const e = (id: string, goal_id: string, amount: number, info: Record<string, unknown> | null = null) => ({ id, goal_id, user_id: 'eu', amount, note: null, on_day: '2026-10-22', created_at: '', info });
  const c = { eu: 'eu', hoje: '2026-10-22', habitos: [run, luta], entradas: [e('1', 'r', 5, { kc: 410 }), e('2', 'l', 1)] } as unknown as Ctx;
  // corrida escrita (410); luta: 10 MET × 70 kg × 15 min / 60 = 175
  expect(gastoDoDia(c, 70)).toEqual({ treino: 0, corrida: 410, luta: 175, total: 585, escrito: true });
  // sem peso, a luta sem número não conta; a corrida escrita conta
  expect(gastoDoDia(c, null)).toEqual({ treino: 0, corrida: 410, luta: 0, total: 410, escrito: true });
});

test('as médias do balanço contam só os dias com comida e os dias com treino', () => {
  const L = [
    { comeu: 2000, gasto: { total: 0 } },
    { comeu: 1000, gasto: { total: 300 } },
    { comeu: 0, gasto: { total: 500 } },
  ];
  expect(mediasDoBalanco(L)).toEqual({ comeu: 1500, gastou: 400, dias: 2, treinos: 2 });
});

test('a dieta guarda o alvo e o corpo, e confere os campos', () => {
  const f = { meals: [{ id: 'm', n: 'Almoço', at: '', foods: [{ id: 'f', n: 'Frango', q: '150', u: 'g' as const }] }], per: 'w' as const, bud: '', wd: [1], ppl: '1', warn: true, show: null };
  const ok = montarDieta({ ...f, kt: '', kg: '70', cm: '170', age: '30', sex: 'm', obj: 'perder' }, null);
  expect('row' in ok && ok.row.cfg.body).toEqual({ kg: 70, cm: 170, age: 30, sex: 'm', obj: 'perder' });
  expect(montarDieta({ ...f, kg: '70', cm: '', age: '30' }, null)).toMatchObject({ erro: { campo: 'cm' } });
  expect(montarDieta({ ...f, kt: '300' }, null)).toMatchObject({ erro: { campo: 'kt' } });
});

test('as refeições com horário que faltam entram no Hoje', () => {
  const g = {
    id: 'd',
    kind: 'diet',
    title: 'Dieta',
    created_by: 'eu',
    status: 'active',
    created_at: '2026-10-01T10:00:00Z',
    cfg: { wd: [0, 1, 2, 3, 4, 5, 6], meals: [{ id: 'a', n: 'Almoço', at: '12:30', foods: [{ id: 'f', n: 'Frango', q: 150, u: 'g' }] }, { id: 'l', n: 'Lanche', at: '', foods: [] }, { id: 'j', n: 'Jantar', at: '19:00', foods: [] }] },
  } as unknown as Habito;
  const c = { eu: 'eu', hoje: '2026-10-22', habitos: [g], membros: [{ user_id: 'eu' }], entradas: [{ id: 'e', goal_id: 'd', user_id: 'eu', amount: 1, on_day: '2026-10-22', info: { m: ['j'] } }] } as unknown as Ctx;
  expect(refeicoesNoHoje(c).map(i => [i.titulo, i.hora])).toEqual([['Almoço', '12:30']]);
  // a que já foi marcada sai da lista e conta como feita no Seu dia (a barra não encolhe; a sem horário não conta)
  expect(refeicoesFeitasHoje(c)).toBe(1);
  expect(refeicoesFeitasHoje({ ...c, entradas: [] } as unknown as Ctx)).toBe(0);
});

test('macros da base de alimentos e o alvo de cada um', () => {
  const { macros, alvoMacros } = require('../src/dados/regras/habitos/energia');
  expect(macros({ id: 'o', n: 'Ovo', q: 2, u: 'un' })).toEqual({ p: 13.3, c: 0.6, g: 9.5 });
  expect(macros({ id: 'w', n: 'whey', q: 30, u: 'g' }).p).toBeCloseTo(24);
  const A = alvoMacros(2000, 70);
  expect(A.p).toBe(112);
  expect(A.p * 4 + A.c * 4 + A.g * 9).toBeGreaterThan(1990);
});
