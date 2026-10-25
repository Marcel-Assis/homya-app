/* O corpo da dieta e o alvo de kcal (escrito pela pessoa em cfg.kt ou calculado pelo corpo e pelo objetivo). Fica fora de
   energia.ts para a dieta ler o alvo sem o ciclo dieta → energia → dieta. */
import { num } from './base';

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
