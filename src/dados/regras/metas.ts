/* Metas (proposta do Gus, 30/10): uma meta grande ("Morar fora") feita de partes que já existem no app (o objetivo de juntar
   dinheiro, um projeto com etapas, hábitos, uma tarefa) e de marcos que só a meta tem ("visto aprovado"). Cada parte sabe o
   próprio %; o da meta é a média, com peso igual (ou o peso da parte). Sem tela e sem rede. A meta mora em `goals`
   (kind 'meta'), com as partes em `cfg.partes`. */
import { brl, diasEntre } from '@/lib/datas';

import { progresso as progressoGuardar, type Lancamento, type Objetivo } from './guardar';
import type { Entrada, Habito } from './habitos/base';
import type { Conclusao, Conta, Pagamento, Tarefa } from './hoje';
import { progressoDoProjeto } from './projetos';

export type TipoParte = 'objetivo' | 'projeto' | 'habito' | 'tarefa' | 'marco';
/* alvo: o total até a data da meta (km, horas, treinos), nos hábitos; feito: o dia em que o marco foi marcado */
export type Parte = { k: TipoParte; id: string; t?: string; alvo?: number; un?: string; feito?: string | null; peso?: number };
export type CfgMeta = { partes?: Parte[]; porque?: string };

export const ehMeta = (g: { kind: string }) => g.kind === 'meta';
export const partesDe = (m: Habito) => ((m.cfg as CfgMeta | null)?.partes ?? []) as Parte[];

export type Fontes = {
  habitos: Habito[];
  entradas: Entrada[];
  conclusoes: Conclusao[];
  tarefas: Tarefa[];
  objetivos: Objetivo[];
  lancamentos: Lancamento[];
  pagamentos: Pagamento[];
  contas: Conta[];
};

export type LeituraParte = { p: Parte; titulo: string; onde: string; pct: number; texto: string; rota: string | null };

const num = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));

export function lerParte(m: Habito, p: Parte, f: Fontes): LeituraParte | null {
  if (p.k === 'marco') return { p, titulo: p.t ?? 'Marco', onde: 'marco', pct: p.feito ? 1 : 0, texto: p.feito ? 'feito' : 'a fazer', rota: null };
  if (p.k === 'objetivo') {
    const o = f.objetivos.find(x => x.id === p.id);
    if (!o) return null;
    const P = progressoGuardar(o, f.lancamentos, f.pagamentos, f.contas);
    return { p, titulo: o.title, onde: 'Dinheiro', pct: Math.min(1, P.pct), texto: `${brl(P.tem)} de ${brl(P.alvo)}`, rota: `/dinheiro/objetivo/${o.id}` };
  }
  if (p.k === 'tarefa') {
    const t = f.tarefas.find(x => x.id === p.id);
    const feita = f.conclusoes.some(c => c.task_id === p.id);
    if (!t && !feita) return null;
    return { p, titulo: t?.title ?? p.t ?? 'Tarefa', onde: 'Tarefas', pct: feita ? 1 : 0, texto: feita ? 'feita' : 'a fazer', rota: '/tarefas' };
  }
  const g = f.habitos.find(x => x.id === p.id);
  if (!g) return null;
  if (p.k === 'projeto') {
    const P = progressoDoProjeto(g, f.entradas, f.conclusoes);
    return { p, titulo: g.title, onde: 'projeto', pct: P.pct, texto: P.texto, rota: `/projeto/${g.id}` };
  }
  /* o hábito soma o que foi feito desde que a meta começou; o treino conta os dias */
  const desde = m.created_at.slice(0, 10);
  const es = f.entradas.filter(e => e.goal_id === g.id && e.on_day >= desde);
  const conta = g.kind === 'gym' || g.kind === 'habit';
  const soma = es.reduce((s, e) => s + Number(e.amount), 0);
  /* o estudo guarda minutos; a meta fala em horas */
  const feito = conta ? new Set(es.map(e => e.on_day)).size : g.kind === 'study' ? Math.round(soma / 6) / 10 : soma;
  const un = p.un ?? (g.kind === 'gym' ? 'treinos' : g.kind === 'habit' ? 'vezes' : g.kind === 'study' ? 'h' : g.unit || '');
  const alvo = p.alvo ?? 0;
  return {
    p,
    titulo: g.title,
    onde: 'hábito',
    pct: alvo > 0 ? Math.min(1, feito / alvo) : 0,
    texto: alvo > 0 ? `${num(feito)} de ${num(alvo)} ${un}` : `${num(feito)} ${un}`,
    rota: `/habito/${g.id}`,
  };
}

