/* Planos Grátis, Plus e Max (js/assinatura.js do PWA), sem tela. O plano é da pessoa (user_plans); sem linha é Grátis. O Max vale
   para a casa toda. Os limites contam o que está ativo e foi criado por você, e só valem com a chave do admin ligada
   (app_config.flags.planos): desligada, tudo segue liberado. O que a pessoa já criou nunca some; no limite, só não cria mais. */
import type { Plano } from '../dados';
import { mesChave } from '@/lib/datas';

export type Nivel = 'free' | 'plus' | 'max';
export const PLAN_NAME: Record<Nivel, string> = { free: 'Grátis', plus: 'Plus', max: 'Max' };
export const PLAN_MONEY = { plus: { mes: 12.9, ano: 99 }, max: { mes: 22.9, ano: 179 } };
export const PLAN_PITCH = { plus: 'Mais espaço e todos os gráficos', max: 'Sem limites, para a casa toda' };
export const PLAN_TRIAL = 7;
/* o Grátis vê o mês atual e os 3 de antes (histórico de compras, meses de Dinheiro); o dado continua guardado */
export const PLAN_HIST_MESES = 3;
/* [chave, nome no plural, singular, Grátis, Plus] (Max: sem limite) */
export const PLAN_LIMITS: [string, string, string, number, number][] = [
  ['tasks', 'tarefas ativas', 'tarefa', 10, 50],
  ['bills', 'contas que se repetem', 'conta', 5, 20],
  ['notes', 'anotações', 'anotação', 5, 50],
  ['goals', 'hábitos ativos (contando projetos e guardar)', 'hábito', 1, 5],
  ['others', 'outras listas de compras', 'lista', 0, 3],
  ['gastos', 'gastos por mês', 'gasto', 15, 150],
  ['events', 'compromissos ativos', 'compromisso', 5, 30],
];
export const PLAN_FAQ: [string, string][] = [
  ['Como funcionam os 7 dias grátis?', 'Você usa tudo do plano por 7 dias sem pagar. A cobrança só vem no 8º dia, e cancelando antes nada é cobrado. Avisamos 2 dias antes.'],
  ['O que acontece com o que eu já tenho?', 'Nada some. No Grátis, você continua vendo, marcando e pagando tudo; só não cria além do limite.'],
  ['Como cancelo?', 'Onde você assinou: na loja, pela loja; no site, em Homya Plus no seu perfil. O plano vale até o fim do período pago.'],
  ['Vale no celular e no site?', 'Sim. O plano fica no seu cadastro: entre no site, no Android ou no iPhone e ele vem junto, pelo mesmo preço.'],
];
export const economiaDoAnual = () => Math.round((1 - PLAN_MONEY.plus.ano / (PLAN_MONEY.plus.mes * 12)) * 100);

export const planosLigados = (flags: Record<string, unknown> | null | undefined) => flags?.planos === true;
export const planoAtivo = (p: Plano | null | undefined, agora = new Date()) => !!p && (!!p.lifetime || !p.until || new Date(p.until) > agora);
/* o plano que vale agora: o seu, ou o Max de quem mora com você */
export function planoDe(eu: string, planos: Plano[] | null, membros: { user_id: string }[]): Nivel {
  const rows = (planos || []).filter(p => planoAtivo(p));
  if (rows.some(p => p.tier === 'max' && (p.user_id === eu || membros.some(m => m.user_id === p.user_id)))) return 'max';
  if (rows.some(p => p.user_id === eu && p.tier === 'plus')) return 'plus';
  return 'free';
}
export const meuPlano = (eu: string, planos: Plano[] | null) => (planos || []).find(p => p.user_id === eu && planoAtivo(p)) || null;
export function limite(k: string, ligado: boolean, nivel: Nivel) {
  if (!ligado) return Infinity;
  const L = PLAN_LIMITS.find(x => x[0] === k);
  return !L || nivel === 'max' ? Infinity : nivel === 'plus' ? L[4] : L[3];
}
/* quanto você já usou de cada limite, com o que o app carregou */
export function usado(
  k: string,
  eu: string,
  d: {
    tarefas: { created_by?: string | null; status: string }[];
    contas: { created_by?: string | null; active: boolean; recurring: boolean }[];
    habitos: { created_by: string | null; status: string }[];
    objetivos: { created_by: string | null; status: string }[];
    outros: { created_by: string | null; done: boolean; list: string }[];
    gastos: { user_id: string; day: string }[];
    compromissos: { created_by?: string | null; on_day: string; end_day?: string | null; yearly?: boolean | null }[];
  },
  hoje: string,
) {
  const mk = mesChave().slice(0, 7);
  if (k === 'tasks') return d.tarefas.filter(t => t.created_by === eu && t.status !== 'done').length;
  if (k === 'bills') return d.contas.filter(b => b.created_by === eu && b.active !== false && b.recurring !== false).length;
  if (k === 'goals') return [...d.habitos, ...d.objetivos].filter(g => g.created_by === eu && g.status === 'active').length;
  if (k === 'others') return new Set(d.outros.filter(o => o.created_by === eu && !o.done).map(o => o.list)).size;
  if (k === 'gastos') return d.gastos.filter(x => x.user_id === eu && String(x.day).slice(0, 7) === mk).length;
  if (k === 'events') return d.compromissos.filter(e => e.created_by === eu && (e.yearly || (e.end_day || e.on_day) >= hoje)).length;
  return 0;
}
