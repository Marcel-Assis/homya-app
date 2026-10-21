/* Treino (js/goals-kits.js): cfg.ex = [{ id, n }] todo exercício que já existiu (a evolução segue o id); cfg.plan = [{ id, n, wd, at, ex }]
   os treinos (Pernas, Superiores…), com os dias da semana (0 = domingo) e os ids dos exercícios; cfg.rest = o descanso (60, 90, 120 s).
   target = treinos por semana (com dias marcados, a soma dos dias). Um registro por exercício por dia: amount = o maior peso,
   note = "exercício|séries|repetições", info = { s: [[kg, repetições]…], p: [repetições previstas…] }. "@id do treino" com peso 0 marca
   o dia sem exercício anotado (karatê, dança). */
import { deYmd } from '@/lib/datas';
import { cfgDe, type Ctx, type Entrada, fmt, type Habito, inicio, nasceu, num, proximo } from './base';
import { KIT } from './progresso';

export type Serie = { kg: number; r: number };
export type Anotado = { id: string; ex: string; sets: number; reps: number; kg: number; dia: string; s: Serie[]; p: number[] | null; vol: number };
export type Plano = { id: string; n: string; wd: number[]; at?: string; ex: string[] };

export function anotado(e: Entrada): Anotado {
  const [ex, sets, reps] = String(e.note || '').split('|'),
    kg = num(e.amount),
    I = e.info && Array.isArray(e.info.s) ? e.info : null;
  const s: Serie[] = I
    ? I.s.map((y: [number, number]) => ({ kg: num(y?.[0]), r: Math.round(num(y?.[1])) }))
    : Array.from({ length: Math.min(20, +sets || 0) }, () => ({ kg, r: +reps || 0 }));
  return {
    id: e.id,
    ex,
    sets: +sets || 0,
    reps: +reps || 0,
    kg,
    dia: e.on_day,
    s,
    p: I && Array.isArray(I.p) ? I.p.map((x: number) => Math.round(num(x))) : null,
    vol: s.reduce((t, y) => t + y.kg * y.r, 0),
  };
}
export const todosDoTreino = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu).map(anotado);
export const ultimaVez = (g: Habito, c: Ctx, ex: string, antes?: string) =>
  todosDoTreino(g, c)
    .filter(x => x.ex === ex && (!antes || x.dia < antes))
    .sort((a, b) => b.dia.localeCompare(a.dia))[0];
/* séries iguais: 3×10 · 40 kg; pesos diferentes: 3 séries · até 42,5 kg; só as repetições mudam: 10, 10, 8 · 40 kg */
export function series(x: Anotado) {
  const s = x.s || [];
  if (new Set(s.map(y => y.kg)).size > 1) return `${s.length} séries · até ${fmt(x.kg)} kg`;
  if (new Set(s.map(y => y.r)).size > 1) return `${s.map(y => y.r).join(', ')}${x.kg ? ` · ${fmt(x.kg)} kg` : ''}`;
  return `${x.sets}×${x.reps}${x.kg ? ` · ${fmt(x.kg)} kg` : ''}`;
}
/* subir a carga (dupla progressão): fez as repetições previstas em todas as séries da última vez → +2,5 kg; sem peso, +1 repetição */
export function sugestaoCarga(u?: Anotado | null) {
  if (!u?.p?.length || u.s.length < u.p.length || !u.p.every((r, i) => u.s[i].r >= r)) return null;
  return u.kg > 0 ? { kg: 2.5, txt: `tente ${fmt(u.kg + 2.5)} kg` } : { r: 1, txt: `tente ${Math.max(...u.p) + 1} repetições` };
}
/* segunda = 0 … domingo = 6 */
export const ordemSemana = (d: number) => (d + 6) % 7;
export const naOrdemDaSemana = <T extends { wd?: number[] }>(L: T[]) =>
  L.map((p, i) => [p, i] as const)
    .sort(([a, i], [b, j]) => (a.wd?.length ? Math.min(...a.wd.map(ordemSemana)) : 9) - (b.wd?.length ? Math.min(...b.wd.map(ordemSemana)) : 9) || i - j)
    .map(x => x[0]);
