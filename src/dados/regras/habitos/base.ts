/* Hábitos, sem tela e sem rede (js/goals.js do PWA): a aba fica com o que se repete ou se acompanha (Gus, 20/10). Juntar dinheiro
   e quitar dívida moram em Finanças (guardar.ts) e o projeto com etapas em Tarefas. A tabela continua goals; os registros são
   goal_entries. O progresso é do período (dia, semana ou mês); a primeira semana conta só os dias que restam; a sequência
   conta os períodos seguidos em que bateu, com 2 protetores (um período perdido não zera) e as pausas (não contam nem quebram). */
import { deYmd, diaLocal, diasEntre, hojeStr, somarDias, ymd } from '@/lib/datas';
import type { Compra } from '../compras';
import type { ItemPreco } from '../medidas';
import type { Objetivo } from '../guardar';
import type { Conclusao, Membro, Tarefa } from '../hoje';

export type Periodo = 'day' | 'week' | 'month';
export type Habito = Objetivo & {
  start_value: number | null;
  unit: string | null;
  period: Periodo | string | null;
  task_title: string | null;
  steps: { id: string; t: string }[] | null;
  cfg: Record<string, any> | null;
  sleep: Record<string, any> | null;
  done_at: string | null;
};
export type Entrada = { id: string; goal_id: string; user_id: string; amount: number; note: string | null; on_day: string; created_at: string; info?: Record<string, any> | null };
/* o que os cálculos leem: tudo da casa já carregado */
export type Ctx = {
  eu: string;
  hoje: string;
  entradas: Entrada[];
  conclusoes: (Conclusao & { points?: number | null; private?: boolean | null; minutes?: number | null; on_time?: boolean | null })[];
  idas: Compra[];
  membros: Membro[];
  tarefas: Tarefa[];
  habitos: Habito[];
  /* a hora do aparelho (o sono pede a noite de manhã) */
  agora: Date;
  /* os itens comprados, prontos para comparar preço (a dieta) */
  precos?: ItemPreco[];
};
/* uma linha do histórico do período: quem, quanto, que dia (e a tarefa, quando veio de Tarefas) */
export type Vez = { id?: string; uid: string; v: number; dia: string; em?: string; tarefa?: string; entrada?: boolean };
export type Progresso = {
  cur: number;
  alvo: number;
  pct: number;
  /* textos: o valor ("1,3 L"), de quanto ("2 L hoje") e o que falta ("faltam 700 ml") */
  val: string;
  de: string;
  falta: string;
  log: Vez[];
  periodo?: boolean;
  /* o período do alvo quando ele é da semana ou do mês (o ritmo do "em dia" no anel do Pessoal) */
  per?: 'week' | 'month';
  /* o anel próprio de um pronto (a dieta mostra as refeições de hoje) */
  anel?: { pct: number; rotulo: string; aria: string };
};

export const FORA = ['save', 'debt', 'steps', 'meta', 'rotina'];
export const ehHabito = (g: { kind: string }) => !FORA.includes(g.kind);
/* o que a leitura do banco põe em `dados.habitos`: tudo de `goals` menos os objetivos de Finanças (que vão para `objetivos`); os
   projetos (steps) e as metas vêm junto, e cada tela tira o que não é dela. Sem a meta aqui, ela sumia na primeira releitura.
   O humor (kind 'mood') saiu do app (Gus 14/12/2026, DEC-M-200): os registros antigos ficam no banco, mas o app não os lê mais. */
export const SAIU_DO_APP = ['mood'];
export const vaiEmHabitos = (g: { kind: string }) => g.kind !== 'save' && g.kind !== 'debt' && !SAIU_DO_APP.includes(g.kind);
/* a cópia guardada no aparelho (de antes da DEC-M-200) ainda pode ter o humor: tira os hábitos que saíram e os registros deles */
export function semOQueSaiu<T extends { habitos: { id: string; kind: string }[]; entradas: { goal_id: string }[] }>(d: T): T {
  const sairam = new Set(d.habitos.filter(g => SAIU_DO_APP.includes(g.kind)).map(g => g.id));
  if (!sairam.size) return d;
  return { ...d, habitos: d.habitos.filter(g => !sairam.has(g.id)), entradas: d.entradas.filter(e => !sairam.has(e.goal_id)) };
}
export const GPER: Record<string, [string, string, string]> = {
  day: ['Dia', 'hoje', 'por dia'],
  week: ['Semana', 'nesta semana', 'por semana'],
  month: ['Mês', 'neste mês', 'por mês'],
};
export const GPLU: Record<string, string> = { day: 'dias', week: 'semanas', month: 'meses' };
export const MERCADO = '@mercado';
export const MAX_ATIVOS = 10;

