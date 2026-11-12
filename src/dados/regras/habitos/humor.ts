/* Humor (js/goals-kits.js): target = dias da semana para anotar (7); um registro por dia: amount = 1 a 5, note = o que pesou
   (lista curta, separada por vírgula). Sempre só seu. */
import { somarDias } from '@/lib/datas';
import { alvoJusto, type Ctx, doDia, fmt, type Habito, inicio, mediaPorDia, nasceu, num, proximo } from './base';
import { KIT } from './progresso';
import { aguaDoDia } from './agua';
import { noHorario, noite } from './sono';

export const HUMORES: [number, string, string][] = [
  [1, '😣', 'Muito mal'],
  [2, '😕', 'Mal'],
  [3, '😐', 'Mais ou menos'],
  [4, '🙂', 'Bem'],
  [5, '😄', 'Muito bem'],
];
export const PESOU = ['Sono', 'Trabalho', 'Estudos', 'Saúde', 'Família', 'Dinheiro', 'Casa', 'Amigos'];
export const humorDoDia = (g: Habito, c: Ctx, dia = c.hoje) => doDia(g, c, dia);
export const pesouNoDia = (g: Habito, c: Ctx, dia = c.hoje) =>
  String(humorDoDia(g, c, dia)?.note || '')
    .split(',')
    .filter(Boolean);

/* uma leitura só, das próprias anotações: humor × sono ou água quando há os dois hábitos; senão, o que mais pesa nos dias ruins */
export function leituraHumor(g: Habito, c: Ctx) {
  const es = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= somarDias(c.hoje, -30));
  if (es.length < 5) return `Anote por ${5 - es.length} dia${5 - es.length === 1 ? '' : 's'} e o app começa a mostrar o que muda o seu humor.`;
  const media = (xs: typeof es) => xs.reduce((a, e) => a + num(e.amount), 0) / xs.length,
    f1 = (n: number) => fmt(Math.round(n * 10) / 10);
  const meus = c.habitos.filter(x => x.created_by === c.eu && x.status !== 'done' && x.kind !== 'rotina');
  const sl = meus.find(x => x.kind === 'sleep');
  if (sl) {
    const ok = new Set(
      c.entradas
        .filter(e => e.goal_id === sl.id)
        .filter(e => noHorario(sl, noite(e)))
        .map(e => e.on_day),
    );
    const a = es.filter(e => ok.has(e.on_day)),
      b = es.filter(e => !ok.has(e.on_day));
    if (a.length >= 2 && b.length >= 2 && media(a) - media(b) >= 0.4)
      return `Nos dias depois de dormir no horário, seu humor fica em ${f1(media(a))} de 5; nos outros, ${f1(media(b))}.`;
  }
  const wa = meus.find(x => x.kind === 'water');
  if (wa) {
    const a = es.filter(e => aguaDoDia(wa, c, e.on_day) >= num(wa.target)),
      b = es.filter(e => aguaDoDia(wa, c, e.on_day) < num(wa.target));
    if (a.length >= 2 && b.length >= 2 && media(a) - media(b) >= 0.4)
      return `Nos dias em que chega ao alvo de água, seu humor fica em ${f1(media(a))} de 5; nos outros, ${f1(media(b))}.`;
  }
  const cnt: Record<string, number> = {};
  es.filter(e => num(e.amount) <= 2).forEach(e =>
    String(e.note || '')
      .split(',')
      .filter(Boolean)
      .forEach(t => {
        cnt[t] = (cnt[t] || 0) + 1;
      }),
  );
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) return `Nos dias difíceis, o que mais pesou foi ${top[0].toLowerCase()}. Vale olhar com carinho para isso.`;
  return `Sua média nos últimos 30 dias é ${f1(media(es))} de 5.`;
}

KIT.mood = {
  prog: (g, c) => {
    const T = alvoJusto(g, num(g.target) || 7, 'week', c.hoje),
      de = inicio('week', c.hoje),
      ate = proximo('week', de);
    const meus = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu),
      cur = Math.min(T, meus.filter(e => e.on_day >= de && e.on_day < ate).length),
      resta = T - cur;
    return {
      cur,
      alvo: T,
      pct: cur / T,
      val: String(cur),
      de: `${T} dias`,
      log: meus.map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      periodo: true,
      falta: resta <= 0 ? 'semana anotada!' : `falta${resta === 1 ? '' : 'm'} ${resta} dia${resta === 1 ? '' : 's'}`,
    };
  },
  hoje: (g, c) => !humorDoDia(g, c),
};
KIT.mood.perf = (g, c) => ({
  nasceu: nasceu(g, c.hoje),
  faixas: ['w', 'm'],
  media: true,
  rotulo: 'Humor médio (1 a 5)',
  fmt: n => (n ? `${HUMORES[Math.min(4, Math.max(0, Math.round(n) - 1))][1]} ${fmt(Math.round(n * 10) / 10)}` : '—'),
  cfmt: n => fmt(Math.round(n * 10) / 10),
  val: (a, b) => mediaPorDia(g, c, a, b),
});

/* o que pesou num registro (a nota separada por vírgula) */
export const pesouEm = (note: string | null) =>
  String(note || '')
    .split(',')
    .map(x => x.trim())
    .filter(Boolean);
/* o que pesou nos últimos 30 dias, com a média do humor nos dias em que pesou (como o "o que muda o seu humor" do Daylio) */
export function oQuePesa(g: Habito, c: Ctx) {
  const es = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu).filter(e => e.on_day > somarDias(c.hoje, -30)),
    t: Record<string, number[]> = {};
  es.forEach(e => pesouEm(e.note).forEach(k => (t[k] = [...(t[k] || []), num(e.amount)])));
  return Object.entries(t)
    .map(([k, v]) => ({ k, n: v.length, m: v.reduce((a, x) => a + x, 0) / v.length }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 6);
}
