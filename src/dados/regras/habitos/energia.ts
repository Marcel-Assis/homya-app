/* Kcal e proteína do dia, como no MyFitnessPal e no Yazio: o alvo de kcal (escrito pela pessoa ou calculado pelo corpo e pelo
   objetivo), a proteína do que a dieta planeja e o que o treino e a corrida gastaram no dia, que voltam para o alvo.
   Tudo é estimativa: o corpo fica em goals.cfg.body da dieta (peso, altura, idade, sexo, objetivo) e o alvo escrito em cfg.kt. */
import { type Ctx, num } from './base';
import { cru, infoDoAlimento, nutrientePorUnidade, type Alimento, type Refeicao } from './dieta';
import { todosDoTreino } from './treino';

/* proteína por dia de um alimento (g): só dos grupos de proteína (carnes, ovos, leite e derivados, feijão e outras leguminosas) */
export function proteina(fd: Alimento) {
  const i = infoDoAlimento(fd.n);
  if (!i || i.grp === 'c' || !(num(fd.q) > 0)) return 0;
  if (fd.u === 'un') return num(fd.q) * (nutrientePorUnidade(fd.n) || 0);
  return ((cru(fd) * 1000) / 100) * i.nut;
}
export const somaProteina = (meals: Refeicao[]) => Math.round(meals.flatMap(m => m.foods || []).reduce((s, fd) => s + proteina(fd), 0));

export type Objetivo = 'perder' | 'manter' | 'ganhar';
export type Corpo = { kg: number; cm: number; age: number; sex: 'f' | 'm'; obj: Objetivo };
export const OBJETIVOS: [Objetivo, string][] = [
  ['perder', 'Perder'],
  ['manter', 'Manter'],
  ['ganhar', 'Ganhar'],
];
export const SEXOS: ['f' | 'm', string][] = [
  ['f', 'Mulher'],
  ['m', 'Homem'],
];
export const corpoDe = (cfg: Record<string, any> | null | undefined): Corpo | null => {
  const b = cfg?.body;
  return b && num(b.kg) > 0 && num(b.cm) > 0 && num(b.age) > 0 && (b.sex === 'f' || b.sex === 'm') ? { kg: num(b.kg), cm: num(b.cm), age: num(b.age), sex: b.sex, obj: b.obj || 'manter' } : null;
};
/* o alvo calculado (Mifflin-St Jeor, pouca atividade: o exercício volta à parte, pelo que foi feito no dia), arredondado de 50 em 50;
   perder tira 500 kcal e ganhar soma 300, sem descer de 1.200 (mulher) ou 1.500 (homem) */
export function alvoCalculado(b: Corpo) {
  const base = 10 * b.kg + 6.25 * b.cm - 5 * b.age + (b.sex === 'm' ? 5 : -161),
    v = base * 1.2 + (b.obj === 'perder' ? -500 : b.obj === 'ganhar' ? 300 : 0);
  return Math.max(b.sex === 'm' ? 1500 : 1200, Math.round(v / 50) * 50);
}
export const alvoKcal = (cfg: Record<string, any> | null | undefined) => (num(cfg?.kt) > 0 ? num(cfg!.kt) : (b => (b ? alvoCalculado(b) : null))(corpoDe(cfg)));

/* o que o treino e a corrida gastaram no dia (kcal), pelo peso: corrida ≈ 1 kcal por kg por km; musculação ≈ 5 MET,
   uns 8 minutos por exercício anotado */
export function gastoDoDia(c: Ctx, kg: number, dia = c.hoje) {
  let treino = 0,
    corrida = 0;
  for (const g of c.habitos) {
    if (g.created_by !== c.eu) continue;
    if (g.kind === 'gym') {
      const n = todosDoTreino(g, c).filter(x => x.dia === dia && !x.ex.startsWith('@')).length;
      treino += (5 * kg * n * 8) / 60;
    } else if (g.kind === 'run') {
      const k = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia).reduce((s, e) => s + num(e.amount), 0);
      corrida += Math.round(kg * k);
    }
  }
  return { treino: Math.round(treino), corrida, total: Math.round(treino) + corrida };
}
