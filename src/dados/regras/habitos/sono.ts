/* Sono (js/goals-sleep.js): target = horas por noite; sleep = { mode, bed, wake, days } (days: os dias da semana em que acorda no
   horário, 0 = domingo). Cada manhã a pessoa anota a noite: amount = horas dormidas, note = "deitou|acordou", on_day = o dia em que
   acordou. Noite no horário: deitou até 30 min depois do combinado e dormiu pelo menos o alvo menos 30 min. */
import { deYmd, diasEntre, somarDias } from '@/lib/datas';
import { deMin, doDia, duracao, entradasDe, hm, inicio, lerNumero, nasceu, num, podeMarcar, proximo, type Ctx, type Habito } from './base';
import { KIT } from './progresso';

export const PEGAR_NO_SONO = 15;
/* como acordou (Gus 10/12/2026, lote 2 das análises): um toque, opcional, guardado em info.a do registro da noite */
export const ACORDOU: [string, string][] = [
  ['1', 'Cansado'],
  ['2', 'Normal'],
  ['3', 'Descansado'],
];
export const DIAS_SONO: [number, string, string][] = [
  [1, 'S', 'Segunda'],
  [2, 'T', 'Terça'],
  [3, 'Q', 'Quarta'],
  [4, 'Q', 'Quinta'],
  [5, 'S', 'Sexta'],
  [6, 'S', 'Sábado'],
  [0, 'D', 'Domingo'],
];
const vao = (bed: string, wake: string) => ((((hm(wake)! - hm(bed)!) % 1440) + 1440) % 1440) / 60;
export const horasDeSono = (bed: string, wake: string) => Math.max(0, Math.round((vao(bed, wake) - PEGAR_NO_SONO / 60) * 12) / 12);
/* do formulário: { bed, wake, hours } */
export function planoSono(f: { smode?: string; bed?: string; wake?: string; hours?: string }) {
  const wake = f.wake || '07:00';
  if (f.smode === 'times') {
    const bed = f.bed || '23:00';
    return { bed, wake, hours: horasDeSono(bed, wake) };
  }
  const hours = num(lerNumero(f.hours)) || 8;
  return { bed: deMin(hm(wake)! - hours * 60 - PEGAR_NO_SONO), wake, hours };
}
export const sonoDe = (g: Habito) => ({ mode: 'hours', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6] as number[], ...(g.sleep || {}) });
export type Noite = { id: string; dia: string; h: number; bed?: string; wake?: string; uid: string };
export const noite = (e: { id: string; on_day: string; amount: number; note: string | null; user_id: string }): Noite => {
  const [bed, wake] = String(e.note || '').split('|');
  return { id: e.id, dia: e.on_day, h: num(e.amount), bed: bed || undefined, wake: wake || undefined, uid: e.user_id };
};
/* minutos depois do combinado (antes = negativo) */
export const atraso = (g: Habito, bed: string) => ((((hm(bed)! - hm(sonoDe(g).bed)!) % 1440) + 1440 + 720) % 1440) - 720;
export const noHorario = (g: Habito, n: { bed?: string; h: number }) => (n.bed ? atraso(g, n.bed) <= 30 : true) && n.h >= num(g.target) - 0.5;
export const noiteDeHoje = (g: Habito, c: Ctx) => doDia(g, c);
/* de manhã, num dia do plano e sem a noite anotada: pede no Hoje */
export function sonoPendente(g: Habito, c: Ctx) {
  const h = c.agora.getHours();
  return g.kind === 'sleep' && g.status === 'active' && podeMarcar(g, c) && h >= 4 && h < 14 && sonoDe(g).days.includes(c.agora.getDay()) && !noiteDeHoje(g, c);
}
export function progressoSono(g: Habito, c: Ctx) {
  const s = sonoDe(g),
    de = inicio('week', c.hoje),
    ate = proximo('week', de),
    n0 = nasceu(g, c.hoje);
  const planejadas = n0 <= de ? s.days.length : Array.from({ length: diasEntre(n0, ate) }, (_, i) => deYmd(somarDias(n0, i)).getDay()).filter(d => s.days.includes(d)).length;
  const noites = entradasDe(g, c)
    .map(noite)
    .sort((a, b) => b.dia.localeCompare(a.dia));
  const semana = noites.filter(n => n.dia >= de && n.dia < ate && s.days.includes(deYmd(n.dia).getDay()));
  const cur = Math.min(planejadas, semana.filter(n => noHorario(g, n)).length),
    resta = planejadas - cur;
  return {
    cur,
    alvo: planejadas,
    pct: planejadas ? cur / planejadas : 0,
    val: String(cur),
    de: planejadas ? `${planejadas} noite${planejadas === 1 ? '' : 's'}` : 'a partir de segunda',
    log: noites.map(n => ({ id: n.id, uid: n.uid, v: n.h, dia: n.dia, entrada: true })),
    periodo: true,
    noites,
    semana,
    falta: !planejadas ? 'começa na próxima semana' : resta <= 0 ? 'semana no horário!' : `falta${resta === 1 ? '' : 'm'} ${resta} noite${resta === 1 ? '' : 's'}`,
  };
}
/* uma dica só, das próprias noites */
export function dicaSono(g: Habito, c: Ctx) {
  const s = sonoDe(g),
    P = progressoSono(g, c),
    ult = P.noites.filter(n => n.dia >= somarDias(c.hoje, -7));
  if (!ult.length) return 'Anote a noite de manhã. Leva um toque e mostra o seu padrão em poucos dias.';
  const n = ult[0],
    T = num(g.target);
  if (n.h < T - 0.5) return `Na última noite você dormiu ${duracao(n.h)}. Tente deitar 30 min mais cedo hoje.`;
  const at = ult.filter(x => x.bed).map(x => atraso(g, x.bed!));
  const m = at.length ? at.reduce((a, b) => a + b, 0) / at.length : 0;
  if (m > 30) return `Você tem deitado ${Math.round(m)} min depois do horário. Desligar as telas mais cedo ajuda a pegar no sono.`;
  if (s.days.length < 7) return 'Você está no ritmo. Acordar no mesmo horário também no fim de semana ajuda o corpo.';
  return 'Você está no ritmo. Luz do dia pela manhã ajuda a manter o horário.';
}
/* o que ajuda: tarefas pessoais com horário em Tarefas */
export const AJUDAS_SONO: Record<string, { t: string; at: (p: { bed: string }) => string; porque: string }> = {
  screens: { t: 'Desligar as telas', at: p => deMin(hm(p.bed)! - 30), porque: '30 min antes de deitar' },
  prep: { t: 'Preparar para dormir', at: p => deMin(hm(p.bed)! - 15), porque: '15 min antes de deitar' },
  coffee: { t: 'Último café do dia', at: p => deMin(hm(p.bed)! - 360), porque: 'a cafeína fica até 6 h no corpo' },
};

