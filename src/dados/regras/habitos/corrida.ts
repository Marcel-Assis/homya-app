/* Corrida (js/goals-kits.js): cfg.mode = "km" (distância por semana) ou "days" (dias por semana), cfg.wd = os dias de correr
   (opcional); target = km ou dias. Um registro por dia: amount = km, note = minutos. */
import { somarDias } from '@/lib/datas';
import { cfgDe, type Ctx, fmt, type Habito, inicio, lerNumero, nasceu, num, proximo } from './base';
import { KIT } from './progresso';

export const CORRIDA = { mode: 'km' as 'km' | 'days', wd: [] as number[] };
export const km = (n: number) => `${fmt(Math.round(num(n) * 10) / 10)} km`;
export const corridas = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu);
export function semanaDeCorrida(g: Habito, c: Ctx, de: string) {
  const ate = proximo('week', de),
    es = corridas(g, c).filter(e => e.on_day >= de && e.on_day < ate);
  return { km: es.reduce((a, e) => a + num(e.amount), 0), dias: es.length, min: es.reduce((a, e) => a + num(e.note), 0) };
}
/* segundos por km */
export const ritmoSeg = (min: number, k: number) => (min > 0 && k > 0 ? Math.round((min * 60) / k) : 0);
export const ritmo = (min: number, k: number) => {
  const s = ritmoSeg(min, k);
  return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} por km` : '';
};
/* tempo digitado: "32" (minutos), "32:30" (min:seg), "1:05:00" (h:min:seg) ou "1h05" → minutos */
export const minutosDaCorrida = (v: string | null | undefined) => {
  const t = String(v || '')
      .trim()
      .toLowerCase(),
    h = t.match(/^(\d+)\s*h\s*(\d*)\s*(min)?$/);
  if (h) return Number(h[1]) * 60 + (Number(h[2]) || 0);
  const p = t.split(':').map(x => Number(x.replace(',', '.')) || 0);
  return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p.length === 2 ? p[0] + p[1] / 60 : p[0];
};
/* ritmo médio de um período: só as corridas com tempo anotado */
export const ritmoMedio = (es: { amount: number; note: string | null }[]) => {
  const t = es.filter(e => num(e.note) > 0);
  return ritmoSeg(
    t.reduce((a, e) => a + num(e.note), 0),
    t.reduce((a, e) => a + num(e.amount), 0),
  );
};
/* minutos → "32:30" ou "1:05:00" (como se digita) */
export const tempoComoSeDigita = (min: number) => {
  const s = Math.round(num(min) * 60),
    h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
/* o tempo da corrida: o digitado; sem ele, o ritmo digitado × a distância */
export const tempoDaCorrida = (f: { km?: string; min?: string; pace?: string }) => {
  const k = num(lerNumero(f.km)),
    t = minutosDaCorrida(f.min),
    p = minutosDaCorrida(f.pace);
  return t > 0 ? t : p > 0 && k > 0 ? p * k : 0;
};
export const segParaRitmo = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
/* o ritmo dos últimos 30 dias contra os 30 anteriores e o melhor dia */
export function ritmoDoMes(g: Habito, c: Ctx) {
  const todas = corridas(g, c),
    t0 = c.hoje;
  const p1 = ritmoMedio(todas.filter(e => e.on_day > somarDias(t0, -30))),
    p0 = ritmoMedio(todas.filter(e => e.on_day <= somarDias(t0, -30) && e.on_day > somarDias(t0, -60)));
  const comTempo = todas.filter(e => num(e.note) > 0 && num(e.amount) > 0);
  const melhor =
    comTempo.length > 1
      ? comTempo.reduce<{ x: number; dia: string } | null>((b, e) => {
          const x = ritmoSeg(num(e.note), num(e.amount));
          return !b || x < b.x ? { x, dia: e.on_day } : b;
        }, null)
      : null;
  return { p1, p0, melhor };
}

KIT.run = {
  prog: (g, c) => {
    const x = cfgDe(g, CORRIDA),
      T = num(g.target),
      w = semanaDeCorrida(g, c, inicio('week', c.hoje)),
      dias = x.mode === 'days',
      cur = dias ? w.dias : w.km,
      resta = Math.max(0, T - cur);
    return {
      cur,
      alvo: T,
      pct: T ? cur / T : 0,
      val: dias ? String(cur) : km(cur).replace(' km', ''),
      de: dias ? `${T} dias na semana` : `${km(T)} na semana`,
      log: corridas(g, c).map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      periodo: true,
      per: 'week',
      falta: resta <= 0 ? 'semana batida!' : dias ? `falta${resta === 1 ? '' : 'm'} ${resta} dia${resta === 1 ? '' : 's'}` : `faltam ${km(resta)}`,
    };
  },
};
KIT.run.perf = (g, c) => {
  const dias = cfgDe(g, CORRIDA).mode === 'days',
    T = num(g.target);
  return {
    nasceu: nasceu(g, c.hoje),
    faixas: dias ? ['w', 'm'] : ['d', 'w', 'm'],
    padrao: 'w',
    rotulo: 'Corrida por período',
    fmt: dias ? n => `${fmt(Math.round(n * 10) / 10)} dia${n === 1 ? '' : 's'}` : km,
    cfmt: n => fmt(Math.round(n * 10) / 10),
    alvo: { week: T, month: Math.round(((T * 30) / 7) * 10) / 10 },
    val: (a, b) => {
      const es = corridas(g, c).filter(e => e.on_day >= a && e.on_day < b && num(e.amount) > 0);
      return dias ? new Set(es.map(e => e.on_day)).size : es.reduce((s, e) => s + num(e.amount), 0);
    },
  };
};
