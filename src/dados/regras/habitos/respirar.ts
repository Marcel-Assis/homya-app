import { cfgDe, type Ctx, doDia, fmt, type Habito, inicio, nasceu, num } from './base';
/* Respirar e meditar (js/calma.js): Respirar agora é a respiração guiada (inspire 4 s, segure 2 s, solte 6 s) e o aterramento
   5-4-3-2-1, que abre na hora e não grava nada. O hábito pronto (kind calm): cfg = { mode: "breathe" | "meditate", min };
   1 ou 2 vezes por dia, ou 5 por semana. Cada sessão terminada soma 1 no registro do dia. */
import { KIT } from './progresso';

export const PASSOS: [string, string, number][] = [
  ['in', 'Inspire pelo nariz', 4],
  ['hold', 'Segure', 2],
  ['out', 'Solte devagar pela boca', 6],
];
export const ATERRAR: [string, string, string][] = [
  ['👀', '5 coisas que você vê', 'Olhe em volta e diga o nome de cada uma, devagar.'],
  ['✋', '4 coisas que você sente', 'A roupa no corpo, o pé no chão, a mão na mesa…'],
  ['👂', '3 sons que você ouve', 'Perto ou longe. Só repare.'],
  ['👃', '2 cheiros', 'Se não sentir nenhum, lembre de um cheiro que você gosta.'],
  ['👅', '1 gosto', 'Ou um gole de água, bem devagar.'],
];
/* a fase da respiração agora, pelo relógio: i (o passo), t (segundos dentro do passo) */
export function fase(seg: number) {
  const ciclo = PASSOS.reduce((a, s) => a + s[2], 0);
  let t = Math.max(0, seg) % ciclo,
    i = 0;
  while (t >= PASSOS[i][2]) {
    t -= PASSOS[i][2];
    i++;
  }
  return { i, t };
}
export const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
export const CALMA = { mode: 'breathe', min: 5 };
export const MODOS_CALMA: Record<string, [string, string]> = { breathe: ['🌬️', 'Respirar'], meditate: ['🧘', 'Meditar'] };
export const sessoesHoje = (g: Habito, c: Ctx) => num(doDia(g, c)?.amount);
export const frequencia = (g: Habito) => (g.period === 'week' ? '5w' : num(g.target) >= 2 ? '2d' : '1d');
export const sessoes = (g: Habito, c: Ctx) => {
  const a = inicio(g.period === 'week' ? 'week' : 'day', c.hoje);
  return c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= a).reduce((s, e) => s + num(e.amount), 0);
};
export const nomeCalma = (modo: string, min: number) => `${MODOS_CALMA[modo]?.[1] || 'Respirar'} ${min > 0 ? min : 5} minutos`;
export const cfgCalma = (g: Habito) => cfgDe(g, CALMA);

KIT.calm = {
  prog: (g, c) => {
    const T = num(g.target) || 1,
      sem = g.period === 'week',
      cur = sessoes(g, c),
      resta = Math.max(0, T - cur);
    return {
      cur,
      alvo: T,
      pct: cur / T,
      val: String(cur),
      de: `${T} ${sem ? 'nesta semana' : 'hoje'}`,
      log: c.entradas
        .filter(e => e.goal_id === g.id && e.user_id === c.eu)
        .map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      periodo: true,
      falta: resta ? `falta${resta > 1 ? 'm' : ''} ${resta}` : sem ? 'alvo da semana!' : 'feito hoje!',
    };
  },
  hoje: (g, c) => sessoes(g, c) < (num(g.target) || 1) && (g.period !== 'week' || !sessoesHoje(g, c)),
};
KIT.calm.perf = (g, c) => {
  const T = num(g.target);
  return {
    nasceu: nasceu(g, c.hoje),
    rotulo: 'Sessões',
    fmt: v => `${fmt(v)}×`,
    alvo: g.period === 'week' ? { week: T } : { day: T, week: T * 7, month: T * 30 },
    val: (a, b) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= a && e.on_day < b).reduce((s, e) => s + num(e.amount), 0),
  };
};