KIT.sleep = { prog: progressoSono, hoje: sonoPendente };

/* A página do sono (Sleep Cycle, Rise, o Saúde do iPhone): as noites da semana, a média, a dívida de sono e a regularidade */
export function noitesDaSemana(g: Habito, c: Ctx, de = inicio('week', c.hoje)) {
  const N = progressoSono(g, c).noites;
  return Array.from({ length: 7 }, (_, i) => somarDias(de, i))
    .filter(d => d <= c.hoje)
    .map(dia => ({ dia, n: N.find(x => x.dia === dia) || null, plano: sonoDe(g).days.includes(deYmd(dia).getDay()) }))
    .reverse();
}
const media = (v: number[]) => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0);
export const noitesEntre = (g: Habito, c: Ctx, de: string, ate: string) => progressoSono(g, c).noites.filter(n => n.dia >= de && n.dia < ate);
export const mediaDeSono = (ns: Noite[]) => media(ns.map(n => n.h));
/* a dívida de sono (Rise): o que faltou para o alvo nas noites anotadas dos últimos 14 dias (a noite a mais não paga a que faltou) */
export function dividaDeSono(g: Habito, c: Ctx, dias = 14) {
  const T = num(g.target);
  return noitesEntre(g, c, somarDias(c.hoje, -dias + 1), somarDias(c.hoje, 1)).reduce((a, n) => a + Math.max(0, T - n.h), 0);
}
/* regularidade: quanto o horário de deitar varia, em minutos (o desvio médio em torno da média; null com menos de 3 noites) */
export function variacaoDoDeitar(g: Habito, ns: Noite[]) {
  const at = ns.filter(n => n.bed).map(n => atraso(g, n.bed!));
  if (at.length < 3) return null;
  const m = media(at);
  return { min: Math.round(media(at.map(x => Math.abs(x - m)))), deitar: deMin(hm(sonoDe(g).bed)! + Math.round(m)) };
}
/* a média de cada dia da semana (de segunda a domingo), só dos dias com noite anotada */
export function mediaPorDiaDaSemana(ns: Noite[]) {
  return DIAS_SONO.map(([d, , nome]) => {
    const L = ns.filter(n => deYmd(n.dia).getDay() === d);
    return { d, nome, h: L.length ? mediaDeSono(L) : null };
  });
}
