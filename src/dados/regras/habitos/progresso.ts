/* O progresso de cada hábito (goalProgress) e o bloco Desempenho (perfHtml): o mesmo para todos os tipos. Os prontos do Homya
   (água, humor, corrida…) entram pelo registro KIT, cada um no seu arquivo; os comuns (hábito, tarefas, contar, peso) ficam aqui. */
import { curto, diasEntre, deYmd, nomeMes } from '@/lib/datas';
import {
  GPER,
  ehHabito,
  quemPode,
  alvoJusto,
  anterior,
  entradasDe,
  fmt,
  inicio,
  logDoPeriodo,
  nasceu,
  num,
  podeMarcar,
  proximo,
  unidade,
  type Ctx,
  type Habito,
  type Progresso,
  type Vez,
} from './base';

/* o que cada pronto do Homya sabe fazer sem tela */
export type Kit = {
  prog: (g: Habito, c: Ctx) => Progresso;
  /* pede algo hoje (aparece em "Hoje" na aba e no Hoje do app) */
  hoje?: (g: Habito, c: Ctx) => boolean;
  /* o bloco Desempenho (e o Seu mês) */
  perf?: (g: Habito, c: Ctx) => PerfOpts;
};
export const KIT: Record<string, Kit> = {};
export const ehKit = (g: Habito) => !!KIT[g.kind];

export function progresso(g: Habito, c: Ctx): Progresso {
  const T = num(g.target),
    k = g.kind;
  if (KIT[k]) return KIT[k].prog(g, c);
  if (k === 'habit' || k === 'tasks') {
    const per = g.period || 'week',
      de = inicio(per, c.hoje),
      ate = proximo(per, de),
      log = logDoPeriodo(g, de, ate, c),
      cur = log.reduce((a, r) => a + r.v, 0);
    const A = alvoJusto(g, T, per, c.hoje),
      resta = Math.max(0, A - cur),
      dl = diasEntre(c.hoje, ate);
    return {
      cur,
      alvo: A,
      pct: A > 0 ? cur / A : 0,
      val: fmt(cur),
      de: `${fmt(A)} ${GPER[per][1]}`,
      log,
      periodo: true,
      per: per === 'week' || per === 'month' ? per : undefined,
      falta:
        resta <= 0
          ? 'feito!'
          : per === 'day'
            ? `falta${resta === 1 ? '' : 'm'} ${fmt(resta)} hoje`
            : `falta${resta === 1 ? '' : 'm'} ${fmt(resta)} ${dl <= 1 ? 'até hoje' : `em ${dl} dias`}`,
    };
  }
  const ord = (a: Vez, b: Vez) => b.dia.localeCompare(a.dia) || String(b.em).localeCompare(String(a.em));
  const vezes = entradasDe(g, c)
    .map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true }))
    .sort(ord);
  if (k === 'count') {
    const cur = num(g.start_value) + vezes.reduce((a, r) => a + r.v, 0),
      u = unidade(g);
    /* sem alvo (nascido de uma meta): só a soma, com a unidade */
    if (!(T > 0)) return { cur, alvo: 0, pct: 0, val: fmt(cur) + (u ? ' ' + u : ''), de: '', log: vezes, falta: '' };
    return { cur, alvo: T, pct: T > 0 ? cur / T : 0, val: fmt(cur), de: `${fmt(T)}${u ? ' ' + u : ''}`, log: vezes, falta: cur >= T ? 'batido!' : `faltam ${fmt(T - cur)}` };
  }
  if (k === 'number') {
    /* o início é o número de quando criou; sem ele (nascido de uma meta), o primeiro anotado. Sem alvo, só o número e quanto mudou */
    const u = unidade(g),
      com = (v: number) => fmt(v) + (u ? ' ' + u : ''),
      st = g.start_value != null ? num(g.start_value) : vezes.length ? vezes[vezes.length - 1].v : null;
    if (st == null) return { cur: 0, alvo: T, pct: 0, val: '—', de: g.target != null ? com(T) : '', log: vezes, falta: 'anote o primeiro número' };
    const cur = vezes.length ? vezes[0].v : st,
      mudou = Math.round((cur - st) * 10) / 10;
    if (g.target == null)
      return { cur, alvo: 0, pct: 0, val: com(cur), de: '', log: vezes, falta: mudou ? `${mudou > 0 ? '+' : '−'}${com(Math.abs(mudou))} desde o início` : '' };
    const vao = T - st,
      pct = vao === 0 ? 1 : (cur - st) / vao,
      chegou = vao >= 0 ? cur >= T : cur <= T;
    return {
      cur,
      alvo: T,
      pct,
      val: com(cur),
      de: com(T),
      log: vezes,
      falta: chegou ? 'chegou!' : `faltam ${com(Math.abs(T - cur))}`,
    };
  }
  return { cur: 0, alvo: T, pct: 0, val: '0', de: '', falta: '', log: [] };
}

