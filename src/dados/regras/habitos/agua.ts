/* Água (js/goals-kits.js): target = ml por dia; cfg = { cup, every (minutos entre lembretes, 0 = sem), from, to }. O dia é a soma
   dos copos, num registro por pessoa por dia (o banco soma a diferença: goal_day_add, para dois aparelhos não se sobrescreverem). */
import { somarDias } from '@/lib/datas';
import { type Ctx, doDia, fmt, type Habito, lerNumero, mediaPorDia, nasceu, num } from './base';
import { KIT } from './progresso';

export const AGUA = { cup: 250, every: 120, from: '08:00', to: '22:00' };
export const ml = (v: number) => (v >= 1000 ? `${fmt(Math.round(v / 100) / 10)} L` : `${Math.round(v)} ml`);
export const aguaDoDia = (g: Habito, c: Ctx, dia = c.hoje) => num(doDia(g, c, dia)?.amount);
/* dias seguidos batendo o alvo (antes de hoje; hoje entra se já bateu) */
export function seguidosAgua(g: Habito, c: Ctx) {
  const T = num(g.target);
  let n = 0,
    d = aguaDoDia(g, c) >= T ? c.hoje : somarDias(c.hoje, -1);
  while (n < 365 && aguaDoDia(g, c, d) >= T) {
    n++;
    d = somarDias(d, -1);
  }
  return n;
}
export function lembreteAgua(x: { every: number; from: string; to: string }) {
  if (!x.every) return 'Sem lembretes.';
  const h = Math.floor(x.every / 60),
    m = x.every % 60;
  return `Lembrete a cada ${m ? `${h ? h + 'h' : ''}${m}${x.every < 60 ? ' min' : ''}` : h + ' h'}, das ${x.from} às ${x.to}, até chegar no alvo.`;
}
/* enquanto digita o peso: a sugestão de 35 ml por kg, de 250 em 250 ml (o formulário da água usa ao escrever o peso) */
export const sugestaoAgua = (kg: number | null) => (kg && kg > 30 && kg < 250 ? Math.min(6000, Math.round((kg * 35) / 250) * 250) : 0);
/* a meta em litros sem arredondar (2,25 L), para as fichas do formulário */
export const litros = (v: number) => `${fmt(v / 1000)} L`;
/* a meta escrita à mão: até 20 é em litros (2,7), acima é em ml (2700); o que não dá número vira 0 (o formulário pede de novo) */
export function mlDoTexto(t: string) {
  const v = lerNumero(t);
  return !v || v <= 0 ? 0 : Math.round(v <= 20 ? v * 1000 : v);
}
/* o peso que a pessoa já deu ao app (o corpo da dieta dela), para a conta da água já vir pronta */
export const pesoConhecido = (habitos: Pick<Habito, 'kind' | 'created_by' | 'cfg'>[], eu: string | null | undefined) =>
  habitos.filter(h => h.kind === 'diet' && h.created_by === eu).map(h => num(h.cfg?.body?.kg)).find(kg => kg > 30 && kg < 250) ?? null;

/* o info.h da água depois de somar (com a hora) ou tirar um copo, igual à goal_day_add do banco (v208): no máximo 30, tirar apaga a última */
export function comHora(info: Record<string, any> | null | undefined, delta: number, min?: number) {
  const h: number[] = Array.isArray(info?.h) ? [...info!.h] : [];
  if (delta > 0 && min !== undefined) h.push(min);
  else if (delta < 0) h.pop();
  const resto = { ...(info || {}) };
  delete resto.h;
  const fim = h.length ? { ...resto, h: h.slice(-30) } : resto;
  return Object.keys(fim).length ? fim : null;
}

KIT.water = {
  prog: (g, c) => {
    const T = num(g.target) || 2000,
      cur = aguaDoDia(g, c),
      resta = Math.max(0, T - cur);
    const log = c.entradas
      .filter(e => e.goal_id === g.id && e.user_id === c.eu)
      .map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true }));
    /* em copos, como na linha do Pessoal (pente fino de UX, Gus 13/12/2026: a mesma medida nas duas telas) */
    const cup = num(g.cfg?.cup) || AGUA.cup,
      copos = (v: number) => Math.round(v / cup),
      faltam = copos(resta);
    return { cur, alvo: T, pct: cur / T, val: String(copos(cur)), de: `${Math.max(1, copos(T))} copos hoje`, log, periodo: true, falta: resta <= 0 || !faltam ? 'alvo do dia!' : `faltam ${faltam} ${faltam === 1 ? 'copo' : 'copos'}` };
  },
  hoje: (g, c) => aguaDoDia(g, c) < num(g.target),
};
KIT.water.perf = (g, c) => {
  const T = num(g.target);
  return { nasceu: nasceu(g, c.hoje), fmt: ml, media: true, rotulo: 'Água por dia, em média', alvo: { day: T, week: T, month: T }, val: (a, b) => mediaPorDia(g, c, a, b) };
};
