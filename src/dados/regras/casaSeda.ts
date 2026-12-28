/* A Casa na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022; mockup v19 aprovado): a aba mostra só a semana da casa, de segunda a
   domingo. Sem tela e sem rede: o cartão "A casa na semana", a agenda da semana (filtrada por morador nas abas sublinhadas), a linha de
   cada cômodo e as sugestões do campo da IA. Testado em __tests__/casa-seda.test.ts. */
import { brl, diaLocal, somarDias } from '@/lib/datas';
import { comodosDaFeita, comodosDaTarefa, ehBloco, inicioDaSemana, resumoDoComodo, type CtxCasa, type TarefaCasa } from './casa';
import type { TomSeda } from './hojeSeda';

/* quem a aba mostra: a casa toda ou um morador */
export type QuemNaCasa = 'todos' | string;

/* "Ana Paula" → "AP": o círculo do morador */
export const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]!.toUpperCase())
    .join('') || '?';

const daCasa = (t: TarefaCasa) => !t.private && t.status === 'open';
/* 'sem': as tarefas sem dono (o filtro "Sem dono" das Próximas, redesenho de 10/12/2026) */
const doMorador = (quem: QuemNaCasa, u: string | null | undefined) => quem === 'todos' || (quem === 'sem' ? !u : u === quem);

/* as tarefas da casa que vencem até domingo (as atrasadas primeiro), sem as de dentro de um bloco (o bloco aparece no lugar delas) */
export function tarefasDaSemana(c: CtxCasa, quem: QuemNaCasa = 'todos'): TarefaCasa[] {
  const fim = somarDias(inicioDaSemana(c.hoje), 7);
  return c.tarefas
    .filter(t => daCasa(t) && t.due_date < fim && !ehBloco(t, c.tarefas) && doMorador(quem, t.assigned_to))
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || (a.due_time ?? '99').localeCompare(b.due_time ?? '99') || a.title.localeCompare(b.title));
}

export type CartaoDaSemana = {
  /* "40% feito": a parte da semana já feita (ou null sem nada a medir). Antes era "em dia" (o que não atrasou), e a semana sem nada
     feito aparecia "100% em dia" (Marcel 07/12: "por que está 100% se eu não concluí as coisas de hoje?") */
  feito: number | null;
  feitas: number;
  total: number;
  atrasadas: number;
  pilula: { tom: TomSeda; texto: string } | null;
  hoje: { feitas: number; total: number };
  /* quem mais fez na semana (só com a casa toda e com mais de um morador) */
  quemMais: { u: string; n: number } | null;
};

/* o cartão do alto: o que foi feito na semana e o que falta até domingo, do morador escolhido ou da casa */
export function cartaoDaSemana(c: CtxCasa, quem: QuemNaCasa = 'todos'): CartaoDaSemana {
  const ws = inicioDaSemana(c.hoje),
    fim = somarDias(ws, 7);
  const feitasDaSemana = c.conclusoes.filter(x => !x.private && doMorador(quem, x.user_id) && diaLocal(x.completed_at) >= ws && diaLocal(x.completed_at) < fim);
  const abertas = tarefasDaSemana(c, quem);
  const atrasadas = abertas.filter(t => t.due_date < c.hoje).length;
  const feitas = feitasDaSemana.length,
    total = feitas + abertas.length;
  const hojeFeitas = feitasDaSemana.filter(x => diaLocal(x.completed_at) === c.hoje).length;
  const hojeAbertas = abertas.filter(t => t.due_date <= c.hoje).length;
  const conta: Record<string, number> = {};
  for (const x of feitasDaSemana) conta[x.user_id] = (conta[x.user_id] || 0) + 1;
  const topo = Object.entries(conta)
    .filter(([u]) => c.membros.some(m => m.user_id === u))
    .sort((a, b) => b[1] - a[1])[0];
  return {
    feito: total ? feitas / total : null,
    feitas,
    total,
    atrasadas,
    pilula: atrasadas ? { tom: 'erro', texto: atrasadas === 1 ? '1 atrasada' : `${atrasadas} atrasadas` } : total && !abertas.length ? { tom: 'ok', texto: 'tudo feito' } : null,
    hoje: { feitas: hojeFeitas, total: hojeFeitas + hojeAbertas },
    quemMais: quem === 'todos' && c.membros.length > 1 && topo ? { u: topo[0], n: topo[1] } : null,
  };
}