/* hábito que falta no período, ou o pronto que pede algo hoje (goalForToday) */
export const pedeHoje = (g: Habito, c: Ctx) => g.status === 'active' && podeMarcar(g, c) && ((g.kind === 'habit' && progresso(g, c).pct < 1) || !!KIT[g.kind]?.hoje?.(g, c));
/* no alvo (o anel Hábitos do Eu): bateu o alvo do período, ou não tem alvo em número e hoje não pede nada (o humor marcado).
   O estudo em 0 de 2h não está no alvo, mesmo sem "pedir" no Hoje */
export function noAlvo(g: Habito, c: Ctx) {
  const P = progresso(g, c);
  return P.pct >= 1 || (!(P.alvo > 0) && !pedeHoje(g, c));
}

/* em dia (o anel Hábitos do Pessoal, Gus 04/11): no alvo, ou no ritmo para bater o alvo da semana ou do mês até o fim dele.
   O ritmo conta os dias que já passaram, sem hoje (hoje ainda dá tempo): na segunda tudo começa em dia, e na quarta a corrida de
   10 km na semana está em dia com 2,9 km. Antes contava só o que já tinha batido, e quem estava adiantado via "0 de 1". */
export function emDia(g: Habito, c: Ctx) {
  if (noAlvo(g, c)) return true;
  const P = progresso(g, c);
  if (!P.per || !(P.alvo > 0)) return false;
  const de = inicio(P.per, c.hoje),
    total = diasEntre(de, proximo(P.per, de)),
    passados = diasEntre(de, c.hoje);
  return P.cur >= (P.alvo * passados) / total;
}

/* ordem: o que falta no período, o mais perto de bater, o prazo mais próximo (goalsForHome) */
export function ordemDeHoje(gs: Habito[], c: Ctx) {
  const nota = (g: Habito) => {
    const P = progresso(g, c);
    return ((g.kind === 'habit' && P.pct < 1) || pedeHoje(g, c) ? 0 : P.pct >= 1 ? 3 : 1) * 10 + (1 - Math.min(1, P.pct)) * 5 + (g.due ? diasEntre(c.hoje, g.due) / 1000 : 2);
  };
  return gs
    .map(g => [g, nota(g)] as const)
    .sort((a, b) => a[1] - b[1])
    .map(x => x[0]);
}

/* ---------- Desempenho ----------
   Período (7 dias, 8 semanas ou 6 meses), três números (média, melhor e constância) e as barras com o alvo e a média. */