export const planos = (g: Habito): Plano[] => {
  const x = cfgDe(g, { ex: [] as { id: string; n: string }[], plan: [] as Plano[] });
  return x.plan?.length ? naOrdemDaSemana(x.plan) : [{ id: 'all', n: g.title || 'Treino', wd: [], ex: x.ex.map(y => y.id) }];
};
export const exercicios = (g: Habito) => cfgDe(g, { ex: [] as { id: string; n: string }[] }).ex;
export const nomeDoExercicio = (g: Habito, id: string) => exercicios(g).find(x => x.id === id)?.n || 'Exercício';
export const tarefaDoTreino = (n: string) => (/^treino/i.test(n) ? n : `Treino de ${n.charAt(0).toLowerCase()}${n.slice(1)}`);
export const treinoDoDia = (g: Habito, dia: string) => planos(g).find(p => (p.wd || []).includes(deYmd(dia).getDay()));
/* esse treino já conta no dia (marcado ou com exercício anotado) */
export const treinou = (g: Habito, c: Ctx, p: Plano | undefined, dia: string) =>
  todosDoTreino(g, c).some(x => x.dia === dia && (x.ex === `@${p?.id || ''}` || (p?.ex || []).includes(x.ex)));
export const DESCANSOS: [number, string][] = [
  [60, '60 s'],
  [90, '90 s'],
  [120, '2 min'],
];
export const descanso = (g: Habito) => (DESCANSOS.some(o => o[0] === +g.cfg?.rest) ? +g.cfg!.rest : 90);

export const MODELOS: Record<string, { n: string; wd: number[]; ex: string[] }[]> = {
  ab: [
    { n: 'Superiores', wd: [1, 4], ex: ['Supino', 'Remada', 'Desenvolvimento', 'Rosca direta'] },
    { n: 'Pernas', wd: [2, 5], ex: ['Agachamento', 'Leg press', 'Cadeira extensora', 'Panturrilha'] },
  ],
  abc: [
    { n: 'Peito e tríceps', wd: [1], ex: ['Supino', 'Supino inclinado', 'Crucifixo', 'Tríceps na polia'] },
    { n: 'Costas e bíceps', wd: [3], ex: ['Puxada frontal', 'Remada', 'Rosca direta', 'Rosca martelo'] },
    { n: 'Pernas e ombros', wd: [5], ex: ['Agachamento', 'Leg press', 'Cadeira extensora', 'Desenvolvimento', 'Elevação lateral'] },
  ],
  abcd: [
    { n: 'Peito', wd: [1], ex: ['Supino', 'Supino inclinado', 'Crucifixo', 'Crossover'] },
    { n: 'Costas', wd: [2], ex: ['Puxada frontal', 'Remada', 'Remada unilateral', 'Pulldown'] },
    { n: 'Pernas', wd: [4], ex: ['Agachamento', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha'] },
    { n: 'Ombros e braços', wd: [5], ex: ['Desenvolvimento', 'Elevação lateral', 'Rosca direta', 'Tríceps na polia'] },
  ],
  full: [{ n: 'Corpo todo', wd: [1, 3, 5], ex: ['Agachamento', 'Supino', 'Remada', 'Desenvolvimento', 'Prancha'] }],
};
export const OPCOES_MODELO: [string, string][] = [
  ['ab', 'AB'],
  ['abc', 'ABC'],
  ['abcd', 'ABCD'],
  ['full', 'Corpo'],
];

KIT.gym = {
  prog: (g, c) => {
    const T = num(g.target) || 3,
      de = inicio('week', c.hoje),
      ate = proximo('week', de),
      cur = new Set(
        todosDoTreino(g, c)
          .filter(x => x.dia >= de && x.dia < ate)
          .map(x => x.dia),
      ).size,
      resta = Math.max(0, T - cur);
    return {
      cur,
      alvo: T,
      pct: cur / T,
      val: String(cur),
      de: `${T} treinos na semana`,
      log: [],
      periodo: true,
      falta: resta <= 0 ? 'semana batida!' : `falta${resta === 1 ? '' : 'm'} ${resta} treino${resta === 1 ? '' : 's'}`,
    };
  },
};
KIT.gym.perf = (g, c) => {
  const all = todosDoTreino(g, c),
    T = num(g.target) || 3;
  return {
    nasceu: nasceu(g, c.hoje),
    faixas: ['w', 'm'],
    rotulo: 'Treinos por período',
    fmt: n => {
      n = Math.round(n * 10) / 10;
      return `${fmt(n)} treino${n === 1 ? '' : 's'}`;
    },
    cfmt: n => fmt(Math.round(n * 10) / 10),
    alvo: { week: T, month: Math.round((T * 30) / 7) },
    val: (a, b) => new Set(all.filter(x => x.dia >= a && x.dia < b).map(x => x.dia)).size,
  };
};
