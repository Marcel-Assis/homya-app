/* Estudo e pomodoro (js/estudo.js): cfg = { subj: [{ id, n, wd?, w? }] (matérias; wd = dias, w = peso no ciclo), focus, pause (minutos),
   exam (a data da prova), mode ("wd" dias fixos ou "cycle" ciclo, desde c0), rev (false desliga as revisões) }. target = horas por dia
   (period "day"); os antigos têm horas por semana. Um registro por matéria por dia: amount = minutos, note = id da matéria,
   info = { q: questões feitas, a: certas, r: [assuntos] }. */
import { deYmd } from '@/lib/datas';
import { cfgDe, type Ctx, type Entrada, fmt, type Habito, inicio, nasceu, num, proximo } from './base';
import { KIT } from './progresso';

export type Materia = { id: string; n: string; wd?: number[]; w?: number };
export const ESTUDO = { subj: [] as Materia[], focus: 25, pause: 5, exam: null as string | null, mode: 'wd', rev: true, c0: undefined as string | undefined };
export const CICLO = 'Ciclo de estudos';
export const REVISOES = [1, 7, 30];
export const HORAS_ESTUDO: [string, string][] = [
  ['0.5', '30 min'],
  ['1', '1 h'],
  ['1.5', '1h30'],
  ['2', '2 h'],
  ['3', '3 h'],
];
export const POMO_MAX = 4 * 60;
/* minutos → "1h30" ou "45 min" */
export const hm = (min: number) => {
  min = Math.round(num(min));
  const h = Math.floor(min / 60),
    m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`;
};
export const doEstudo = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu);
export const minutos = (g: Habito, c: Ctx, de: string, ate: string | null, sid?: string) =>
  doEstudo(g, c)
    .filter(e => e.on_day >= de && (!ate || e.on_day < ate) && (!sid || e.note === sid))
    .reduce((a, e) => a + num(e.amount), 0);
export const porDia = (g: Habito) => g.period !== 'week';
export const alvoTexto = (g: Habito) => (porDia(g) ? `${hm(num(g.target) * 60)} por dia` : `${fmt(g.target)} h na semana`);
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/* "seg, qua" (vazio = qualquer dia) */
export const diasTexto = (wd?: number[]) =>
  (wd || []).length
    ? wd!.length === 7
      ? 'Todo dia'
      : [...wd!]
          .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
          .map(i => DIAS_CURTOS[i])
          .join(', ')
    : 'Qualquer dia';
export const ehCiclo = (x: { mode?: string }) => x?.mode === 'cycle';
export const peso = (x?: { w?: number }) => Math.min(3, Math.max(1, Math.round(num(x?.w) || 1)));
export const deHoje = (x: typeof ESTUDO, hoje: string) => (ehCiclo(x) ? [] : x.subj.filter(m => (m.wd || []).includes(deYmd(hoje).getDay())));
/* a matéria da vez no ciclo: a com menos dias de estudo para o peso dela (no empate, a primeira) */
export function daVez(g: Habito, c: Ctx, x = cfgDe(g, ESTUDO)) {
  if (!ehCiclo(x) || !x.subj.length) return null;
  const n: Record<string, number> = {},
    de = x.c0 || '0000-01-01';
  doEstudo(g, c).forEach(e => {
    if (e.on_day >= de && num(e.amount) > 0) n[e.note!] = (n[e.note!] || 0) + 1;
  });
  return x.subj.reduce((b, m) => ((n[m.id] || 0) / peso(m) < (n[b.id] || 0) / peso(b) ? m : b), x.subj[0]);
}
export const revisarTitulo = (t: string) => `Revisar: ${t}`;
/* o pomodoro guardado no aparelho: { gid, sid, t0, f, p, done, paused } */
export type Pomodoro = { gid: string; sid: string; t0: number; f: number; p: number; done: number; paused?: number | null };
export function estadoPomodoro(p: Pomodoro, agora = Date.now()) {
  const el = Math.min(POMO_MAX, Math.max(0, ((p.paused || agora) - p.t0) / 60000)),
    ciclo = p.f + p.p,
    n = Math.floor(el / ciclo),
    r = el - n * ciclo,
    foco = r < p.f;
  return { foco, resta: Math.round(((foco ? p.f : ciclo) - r) * 60), ciclo: n + 1, minutosDeFoco: Math.floor(n * p.f + Math.min(r, p.f)), acabou: el >= POMO_MAX };
}

KIT.study = {
  prog: (g, c) => {
    const T = num(g.target) * 60,
      d = porDia(g),
      de = d ? c.hoje : inicio('week', c.hoje),
      cur = minutos(g, c, de, d ? proximo('day', de) : proximo('week', de)),
      resta = Math.max(0, T - cur);
    return {
      cur,
      alvo: T,
      pct: T ? cur / T : 0,
      val: hm(cur),
      de: alvoTexto(g),
      log: [],
      periodo: true,
      falta: resta <= 0 ? (d ? 'alvo de hoje batido!' : 'semana batida!') : `faltam ${hm(resta)}${d ? ' hoje' : ''}`,
    };
  },
};
KIT.study.perf = (g, c) => {
  const x = cfgDe(g, ESTUDO),
    T = num(g.target) * 60 * (porDia(g) ? 7 : 1); // minutos por semana (no diário, 7 vezes o alvo do dia)
  return {
    nasceu: nasceu(g, c.hoje),
    rotulo: 'Tempo de estudo por período',
    fmt: n => (n >= 60 ? hm(n) : `${Math.round(n)} min`),
    alvo: { day: Math.round(T / 7), week: T, month: Math.round((T * 30) / 7) },
    legenda: x.subj.map((s, i) => [s.n, (i % 5) + 1] as [string, number]),
    val: (a, b) => minutos(g, c, a, b),
    partes: (a, b) => {
      const ps = x.subj.map((s, i) => ({ v: minutos(g, c, a, b, s.id), cor: (i % 5) + 1 })),
        resto = minutos(g, c, a, b) - ps.reduce((s, q) => s + q.v, 0);
      if (resto > 0) ps.push({ v: resto, cor: 0 }); // tempo de matéria que saiu da lista
      return ps;
    },
  };
};

/* A página de cada matéria (os apps de concurso, como o Estudei): as sessões, as questões e o acerto, os assuntos */
export const sessoesDaMateria = (g: Habito, c: Ctx, sid: string) =>
  doEstudo(g, c).filter(e => e.note === sid && num(e.amount) > 0).sort((a, b) => b.on_day.localeCompare(a.on_day));
export const questoesDe = (es: Entrada[]) =>
  es.reduce((t, e) => ({ q: t.q + num(e.info?.q), a: t.a + num(e.info?.a) }), { q: 0, a: 0 });
export const acerto = (x: { q: number; a: number }) => (x.q ? x.a / x.q : null);
export const assuntosDe = (e: Entrada) => ((e.info?.r as string[] | undefined) || []).filter(Boolean);
/* dias até a prova (null sem data ou se já passou) */
export const diasAteAProva = (g: Habito, hoje: string) => {
  const p = cfgDe(g, ESTUDO).exam;
  if (!p || p < hoje) return null;
  return Math.round((deYmd(p).getTime() - deYmd(hoje).getTime()) / 864e5);
};
/* a parte do dia em que mais se estudou (pela hora em que a sessão foi anotada) */
export const PARTES_DO_DIA: [number, string][] = [
  [5, 'manhã'],
  [12, 'tarde'],
  [18, 'noite'],
];
export function melhorParteDoDia(es: Entrada[]) {
  const t: Record<string, number> = {};
  es.forEach(e => {
    const h = new Date(e.created_at).getHours(),
      p = h < 5 ? 'madrugada' : [...PARTES_DO_DIA].reverse().find(([de]) => h >= de)![1];
    t[p] = (t[p] || 0) + num(e.amount);
  });
  const L = Object.entries(t).sort((a, b) => b[1] - a[1]);
  return L.length ? { parte: L[0][0], min: L[0][1] } : null;
}