export type Faixa = 'd' | 'w' | 'm';
export const FAIXAS: Record<Faixa, string> = { d: '7 dias', w: '8 semanas', m: '6 meses' };
export type PerfOpts = {
  val: (de: string, ate: string) => number;
  fmt: (v: number) => string;
  /* o nome do gráfico ("Páginas por período") e o número curto do eixo */
  rotulo?: string;
  cfmt?: (v: number) => string;
  /* barras empilhadas (estudo: o tempo de cada matéria) */
  partes?: (de: string, ate: string) => { v: number; cor: number }[];
  legenda?: [string, number][];
  alvo?: { day?: number; week?: number; month?: number };
  /* cada barra já é uma média (humor, água por dia) */
  media?: boolean;
  faixas?: Faixa[];
  padrao?: Faixa;
  nasceu: string;
};
const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export function desempenho(o: PerfOpts, faixa: Faixa | undefined, hoje: string) {
  const fx = o.faixas || ['d', 'w', 'm'],
    rg = faixa && fx.includes(faixa) ? faixa : o.padrao || fx[0],
    per = rg === 'w' ? 'week' : rg === 'm' ? 'month' : 'day',
    n = rg === 'w' ? 8 : rg === 'm' ? 6 : 7;
  let s = inicio(per, hoje);
  const ps: string[] = [];
  for (let i = 0; i < n; i++) {
    ps.unshift(s);
    s = anterior(per, s);
  }
  const data = ps.map(x => o.val(x, proximo(per, x))),
    vivo = ps.map(x => proximo(per, x) > o.nasceu);
  if (!data.some(v => v > 0)) return null;
  const alvo = (o.alvo as Record<string, number | undefined> | undefined)?.[per] || 0;
  const nome = per === 'day' ? ['dia', 'dias'] : per === 'week' ? ['semana', 'semanas'] : ['mês', 'meses'];
  const lv = data.filter((_, i) => vivo[i]),
    conta = o.media ? lv.filter(v => v > 0) : lv,
    media = conta.length ? conta.reduce((a, v) => a + v, 0) / conta.length : 0;
  const bi = data.reduce((b, v, i) => (v > data[b] ? i : b), 0);
  const noAlvo = lv.filter(v => (alvo ? v >= alvo : v > 0)).length;
  let b0 = ps[0];
  for (let i = 0; i < n; i++) b0 = anterior(per, b0);
  const soma = data.reduce((a, v) => a + v, 0),
    antes = b0 >= inicio(per, o.nasceu) ? o.val(b0, ps[0]) : 0;
  const mudou = !o.media && antes > 0 ? Math.round(((soma - antes) / antes) * 100) : null;
  const rot = (x: string) => (per === 'day' ? WD[deYmd(x).getDay()] : per === 'week' ? `${deYmd(x).getDate()}/${deYmd(x).getMonth() + 1}` : nomeMes(x).slice(0, 3));
  const quando = (x: string) => (per === 'month' ? nomeMes(x) : `${per === 'week' ? 'sem. ' : ''}${curto(x)}`);
  return {
    faixa: rg,
    faixas: fx,
    alvo,
    media,
    barras: ps.map((x, i) => ({
      rotulo: rot(x),
      v: data[i],
      dica: `${per === 'week' ? 'Semana de ' : ''}${per === 'month' ? nomeMes(x) : curto(x)}: ${o.fmt(data[i])}`,
      ...(o.partes ? { partes: o.partes(x, proximo(per, x)) } : {}),
    })),
    numeros: [
      { v: o.fmt(media), rotulo: `média por ${nome[0]}`, sub: mudou == null ? '' : mudou === 0 ? 'igual a antes' : `${mudou > 0 ? '▲' : '▼'} ${Math.abs(mudou)}%` },
      { v: o.fmt(data[bi]), rotulo: 'melhor', sub: quando(ps[bi]) },
      { v: `${noAlvo} de ${lv.length}`, rotulo: alvo ? 'no alvo' : `${nome[1]} com registro`, sub: lv.length ? `${Math.round((noAlvo / lv.length) * 100)}%` : '' },
    ],
  };
}
export type Desempenho = NonNullable<ReturnType<typeof desempenho>>;

