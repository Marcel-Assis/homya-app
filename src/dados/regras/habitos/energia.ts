/* Kcal e proteína do dia, como no MyFitnessPal e no Yazio: o alvo de kcal (escrito pela pessoa ou calculado pelo corpo e pelo
   objetivo), a proteína do que a dieta planeja e o que o treino e a corrida gastaram no dia, que voltam para o alvo.
   Tudo é estimativa: o corpo fica em goals.cfg.body da dieta (peso, altura, idade, sexo, objetivo) e o alvo escrito em cfg.kt. */
import { daBase } from './alimentos';
import { type Ctx, type Habito, lerNumero, num } from './base';
import { alvoKcal, corpoDe } from './corpo';
import { cfgLuta } from './luta';
import { cru, extras, feitas, infoDoAlimento, kcalDoDia, nutrientePorUnidade, type Alimento, type Refeicao } from './dieta';
import { todosDoTreino } from './treino';
import type { Objetivo } from './corpo';

export * from './corpo';

/* proteína por dia de um alimento (g): só dos grupos de proteína (carnes, ovos, leite e derivados, feijão e outras leguminosas) */
export function proteina(fd: Alimento) {
  if (daBase(fd.n)) return macros(fd).p;
  const i = infoDoAlimento(fd.n);
  if (!i || i.grp === 'c' || !(num(fd.q) > 0)) return 0;
  if (fd.u === 'un') return num(fd.q) * (nutrientePorUnidade(fd.n) || 0);
  return ((cru(fd) * 1000) / 100) * i.nut;
}
/* proteína, carboidrato e gordura por dia de um alimento (g): da base de alimentos; fora dela, só a proteína da tabela antiga */
export type Macros = { p: number; c: number; g: number };
export function macros(fd: Alimento): Macros {
  const q = num(lerNumero(fd.q)),
    b = daBase(fd.n);
  if (!(q > 0)) return { p: 0, c: 0, g: 0 };
  if (!b) return { p: proteina(fd), c: 0, g: 0 };
  const gr = fd.u === 'un' ? (b.u === 'un' && b.w ? q * b.w : 0) : q;
  return { p: (gr * b.p) / 100, c: (gr * b.c) / 100, g: (gr * b.g) / 100 };
}
export const somaMacros = (L: Macros[]): Macros => {
  const t = L.reduce((a, x) => ({ p: a.p + x.p, c: a.c + x.c, g: a.g + x.g }), { p: 0, c: 0, g: 0 });
  return { p: Math.round(t.p), c: Math.round(t.c), g: Math.round(t.g) };
};
export const macrosDasRefeicoes = (meals: Refeicao[]) => somaMacros(meals.flatMap(m => m.foods || []).map(macros));
/* o alvo de cada um, pelo alvo de kcal: proteína pelo peso (1,6 g/kg; 2 g para ganhar), gordura 25% das kcal e o carboidrato o resto */
export function alvoMacros(kcal: number, kg: number | null, obj: Objetivo = 'manter'): Macros {
  const p = kg ? Math.round(kg * (obj === 'ganhar' ? 2 : obj === 'perder' ? 1.8 : 1.6)) : Math.round((kcal * 0.25) / 4),
    g = Math.round((kcal * 0.25) / 9);
  return { p, c: Math.max(0, Math.round((kcal - p * 4 - g * 9) / 4)), g };
}
export const somaProteina = (meals: Refeicao[]) => Math.round(meals.flatMap(m => m.foods || []).reduce((s, fd) => s + proteina(fd), 0));

/* as kcal que a pessoa escreveu no registro (o número do relógio ou do aparelho da academia): info.kc do treino, da corrida e da luta */
export const kcalEscrita = (e: { info?: Record<string, any> | null }) => Math.max(0, Math.round(num(e.info?.kc)));
export const KCAL_GASTA_MAX = 5000;
/* o que o treino, a corrida e a luta gastaram no dia (kcal). Escrito pela pessoa, vale o escrito; sem ele, a estimativa pelo peso:
   corrida ≈ 1 kcal por kg por km; musculação ≈ 5 MET, uns 8 minutos por exercício anotado; luta ≈ 10 MET no tempo dos rounds.
   Sem o peso, só o escrito conta */
export type Gasto = { treino: number; corrida: number; luta: number; total: number; escrito: boolean };
export function gastoDoDia(c: Ctx, kg: number | null, dia = c.hoje): Gasto {
  const G = { treino: 0, corrida: 0, luta: 0 };
  let escrito = false;
  for (const g of c.habitos) {
    if (g.created_by !== c.eu || (g.kind !== 'gym' && g.kind !== 'run' && g.kind !== 'fight')) continue;
    const E = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia),
      kc = E.reduce((s, e) => s + kcalEscrita(e), 0),
      k = g.kind === 'gym' ? 'treino' : g.kind === 'run' ? 'corrida' : 'luta';
    if (kc > 0) {
      G[k] += kc;
      escrito = true;
      continue;
    }
    if (!kg) continue;
    if (g.kind === 'gym') G.treino += (5 * kg * todosDoTreino(g, c).filter(x => x.dia === dia && !x.ex.startsWith('@')).length * 8) / 60;
    else if (g.kind === 'run') G.corrida += kg * E.reduce((s, e) => s + num(e.amount), 0);
    else {
      const x = cfgLuta(g),
        min = (num(x.rounds) * num(x.work)) / 60;
      G.luta += (10 * kg * min * E.reduce((s, e) => s + num(e.amount), 0)) / 60;
    }
  }
  const r = { treino: Math.round(G.treino), corrida: Math.round(G.corrida), luta: Math.round(G.luta) };
  return { ...r, total: r.treino + r.corrida + r.luta, escrito };
}
/* o balanço do dia, como no MyFitnessPal: o que resta = a meta − o que comeu + o que gastou (null sem meta de kcal) */
export function balancoDoDia(g: Habito, c: Ctx, dia = c.hoje) {
  const meta = alvoKcal(g.cfg),
    corpo = corpoDe(g.cfg),
    comeu = kcalDoDia(g, c, dia),
    gasto = gastoDoDia(c, corpo?.kg ?? null, dia);
  return { meta, comeu, gasto, resta: meta ? meta - comeu + gasto.total : null };
}
/* o balanço de cada dia anotado (a Evolução da dieta): da dieta ou de um treino; os mais novos primeiro */
export function diarioDoBalanco(g: Habito, c: Ctx, desde: string | null) {
  const meus = new Set(c.habitos.filter(h => h.id === g.id || (h.created_by === c.eu && ['gym', 'run', 'fight'].includes(h.kind))).map(h => h.id));
  const dias = [...new Set(c.entradas.filter(e => meus.has(e.goal_id) && e.user_id === c.eu && e.on_day <= c.hoje && (!desde || e.on_day >= desde)).map(e => e.on_day))].sort().reverse();
  return dias.map(dia => ({ dia, ...balancoDoDia(g, c, dia), ref: feitas(g, c, dia).length, fora: extras(g, c, dia).length }));
}
/* a média por dia anotado: o que comeu (só os dias com algo comido) e o que gastou (só os dias com treino) */
export function mediasDoBalanco(L: { comeu: number; gasto: { total: number } }[]) {
  const C = L.filter(x => x.comeu > 0),
    T = L.filter(x => x.gasto.total > 0);
  return {
    comeu: C.length ? Math.round(C.reduce((s, x) => s + x.comeu, 0) / C.length) : 0,
    gastou: T.length ? Math.round(T.reduce((s, x) => s + x.gasto.total, 0) / T.length) : 0,
    dias: C.length,
    treinos: T.length,
  };
}
