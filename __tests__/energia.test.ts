/* Kcal e proteína: o alvo calculado pelo corpo (Mifflin-St Jeor, pouca atividade, perder -500), o alvo escrito vence o calculado,
   a proteína vem só dos alimentos de proteína e o treino e a corrida do dia somam pelo peso. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { alvoCalculado, alvoKcal, corpoDe, gastoDoDia, proteina, somaProteina } from '../src/dados/regras/habitos/energia';
import { montarDieta } from '../src/dados/regras/habitos/dieta';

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

test('proteína só dos alimentos de proteína', () => {
  expect(proteina({ id: 'a', n: 'Arroz', q: 150, u: 'g' })).toBe(0);
  expect(proteina({ id: 'f', n: 'Frango', q: 150, u: 'g' })).toBeGreaterThan(20);
  expect(somaProteina([{ id: 'm', n: 'Almoço', at: '', foods: [{ id: 'f', n: 'Frango', q: 150, u: 'g' }, { id: 'a', n: 'Arroz', q: 150, u: 'g' }] }])).toBe(
    Math.round(proteina({ id: 'f', n: 'Frango', q: 150, u: 'g' })),
  );
});

test('o treino e a corrida do dia somam pelo peso', () => {
  const gym = { id: 't', kind: 'gym', created_by: 'eu', status: 'active', cfg: {} } as unknown as Habito;
  const run = { id: 'r', kind: 'run', created_by: 'eu', status: 'active', cfg: {} } as unknown as Habito;
  const e = (id: string, goal_id: string, amount: number, note: string) => ({ id, goal_id, user_id: 'eu', amount, note, on_day: '2026-10-22', created_at: '' });
  const c = { eu: 'eu', hoje: '2026-10-22', habitos: [gym, run], entradas: [e('1', 't', 40, 'sup|3|10'), e('2', 't', 60, 'agach|3|10'), e('3', 'r', 5, '30')] } as unknown as Ctx;
  expect(gastoDoDia(c, 70)).toEqual({ treino: 93, corrida: 350, total: 443 });
});

test('a dieta guarda o alvo e o corpo, e confere os campos', () => {
  const f = { meals: [{ id: 'm', n: 'Almoço', at: '', foods: [{ id: 'f', n: 'Frango', q: '150', u: 'g' as const }] }], per: 'w' as const, bud: '', wd: [1], ppl: '1', warn: true, show: null };
  const ok = montarDieta({ ...f, kt: '', kg: '70', cm: '170', age: '30', sex: 'm', obj: 'perder' }, null);
  expect('row' in ok && ok.row.cfg.body).toEqual({ kg: 70, cm: 170, age: 30, sex: 'm', obj: 'perder' });
  expect(montarDieta({ ...f, kg: '70', cm: '', age: '30' }, null)).toMatchObject({ erro: { campo: 'cm' } });
  expect(montarDieta({ ...f, kt: '300' }, null)).toMatchObject({ erro: { campo: 'kt' } });
});