/* números como no Brasil, até 2 casas: 1.234,5 */
export function fmt(n: number | null | undefined) {
  const v = Math.round(Number(n || 0) * 100) / 100,
    [i, d] = Math.abs(v).toFixed(2).replace(/0+$/, '').replace(/\.$/, '').split('.');
  return (v < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
}
/* "6.000,00", "78,5", "12" → número; vazio → null; inválido → NaN (gParse) */
export function lerNumero(v: unknown): number | null {
  let s = String(v ?? '').replace(/R\$|\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) < 1e8 ? Math.round(n * 100) / 100 : NaN;
}
export const num = (n: unknown) => Number(n || 0);
/* o nome comparável de uma tarefa (tkey do PWA): sem acento, minúsculo, sem espaço sobrando */
export const chaveTarefa = (t: string) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
export const mesmaTarefa = (a: string, b: string) => chaveTarefa(a) === chaveTarefa(b);

/* períodos: o começo do dia, da semana (segunda) ou do mês, o próximo e o anterior */
export function inicio(p: string, t: string) {
  if (p === 'day') return t;
  if (p === 'month') return t.slice(0, 8) + '01';
  return somarDias(t, -((deYmd(t).getDay() + 6) % 7));
}
export const proximo = (p: string, s: string) =>
  p === 'day' ? somarDias(s, 1) : p === 'month' ? ymd(new Date(deYmd(s).getFullYear(), deYmd(s).getMonth() + 1, 1)) : somarDias(s, 7);
export const anterior = (p: string, s: string) =>
  p === 'day' ? somarDias(s, -1) : p === 'month' ? ymd(new Date(deYmd(s).getFullYear(), deYmd(s).getMonth() - 1, 1)) : somarDias(s, -7);

export const quemPode = (g: Habito, membros: Membro[]) =>
  g.private || g.contrib === 'me' ? [g.created_by] : g.contrib === 'all' ? membros.map(m => m.user_id) : [g.created_by, ...(g.contributors ?? [])];
export const podeMarcar = (g: Habito, c: Ctx) => g.status !== 'done' && quemPode(g, c.membros).includes(c.eu);
export const dono = (g: Habito, c: Ctx) => g.created_by === c.eu;
export const entradasDe = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id);
export const unidade = (g: Habito) => (g.kind === 'tasks' ? (g.unit === 'pts' ? 'pts' : 'tarefas') : g.kind === 'habit' ? (num(g.target) === 1 ? 'vez' : 'vezes') : g.unit || '');
/* o dia em que nasceu, no fuso do aparelho (goalBorn) */
export const nasceu = (g: Habito, hoje: string) => {
  const s = String(g.created_at || '');
  return !s ? hoje : s.length > 10 ? diaLocal(s) : s;
};
const depois = (g: Habito, em?: string | null) => !g.created_at || !em || new Date(em) >= new Date(g.created_at);

/* o que conta num período para hábito e tarefas: as conclusões de quem pode avançar e o que foi marcado no hábito, depois de criar */
const listaDeTarefas = (g: Habito) => (g.kind === 'tasks' && Array.isArray(g.steps) && g.steps.length ? g.steps.map(x => x.t) : null);
export { listaDeTarefas };
export function logDoPeriodo(g: Habito, de: string, ate: string, c: Ctx): Vez[] {
  const quem = new Set(quemPode(g, c.membros)),
    log: Vez[] = [];
  if (g.task_title === MERCADO)
    c.idas
      .filter(p => p.created_by && quem.has(p.created_by) && depois(g, p.created_at))
      .forEach(p => {
        if (p.purchased_on >= de && p.purchased_on < ate) log.push({ uid: p.created_by!, v: 1, dia: p.purchased_on, tarefa: 'Ida ao mercado' });
      });
  else if (g.kind === 'tasks' || g.task_title) {
    const lista = listaDeTarefas(g);
    c.conclusoes
      .filter(
        x =>
          quem.has(x.user_id) && depois(g, x.completed_at) && (g.task_title ? mesmaTarefa(x.title, g.task_title) : lista ? lista.some(t => mesmaTarefa(x.title, t)) : !x.private),
      )
      .forEach(x => {
        const d = diaLocal(x.completed_at);
        if (d >= de && d < ate) log.push({ uid: x.user_id, v: g.kind === 'tasks' && g.unit === 'pts' ? num(x.points) : 1, dia: d, tarefa: x.title });
      });
  }
  if (g.kind === 'habit')
    entradasDe(g, c).forEach(e => {
      if (e.on_day >= de && e.on_day < ate) log.push({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, entrada: true });
    });
  return log;
}