/* a linha do cômodo: quanto está em dia (a barra), o texto curto e a cor só no que pede ação */
/* a mesma medida do cartão da Casa, só do cômodo (Gus 13/12/2026, escolha A do pente fino: "em dia" é uma conta só em todo lugar):
   as tarefas do cômodo feitas nesta semana, de quantas a semana tem. Sem tarefa da casa aberta no cômodo, não há o que medir (null) */
export function semanaDoComodo(c: CtxCasa, id: string): { p: number; feitas: number; total: number } | null {
  if (!c.tarefas.some(t => daCasa(t) && comodosDaTarefa(t).includes(id))) return null;
  const ws = inicioDaSemana(c.hoje),
    fim = somarDias(ws, 7);
  const feitas = c.conclusoes.filter(x => !x.private && diaLocal(x.completed_at) >= ws && diaLocal(x.completed_at) < fim && comodosDaFeita(c, x).includes(id)).length;
  const abertas = tarefasDaSemana(c).filter(t => comodosDaTarefa(t).includes(id)).length;
  const total = feitas + abertas;
  return total ? { p: feitas / total, feitas, total } : null;
}
export const textoDaSemana = (S: { feitas: number; total: number }) => `${S.feitas} de ${S.total} na semana`;

export function linhaDoComodo(c: CtxCasa, id: string): { parte: number | null; texto: string; tom: TomSeda | null } {
  const S = semanaDoComodo(c, id),
    R = resumoDoComodo(c, id);
  const conta = S ? textoDaSemana(S) : null;
  if (R.estado === 'atrasado') return { parte: S?.p ?? 0, texto: [conta, R.texto.toLowerCase()].filter(Boolean).join(' · '), tom: 'erro' };
  if (R.estado === 'hoje') return { parte: S?.p ?? null, texto: [conta, R.texto.toLowerCase()].filter(Boolean).join(' · '), tom: 'alerta' };
  return { parte: S?.p ?? null, texto: conta ?? (R.texto === 'Sem tarefas' ? 'sem tarefas' : R.texto.toLowerCase()), tom: null };
}

/* o que o campo da IA sugere na Casa (troca a cada 1,5 s) */
/* as frases seguem o que a casa já tem (Gus 10/12/2026: "mesmo que eu já tenha feito algo ela continua aparecendo?"): o que já existe sai e vira uma pergunta sobre ele */
/* as frases do campo da Mya são convites (Gus 28/12/2026): o que levaria vários passos à mão ou uma conclusão tirada dos dados;
   nunca o que a tela já mostra ("O que falta hoje?") nem o que se faz num toque (atribuir uma tarefa, marcar que pagou) */
export function sugestoesDaCasa(o: { outro?: string | null; faxina?: boolean; louca?: boolean; lixoReveza?: boolean }): string[] {
  const L = [o.louca ? 'Quem lavou mais a louça este mês?' : o.outro ? `Reveza a louça da semana entre mim e ${o.outro}` : 'Reveza a louça da semana entre nós'];
  L.push('Quem está fazendo mais esta semana?');
  L.push(o.faxina ? 'Divide a faxina de sábado entre nós' : 'Monta a faxina de sábado');
  L.push(o.lixoReveza ? 'O rodízio do lixo está justo?' : 'Monta o rodízio do lixo entre todos');
  return L;
}

/* ---------- a Casa no redesenho aprovado pelo Gus em 10/12/2026 (etapa 1, print 2-casa-v3) ---------- */

const SIGLAS_CURTAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
/* a coluna da esquerda das Próximas: "Ontem", "Hoje", "Amanhã" ou o dia da semana ("Sáb"); mais longe, "12/12" */
export function quandoDaTarefa(dia: string, hoje: string): string {
  if (dia === hoje) return 'Hoje';
  if (dia === somarDias(hoje, -1)) return 'Ontem';
  if (dia === somarDias(hoje, 1)) return 'Amanhã';
  if (dia < hoje || dia >= somarDias(hoje, 7)) return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  const [a, m, d] = dia.split('-').map(Number);
  return SIGLAS_CURTAS[new Date(a, m - 1, d).getDay()];
}

/* a frase do "Estado da casa": a que venceu (ou quantas) e se o resto está em dia */
export function fraseDoEstado(abertas: { title: string; due_date: string }[], hoje: string, feito: number | null): string {
  const venceram = abertas.filter(t => t.due_date < hoje);
  if (venceram.length === 1) {
    const t = venceram[0];
    const quando = t.due_date === somarDias(hoje, -1) ? 'ontem' : `dia ${+t.due_date.slice(8, 10)}`;
    return `${t.title} venceu ${quando}. O resto está em dia.`;
  }
  if (venceram.length > 1) return `${venceram.length} tarefas venceram. Vale começar por elas.`;
  if (feito === 1) return 'Tudo feito nesta semana.';
  if (!abertas.length) return 'Nada para fazer até domingo.';
  return 'Tudo em dia na casa.';
}

