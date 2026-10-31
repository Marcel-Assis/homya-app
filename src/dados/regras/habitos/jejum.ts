/* Jejum intermitente (Gus, 25/10; como o Zero e o Fastic): a pessoa escolhe a janela (16:8 é jejuar 16 horas e comer em 8),
   começa o jejum na hora em que para de comer e encerra quando come. cfg = { h: horas de jejum, on: quando começou (ISO) ou null };
   target = os dias na semana em que quer bater as horas. Cada jejum encerrado é um registro no dia em que acabou: amount = as horas
   jejuadas (1 casa), info = { s: começo, e: fim }. Sempre só seu (migração v159: o tipo 'fast' no banco). */
import { somarDias } from '@/lib/datas';
import { cfgDe, entradasDe, fmt, inicio, num, proximo, type Ctx, type Entrada, type Habito } from './base';
import { KIT } from './progresso';

export const JEJUM = { h: 16, on: null as string | null };
export const JANELAS: [string, string][] = [
  ['12', '12:12'],
  ['14', '14:10'],
  ['16', '16:8'],
  ['18', '18:6'],
  ['20', '20:4'],
];
export const cfgJejum = (g: Habito) => {
  const x = cfgDe(g, JEJUM);
  return { ...x, h: num(x.h) >= 8 && num(x.h) <= 72 ? num(x.h) : 16 };
};
/* as horas desde o começo (com 1 casa); null fora do jejum */
export function emJejum(g: Habito, agora: Date) {
  const on = cfgJejum(g).on,
    t = on ? Date.parse(on) : NaN;
  return Number.isFinite(t) && t <= agora.getTime() ? (agora.getTime() - t) / 36e5 : null;
}
/* "13h20" */
export const horasTexto = (h: number) => {
  const m = Math.max(0, Math.floor(h * 60));
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
};
/* a hora em que o jejum bate a janela: "12:00", ou "amanhã às 12:00" */
export function terminaAs(g: Habito, agora: Date) {
  const on = cfgJejum(g).on;
  if (!on) return null;
  const fim = new Date(Date.parse(on) + cfgJejum(g).h * 36e5),
    hh = `${String(fim.getHours()).padStart(2, '0')}:${String(fim.getMinutes()).padStart(2, '0')}`;
  return fim.toDateString() === agora.toDateString() ? hh : `amanhã às ${hh}`;
}
const meus = (g: Habito, c: Ctx) => entradasDe(g, c).filter(e => e.user_id === c.eu);
/* o registro de encerrar: no dia em que acabou, com as horas */
export function jejumEncerrado(g: Habito, agora: Date, dia: string): Pick<Entrada, 'amount' | 'on_day'> & { info: { s: string; e: string } } | null {
  const h = emJejum(g, agora),
    on = cfgJejum(g).on;
  if (h == null || !on) return null;
  return { amount: Math.round(h * 10) / 10, on_day: dia, info: { s: on, e: agora.toISOString() } };
}
/* os dias da semana em que bateu a janela */
export function diasBatidos(g: Habito, c: Ctx) {
  const de = inicio('week', c.hoje),
    ate = proximo('week', de),
    H = cfgJejum(g).h;
  return new Set(meus(g, c).filter(e => e.on_day >= de && e.on_day < ate && num(e.amount) >= H - 0.05).map(e => e.on_day)).size;
}
export const ultimosJejuns = (g: Habito, c: Ctx) => meus(g, c).sort((a, b) => b.on_day.localeCompare(a.on_day) || String(b.created_at).localeCompare(String(a.created_at)));