/* pausas: cfg.pauses = [[de, até | null]]; o período dentro de uma pausa não conta nem quebra */
export const pausas = (g: Habito): [string, string | null][] => (Array.isArray(g.cfg?.pauses) ? g.cfg!.pauses : []);
const emPausa = (g: Habito, a: string, b: string, hoje: string) => pausas(g).some(([f, t]) => f < b && (t || hoje) >= a);
/* a pausa com data que já acabou não esconde, mesmo antes de alguém gravar a volta */
export const pausadoAgora = (g: Habito, hoje: string) => g.status === 'paused' && !(l => l?.[1] && l[1] < hoje)(pausas(g).at(-1));
export const pausaAte = (g: Habito) => pausas(g).at(-1)?.[1] ?? null;
/* pausar n dias (0 = sem data) ou retomar (n == null): o cfg e o status novos */
export function pausar(g: Habito, n: number | null, hoje: string) {
  const ps = pausas(g).slice(-7);
  if (n == null) {
    const ult = ps.at(-1);
    const novas = ult && (!ult[1] || ult[1] >= hoje) ? (ult[0] >= hoje ? ps.slice(0, -1) : [...ps.slice(0, -1), [ult[0], somarDias(hoje, -1)]]) : ps;
    return { status: 'active', cfg: { ...(g.cfg || {}), pauses: novas } };
  }
  return { status: 'paused', cfg: { ...(g.cfg || {}), pauses: [...ps, [hoje, n > 0 ? somarDias(hoje, n - 1) : null]] } };
}

/* a primeira semana justa: no período em que nasceu, o alvo conta só os dias que restam (goalFairT) */
export function alvoJusto(g: Habito, T: number, per: string, hoje: string) {
  if (per === 'day' || !(T > 0)) return T;
  const de = inicio(per, hoje),
    n = nasceu(g, hoje);
  if (n <= de) return T;
  const fim = proximo(per, de),
    todos = diasEntre(de, fim),
    resto = diasEntre(n, fim);
  return resto >= todos ? T : Math.max(1, Math.min(T, Math.ceil((T * resto) / todos)));
}

/* sequência: períodos seguidos (antes do atual) em que bateu; prot = protetores usados nos últimos 30 dias (goalStreakInfo) */
export const PROTETORES = 2;
export function sequencia(g: Habito, c: Ctx) {
  const per = g.period || 'week',
    n0 = nasceu(g, c.hoje),
    usados: string[] = [];
  let s = anterior(per, inicio(per, c.hoje)),
    n = 0,
    k = 0;
  while (k++ < 120 && n < 52 && proximo(per, s) > n0) {
    const e = proximo(per, s);
    const pausa = emPausa(g, s, e, c.hoje);
    if (!pausa && logDoPeriodo(g, s, e, c).reduce((a, r) => a + r.v, 0) < num(g.target)) {
      if (s < n0) break;
      if (usados.filter(d => diasEntre(s, d) < 30).length >= PROTETORES) break;
      usados.push(s);
    } else if (!pausa) n++;
    s = anterior(per, s);
  }
  if (!n) return { n: 0, prot: 0 };
  return { n, prot: usados.filter(d => diasEntre(d, c.hoje) < 30).length };
}

export const somaPorPessoa = (log: Vez[]) => {
  const m: Record<string, number> = {};
  log.forEach(r => {
    if (r.uid) m[r.uid] = (m[r.uid] || 0) + r.v;
  });
  return Object.entries(m)
    .map(([uid, v]) => ({ uid, v }))
    .filter(r => r.v)
    .sort((a, b) => b.v - a.v);
};
export const hojeDe = (c: Ctx) => c.hoje || hojeStr();

