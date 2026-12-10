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
  todosDoTreino(g, c).some(x => x.dia === dia && (x.ex === `@${p && p.id !== 'all' ? p.id : ''}` || (p?.ex || []).includes(x.ex)));
/* o esforço do exercício (Gus 10/12/2026, lote 2 das análises): um toque, opcional, guardado em info.e */
export const ESFORCOS: [string, string][] = [
  ['1', 'Leve'],
  ['2', 'Na medida'],
  ['3', 'Puxado'],
  ['4', 'No limite'],
];
/* o esforço já anotado no registro do exercício ('' sem) */
export const esforcoDe = (c: Ctx, id?: string) => {
  const e = id ? c.entradas.find(x => x.id === id)?.info?.e : null;
  return e ? String(e) : '';
};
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

/* ---------- série a série (gymRows do PWA, como no Hevy e no Strong) ---------- */
/* as linhas da janela: o da última vez já preenchido (a pessoa só muda o que mudou); hoje já anotado, as séries de hoje marcadas */
export type LinhaSerie = { kg: string; r: string; p: number; feita: boolean };
/* as séries previstas do exercício (cfg.sr[id] = [séries, repetições], Gus 08/12/2026: "4x10" no plano) */
export type Previsto = [number, number];
export function previstoDe(g: Habito, ex: string): Previsto | null {
  const v = (g.cfg?.sr as Record<string, unknown> | undefined)?.[ex];
  return Array.isArray(v) && v.length === 2 && v.every(x => Number.isInteger(x) && x > 0) ? [Math.min(12, v[0]), v[1]] : null;
}
export const textoPrevisto = (v: Previsto) => `${v[0]}×${v[1]}`;
/* com previsto: o número de séries e as repetições alvo vêm dele; o peso e as repetições feitas, da última vez */
export function linhasDoExercicio(ultima?: Anotado | null, hoje?: Anotado | null, previsto?: Previsto | null): LinhaSerie[] {
  const src = hoje || ultima,
    n = previsto ? Math.max(previsto[0], hoje?.s.length ?? 0) : src ? Math.max(src.s.length, src.p?.length || 0) : 3,
    base = src?.s[src.s.length - 1] || { kg: 0, r: previsto?.[1] ?? 10 };
  return Array.from({ length: Math.min(12, n || 3) }, (_, i) => {
    const y = src?.s[i] || base,
      p = previsto?.[1] || src?.p?.[i] || y.r || 10;
    const feita = !!hoje && i < hoje.s.length;
    // com previsto, a repetição a fazer é a prevista (o peso segue o da última vez); a série já feita hoje mostra o que fez
    return { kg: src && y.kg ? fmt(y.kg) : '', r: String(feita ? y.r || p : previsto || (hoje && i >= hoje.s.length) ? p : y.r || p), p, feita };
  });
}
/* lê as linhas e confere: as séries [[kg, repetições]] ou o erro com a linha dele */
export function lerSeries(L: LinhaSerie[], ler: (s: string) => number | null, so?: (y: LinhaSerie) => boolean): { s: [number, number][] } | { erro: string; i: number; campo: 'kg' | 'r' } {
  const s: [number, number][] = [];
  for (const [i, y] of L.entries()) {
    if (so && !so(y)) continue;
    const kg = num(ler(String(y.kg || '0'))),
      r = Math.round(num(ler(String(y.r || ''))));
    if (!(r >= 1 && r <= 200)) return { erro: 'Escreva de 1 a 200 repetições.', i, campo: 'r' };
    if (!(kg >= 0 && kg < 1000)) return { erro: 'Escreva o peso em kg, como 20. Sem peso, deixe 0.', i, campo: 'kg' };
    s.push([Math.round(kg * 100) / 100, r]);
  }
  return { s };
}
/* o maior peso já feito no exercício (sem o registro que está sendo mudado) */
export const recordeDe = (g: Habito, c: Ctx, ex: string, exceto?: string) =>
  todosDoTreino(g, c)
    .filter(x => x.ex === ex && x.id !== exceto)
    .reduce((m, x) => Math.max(m, x.kg), 0);
/* a evolução de um exercício: o maior peso de cada dia (ou as repetições, sem peso), os últimos 12 dias de treino */
export function evolucao(g: Habito, c: Ctx, ex: string) {
  const L = todosDoTreino(g, c)
    .filter(x => x.ex === ex)
    .sort((a, b) => a.dia.localeCompare(b.dia))
    .slice(-12);
  const comPeso = L.some(x => x.kg > 0);
  return { comPeso, pontos: L.map(x => ({ dia: x.dia, v: comPeso ? x.kg : Math.max(0, ...x.s.map(y => y.r)) })) };
}
/* minutos e segundos do descanso: 1:05 */
export const relogio = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