KIT.fast = {
  prog: (g, c) => {
    const T = num(g.target) || 5,
      n = diasBatidos(g, c),
      x = cfgJejum(g),
      h = emJejum(g, c.agora || new Date());
    return {
      cur: n,
      alvo: T,
      pct: Math.min(1, n / T),
      val: h != null ? horasTexto(h) : `${fmt(n)}`,
      de: h != null ? `${x.h}h de jejum` : `${fmt(T)} dias na semana`,
      ...(h != null ? { anel: { pct: Math.min(1, h / x.h), rotulo: horasTexto(h), aria: `${horasTexto(h)} de ${x.h} horas de jejum` } } : {}),
      log: ultimosJejuns(g, c).map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      falta:
        h != null
          ? h >= x.h
            ? `${x.h}h feitas: encerre quando comer`
            : `faltam ${horasTexto(x.h - h)} · termina ${String(terminaAs(g, c.agora || new Date())).replace(/^(\d)/, 'às $1')}`
          : n >= T
            ? 'Semana batida!'
            : `${fmt(T - n)} ${T - n === 1 ? 'dia' : 'dias'} para o alvo da semana`,
    };
  },
  hoje: () => false,
};

/* as etapas do jejum (Zero, Fastic; Gus 25/10): o que costuma acontecer no corpo a partir de cada hora, para a pessoa se guiar.
   São estimativas comuns, que variam de pessoa para pessoa; o texto diz isso e não promete resultado. [hora, nome, o que acontece] */
export const ETAPAS_JEJUM: [number, string, string][] = [
  [0, 'Digestão', 'O corpo usa a energia da última refeição: o açúcar no sangue sobe e depois começa a cair.'],
  [4, 'Açúcar normal', 'A insulina baixa e o corpo passa a usar a reserva de açúcar do fígado.'],
  [12, 'Queima de gordura', 'A reserva de açúcar vai acabando e o corpo passa a usar mais gordura como energia.'],
  [16, 'Cetose', 'O fígado começa a fazer cetonas a partir da gordura. Muita gente sente menos fome aqui.'],
  [24, 'Autofagia', 'As células começam a reciclar partes velhas, a "limpeza" do corpo.'],
  [48, 'Cetose profunda', 'As cetonas sobem mais. Jejum tão longo só com acompanhamento médico.'],
];
/* a etapa de agora (índice) e quando começa a próxima */
export function etapaDoJejum(h: number) {
  let i = 0;
  ETAPAS_JEJUM.forEach(([a], j) => (h >= a ? (i = j) : null));
  const prox = ETAPAS_JEJUM[i + 1];
  return { i, etapa: ETAPAS_JEJUM[i], prox: prox ? { nome: prox[1], falta: prox[0] - h } : null };
}
/* a hora do relógio em que a etapa começa ("19:58", ou "amanhã às 07:58") */
export function horaDaEtapa(on: string, h: number, agora: Date) {
  const d = new Date(Date.parse(on) + h * 36e5),
    hh = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const dias = Math.round((new Date(d.toDateString()).getTime() - new Date(agora.toDateString()).getTime()) / 864e5);
  return dias <= 0 ? hh : dias === 1 ? `amanhã às ${hh}` : `em ${dias} dias, às ${hh}`;
}

/* a Evolução do jejum: os jejuns e a média de horas da semana (livres); a média, o maior jejum e os dias na janela dos últimos 30 */
export function evolucaoJejum(g: Habito, c: Ctx) {
  const H = cfgJejum(g).h,
    L = meus(g, c),
    s0 = inicio('week', c.hoje),
    u0 = somarDias(c.hoje, -29);
  const media = (xs: Entrada[]) => (xs.length ? Math.round((xs.reduce((a, e) => a + num(e.amount), 0) / xs.length) * 10) / 10 : null);
  const S = L.filter(e => e.on_day >= s0),
    U = L.filter(e => e.on_day >= u0);
  return {
    janela: H,
    semana: { n: S.length, media: media(S) },
    ult30: {
      n: U.length,
      media: media(U),
      maior: U.length ? Math.max(...U.map(e => num(e.amount))) : null,
      naJanela: new Set(U.filter(e => num(e.amount) >= H - 0.05).map(e => e.on_day)).size,
    },
  };
}