/* o Desempenho dos hábitos comuns (goalTrendHtml): hábito e tarefas por período; contar por semana; peso, os últimos valores */
/* as opções do Desempenho de qualquer hábito: a do pronto, ou a comum */
export const perfDe = (g: Habito, c: Ctx): PerfOpts | null => KIT[g.kind]?.perf?.(g, c) ?? perfComum(g, c);
export function perfComum(g: Habito, c: Ctx): PerfOpts | null {
  const n = nasceu(g, c.hoje);
  if (g.kind === 'habit' || g.kind === 'tasks') {
    const per = g.period || 'week',
      T = num(g.target),
      sem = per === 'day' ? T * 7 : per === 'week' ? T : (T * 7) / 30;
    return {
      nasceu: n,
      faixas: per === 'day' ? ['d', 'w', 'm'] : ['w', 'm'],
      padrao: per === 'month' ? 'm' : undefined,
      fmt: v => fmt(Math.round(v * 10) / 10),
      alvo: { day: per === 'day' ? T : 0, week: per === 'month' ? 0 : Math.round(sem * 10) / 10, month: per === 'month' ? T : Math.round((sem * 30) / 7) },
      val: (a, b) => logDoPeriodo(g, a, b, c).reduce((x, r) => x + r.v, 0),
    };
  }
  if (g.kind === 'count') {
    const log = progresso(g, c).log;
    return {
      nasceu: n,
      faixas: ['w', 'm'],
      fmt: v => fmt(Math.round(v * 10) / 10),
      val: (a, b) =>
        Math.max(
          0,
          log.filter(r => r.dia >= a && r.dia < b).reduce((x, r) => x + r.v, 0),
        ),
    };
  }
  return null;
}

/* ---------- a aba: o que a pessoa vê ---------- */
export const vistos = (c: Ctx) => c.habitos.filter(g => ehHabito(g) && (!g.private || g.created_by === c.eu));
/* os ativos em que você participa (os anéis), na ordem de criação: o novo entra no fim e não tira ninguém do lugar */
export const meusAtivos = (c: Ctx) =>
  vistos(c)
    .filter(g => g.status === 'active' && (g.created_by === c.eu || quemPode(g, c.membros).includes(c.eu)))
    .sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
/* a aba Eu: os anéis, "Hoje" (pede algo hoje), o resto em andamento, os pausados e os conquistados */
export function aba(c: Ctx) {
  const todos = vistos(c),
    meus = meusAtivos(c),
    hoje = meus.filter(g => pedeHoje(g, c));
  return {
    aneis: meus,
    hoje: ordemDeHoje(hoje, c),
    resto: todos.filter(g => g.status === 'active' && !hoje.includes(g)),
    pausados: todos.filter(g => g.status === 'paused'),
    conquistados: todos.filter(g => g.status === 'done'),
  };
}
/* o rótulo embaixo do anel: a unidade inteira ("1,3 de 2 L", "1 de 3 treinos"), "feito", ou a porcentagem quando as unidades diferem */
export function rotuloDoAnel(g: Habito, P: Progresso) {
  const n = (t: string) => (String(t ?? '').match(/-?[\d.]+(,\d+)?/) || [''])[0],
    u = (t: string) =>
      String(t ?? '')
        .replace(/^[^\d-]*-?[\d.]+(,\d+)?\s*/, '')
        .split(' ')[0];
  const pct = P.anel ? P.anel.pct : P.pct,
    feito = pct >= 1,
    ua = u(P.val),
    ub = u(P.de),
    a = !ua || !ub || ua === ub ? n(P.val) : '',
    b = n(P.de);
  const rot = feito
    ? 'feito'
    : P.anel
      ? P.anel.rotulo
      : a && b && !/R\$/.test(P.val)
        ? `${a} de ${b}${ub && ub.length <= 3 && ub !== 'hoje' ? ` ${ub}` : ''}`
        : `${Math.round(Math.max(0, Math.min(1, P.pct)) * 100)}%`;
  const per = feito || !P.periodo ? '' : ({ week: 'na semana', month: 'no mês' } as Record<string, string>)[String(g.period)] || '';
  const aria = `${g.title}: ${feito ? 'feito' : P.anel ? P.anel.aria : `${P.val}${P.de ? ` de ${P.de}` : ''}`}`;
  return { pct, feito, rot, per, aria };
}