export function progressoDaMeta(m: Habito, f: Fontes) {
  const partes = partesDe(m)
    .map(p => lerParte(m, p, f))
    .filter((x): x is LeituraParte => !!x);
  const peso = partes.reduce((s, x) => s + (x.p.peso ?? 1), 0);
  const pct = peso ? partes.reduce((s, x) => s + x.pct * (x.p.peso ?? 1), 0) / peso : 0;
  /* a parte que mais precisa de você: a mais atrasada que ainda não terminou */
  const foco = partes.filter(x => x.pct < 1).sort((a, b) => a.pct - b.pct)[0] ?? null;
  return { pct, partes, foco };
}

/* os modelos prontos (Gus, 30/10): o nome e as partes que a meta sugere, para a pessoa só ajustar os números */
export const MODELOS: { id: string; titulo: string; partes: string[] }[] = [
  { id: 'fora', titulo: 'Morar fora', partes: ['Juntar dinheiro', 'Documentos', 'Idioma', 'Corpo'] },
  { id: 'casa', titulo: 'Comprar a casa', partes: ['Entrada', 'Documentos', 'Mudança'] },
  { id: 'casamento', titulo: 'Casamento', partes: ['Juntar dinheiro', 'Lista de tarefas', 'Corpo'] },
  { id: 'viagem', titulo: 'Viagem', partes: ['Juntar dinheiro', 'Roteiro', 'Documentos'] },
  { id: 'corrida', titulo: 'Correr 10 km ou maratona', partes: ['Quilômetros', 'Treino', 'Sono'] },
  { id: 'peso', titulo: 'Emagrecer', partes: ['Peso', 'Dieta', 'Treino'] },
  { id: 'estudo', titulo: 'Concurso ou faculdade', partes: ['Horas de estudo', 'Inscrição', 'Simulados'] },
  { id: 'dividas', titulo: 'Sair das dívidas', partes: ['Quitar dívidas', 'Reserva', 'Gastos do mês'] },
];

/* a trilha: as paradas que terminam (marcos, etapas do projeto, o dinheiro a cada 25%) na ordem do caminho */
export type Parada = { titulo: string; feito: boolean; onde: string };
export function trilhaDaMeta(m: Habito, f: Fontes): Parada[] {
  const out: Parada[] = [];
  for (const x of progressoDaMeta(m, f).partes) {
    if (x.p.k === 'objetivo' || x.p.k === 'habito')
      [0.25, 0.5, 0.75, 1].forEach(q => out.push({ titulo: `${x.titulo}: ${Math.round(q * 100)}%`, feito: x.pct >= q, onde: x.onde }));
    else if (x.p.k === 'projeto') {
      const g = f.habitos.find(h => h.id === x.p.id)!;
      progressoDoProjeto(g, f.entradas, f.conclusoes).etapas.forEach(e => out.push({ titulo: e.x.t, feito: !!e.st, onde: x.titulo }));
    } else out.push({ titulo: x.titulo, feito: x.pct >= 1, onde: x.onde });
  }
  /* o que já foi feito vem antes, como num caminho que se percorre */
  return [...out.filter(x => x.feito), ...out.filter(x => !x.feito)];
}

/* a data da meta, falada: "até dez/2027 · faltam 14 meses" (ou dias, no último mês) */
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function quandoDaMeta(due: string | null, hoje: string) {
  if (!due) return null;
  const ate = `até ${MES[Number(due.slice(5, 7)) - 1]}/${due.slice(0, 4)}`;
  const meses = (Number(due.slice(0, 4)) - Number(hoje.slice(0, 4))) * 12 + Number(due.slice(5, 7)) - Number(hoje.slice(5, 7));
  const dias = diasEntre(hoje, due);
  if (dias < 0) return { ate, falta: 'passou da data' };
  return { ate, falta: meses >= 2 ? `faltam ${meses} meses` : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias` };
}
