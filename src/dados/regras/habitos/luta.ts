import { cfgDe, type Ctx, doDia, fmt, type Habito, inicio, nasceu, num } from './base';
/* Luta (js/luta.js): timer de rounds e descanso. cfg = { rounds, work (s), rest (s), warn (aviso 10 s antes), wd (dias, opcional) };
   target = dias por semana; cada treino terminado soma 1 no registro do dia. A semana conta os dias (dois treinos no mesmo dia são um). */
import { KIT } from './progresso';

export const LUTA = { rounds: 3, work: 180, rest: 60, warn: true, wd: [] as number[] };
export const PRONTOS_LUTA: Record<string, [number, number]> = { '3x3': [3, 180], '5x3': [5, 180], '10x3': [10, 180] };
export const PREPARAR = 10;
export const lutaHoje = (g: Habito, c: Ctx) => num(doDia(g, c)?.amount);
export const minSeg = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
export const lutaTexto = (x: { rounds: number; work: number }) => `${x.rounds} × ${x.work % 60 ? minSeg(x.work) : x.work / 60 + ' min'}`;
export const cfgLuta = (g: Habito) => cfgDe(g, LUTA);
/* as fases em segundos: preparar e, para cada round, a luta e o descanso (o último sem descanso) */
export type Fase = { k: 'prep' | 'work' | 'rest'; r?: number; s: number; a: number };
export function fasesDaLuta(x: { rounds: number; work: number; rest: number }) {
  const ph: Fase[] = [{ k: 'prep', s: PREPARAR, a: 0 }];
  for (let r = 1; r <= x.rounds; r++) {
    ph.push({ k: 'work', r, s: x.work, a: 0 });
    if (r < x.rounds) ph.push({ k: 'rest', r, s: x.rest, a: 0 });
  }
  let t = 0;
  ph.forEach(p => {
    p.a = t;
    t += p.s;
  });
  return { ph, total: t };
}
export const textoDaFase = (p: Fase, x: { rounds: number }) =>
  p.k === 'prep' ? 'Prepare-se' : p.k === 'work' ? `Round ${p.r} de ${x.rounds}` : `Descanso · próximo: round ${p.r! + 1}`;
export const diasDeLuta = (g: Habito, c: Ctx) => {
  const a = inicio('week', c.hoje);
  return new Set(c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= a && num(e.amount) > 0).map(e => e.on_day)).size;
};

KIT.fight = {
  prog: (g, c) => {
    const T = num(g.target) || 3,
      cur = diasDeLuta(g, c),
      resta = Math.max(0, T - cur);
    return {
      cur,
      alvo: T,
      pct: cur / T,
      val: String(cur),
      de: `${T} dia${T === 1 ? '' : 's'} nesta semana`,
      log: c.entradas
        .filter(e => e.goal_id === g.id && e.user_id === c.eu)
        .map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      periodo: true,
      falta: resta ? `falta${resta > 1 ? 'm' : ''} ${resta} dia${resta > 1 ? 's' : ''}` : 'alvo da semana!',
    };
  },
};
KIT.fight.perf = (g, c) => {
  const T = num(g.target);
  return {
    nasceu: nasceu(g, c.hoje),
    padrao: 'w',
    rotulo: 'Treinos',
    fmt: v => `${fmt(v)}×`,
    alvo: { week: T },
    val: (a, b) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= a && e.on_day < b).reduce((s, e) => s + num(e.amount), 0),
  };
};