/* o registro do dia de uma pessoa (os prontos guardam um por dia: kitDay) */
export const doDia = (g: Habito, c: Ctx, dia = c.hoje, uid = c.eu) => c.entradas.find(e => e.goal_id === g.id && e.user_id === uid && e.on_day === dia);
export const cfgDe = <T extends Record<string, any>>(g: Habito, padrao: T): T => ({ ...padrao, ...(g.cfg || {}) });
/* média por dia de um período: só os dias com registro (kitAvgDay) */
export function mediaPorDia(g: Habito, c: Ctx, a: string, b: string) {
  const v = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= a && e.on_day < b && num(e.amount) > 0).map(e => num(e.amount));
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
}
/* os minutos de um "HH:MM" (hm2m) e o contrário */
export const hm = (s: string | null | undefined) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''));
  return m ? +m[1] * 60 + +m[2] : null;
};
export const deMin = (n: number) => {
  n = ((Math.round(n) % 1440) + 1440) % 1440;
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
};
/* 7.5 → "7h30" */
export const duracao = (h: number) => {
  const m = Math.round(num(h) * 60);
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
};

/* 3 vezes por semana = a cada 2 dias (a tarefa que o hábito cria em Tarefas) */
export const cadaQuantosDias = (n: number, per: string | null) => (per === 'day' ? 1 : Math.max(1, Math.floor((per === 'month' ? 30 : 7) / Math.max(1, n))));
/* os nomes das tarefas que o hábito pôs em Tarefas: as que ele criou (cfg.mk, certas) e as dos prontos com dias marcados */
/* o terceiro: os dias da semana da agenda (a tarefa semanal num desses dias é do hábito, mesmo com o mesmo nome feito antes) */
export function nomesDasTarefas(g: Habito): [string, boolean, number[]?][] {
  const c = g.cfg || {},
    out: [string, boolean, number[]?][] = ((c.mk as string[]) || []).map(t => [t, true]),
    wd = (x: { wd?: number[] }) => (x?.wd || []).length;
  if (g.kind === 'gym') ((c.plan as { n: string; wd?: number[] }[]) || []).filter(wd).forEach(p => out.push([/^treino/i.test(p.n) ? p.n : `Treino de ${p.n.charAt(0).toLowerCase()}${p.n.slice(1)}`, false, p.wd]));
  if (g.kind === 'run' && wd(c)) out.push(['Correr', false, c.wd as number[]]);
  if (g.kind === 'fight' && wd(c)) out.push([g.title, false, c.wd as number[]]);
  if (g.kind === 'study') {
    if (c.mode === 'cycle') out.push(['Ciclo de estudos', false, [0, 1, 2, 3, 4, 5, 6]]);
    else {
      ((c.subj as { n: string; wd?: number[] }[]) || []).forEach(x => x.wd && out.push([`Estudar ${x.n}`, false, x.wd]));
      if (((c.subj as { wd?: number[] }[]) || []).some(x => !x.wd)) out.push(['Estudar', false], ['Estudar para a prova', false]);
    }
  }
  return out;
}
/* as tarefas abertas que o hábito pôs em Tarefas e saem junto com ele: fica a que já existia antes, a que outro hábito usa e a de outra pessoa */
export function tarefasDoHabito(g: Habito, c: Ctx) {
  const ms = (s?: string | null) => Date.parse(s || '') || 0,
    at = g.created_at || '';
  /* só os seus outros hábitos: o de outra pessoa não pôs tarefa sua em Tarefas */
  const outros = new Set(c.habitos.filter(y => y.id !== g.id && y.created_by === c.eu).flatMap(y => nomesDasTarefas(y).map(([t]) => chaveTarefa(t))));
  const antes = (t: string) =>
    c.tarefas.some(x => mesmaTarefa(x.title, t) && ms((x as { created_at?: string }).created_at) < ms(at) - 120000) ||
    c.conclusoes.some(x => mesmaTarefa(x.title, t) && ms(x.completed_at) < ms(at));
  const nomes = nomesDasTarefas(g).filter(([t]) => t && !outros.has(chaveTarefa(t)));
  /* a da agenda (semanal, num dia dela) é do hábito sempre: quem exclui e refaz do zero (a usuária, 02/11) tinha as tarefas do
     hábito velho, que pareciam "de antes" e ficavam no Hoje */
  const daAgenda = (t: Tarefa, wd?: number[]) => !!wd && t.recurrence_days === 7 && wd.includes(deYmd(t.due_date).getDay());
  return c.tarefas.filter(
    t => t.status === 'open' && t.created_by === c.eu && nomes.some(([n, certa, wd]) => mesmaTarefa(n, t.title) && (certa || daAgenda(t, wd) || !antes(n))),
  );
}