/* a divisão da semana: a parte de cada morador no que a casa fez. Pelo tempo quando as tarefas têm tempo (o cronômetro ou o tempo
   médio das últimas vezes da mesma tarefa); sem tempo nenhum, pelo número de tarefas */
export type DivisaoDaSemana = { por: 'tempo' | 'tarefas'; linhas: { u: string; parte: number; min: number; n: number }[] };
export function divisaoDaSemana(c: CtxCasa): DivisaoDaSemana | null {
  if (c.membros.length < 2) return null;
  const ws = inicioDaSemana(c.hoje),
    fim = somarDias(ws, 7);
  const feitas = c.conclusoes.filter(x => !x.private && diaLocal(x.completed_at) >= ws && diaLocal(x.completed_at) < fim && c.membros.some(m => m.user_id === x.user_id));
  if (!feitas.length) return null;
  const media = (t: string) => {
    const k = t.trim().toLowerCase();
    const xs = c.conclusoes.filter(x => x.minutes && x.title.trim().toLowerCase() === k).slice(0, 10);
    return xs.length ? xs.reduce((s, x) => s + (x.minutes ?? 0), 0) / xs.length : null;
  };
  const tempo = (x: (typeof feitas)[number]) => x.minutes ?? media(x.title);
  /* por tempo só quando todas as feitas têm tempo (cronometrado ou de costume); senão, uma sem tempo contaria zero */
  const comTempo = feitas.every(x => tempo(x) != null);
  const por: Record<string, { min: number; n: number }> = {};
  for (const m of c.membros) por[m.user_id] = { min: 0, n: 0 };
  for (const x of feitas) {
    por[x.user_id].n += 1;
    por[x.user_id].min += tempo(x) ?? 0;
  }
  const total = Object.values(por).reduce((s, v) => s + (comTempo ? v.min : v.n), 0);
  if (!total) return null;
  const linhas = Object.entries(por)
    .map(([u, v]) => ({ u, parte: (comTempo ? v.min : v.n) / total, min: Math.round(v.min), n: v.n }))
    .sort((a, b) => b.parte - a.parte || a.u.localeCompare(b.u));
  return { por: comTempo ? 'tempo' : 'tarefas', linhas };
}

/* o tempo de uma tarefa (o médio das últimas vezes), para "15 min" nas Próximas */
export function tempoDaTarefa(c: CtxCasa, titulo: string): number | null {
  const k = titulo.trim().toLowerCase();
  const xs = c.conclusoes.filter(x => x.minutes && x.title.trim().toLowerCase() === k).slice(0, 10);
  return xs.length ? Math.round(xs.reduce((s, x) => s + (x.minutes ?? 0), 0) / xs.length) : null;
}

/* o custo de manter a casa no mês, no alto da Casa (DEC-M-099, CustosDaCasa.tsx) */
const MAX_TIPOS = 4;

/* os maiores tipos do mês, do maior ao menor; o resto junta em "Outros" */
/* as duas partes do custo do mês (DEC-M-180, Gus 14/12/2026): o que já saiu (o "Para onde foi" de Finanças) e o que ainda vai sair */
export const partesDoCusto = (saiu: number, total: number) =>
  `${brl(Math.round(saiu)).replace(/,00$/, '')} já saiu · ${brl(Math.round(total - saiu)).replace(/,00$/, '')} ainda vai sair`;

export function custosDaCasa(tipos: Record<string, number>, max = MAX_TIPOS) {
  const l = Object.entries(tipos)
    .filter(([, v]) => v > 0.004)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const total = Math.round(l.reduce((s, [, v]) => s + v, 0) * 100) / 100;
  /* o tipo "Outros" que já existe entra no resto, para não aparecer duas vezes */
  const nomeados = l.filter(([t]) => t !== 'Outros');
  const maiores = nomeados.slice(0, max).map(([t, v]) => ({ t, v }));
  const resto = Math.round([...nomeados.slice(max), ...l.filter(([t]) => t === 'Outros')].reduce((s, [, v]) => s + v, 0) * 100) / 100;
  return { total, linhas: resto > 0 ? [...maiores, { t: 'Outros', v: resto }] : maiores };
}
