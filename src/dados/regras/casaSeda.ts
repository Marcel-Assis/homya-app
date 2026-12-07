/* A Casa na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022; mockup v19 aprovado): a aba mostra só a semana da casa, de segunda a
   domingo. Sem tela e sem rede: o cartão "A casa na semana", a agenda da semana (filtrada por morador nas abas sublinhadas), a linha de
   cada cômodo e as sugestões do campo da IA. Testado em __tests__/casa-seda.test.ts. */
import { diaLocal, somarDias } from '@/lib/datas';
import { ehBloco, emDia, inicioDaSemana, resumoDoComodo, type CtxCasa, type TarefaCasa } from './casa';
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
const doMorador = (quem: QuemNaCasa, u: string | null | undefined) => quem === 'todos' || u === quem;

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
export function linhaDoComodo(c: CtxCasa, id: string): { parte: number | null; texto: string; tom: TomSeda | null } {
  const F = emDia(c, id),
    R = resumoDoComodo(c, id);
  const pct = F ? `${Math.round(F.p * 100)}%` : null;
  if (R.estado === 'atrasado') return { parte: F?.p ?? 0, texto: [pct, R.texto.toLowerCase()].filter(Boolean).join(' · '), tom: 'erro' };
  if (R.estado === 'hoje') return { parte: F?.p ?? null, texto: [pct, R.texto.toLowerCase()].filter(Boolean).join(' · '), tom: 'alerta' };
  return { parte: F?.p ?? null, texto: pct ? `${pct} · em dia` : R.texto === 'Sem tarefas' ? 'sem tarefas' : R.texto.toLowerCase(), tom: null };
}

/* o que o campo da IA sugere na Casa (troca a cada 1,5 s) */
export function sugestoesDaCasa(o: { outro?: string | null; faxina?: boolean }): string[] {
  const L = [o.outro ? `${o.outro} lava a louça às terças` : 'Lavar a louça às terças'];
  L.push('Quem está com mais tarefas?');
  L.push(o.faxina ? 'Passar a faxina para domingo' : 'Montar a faxina de sábado');
  L.push('Revezar o lixo entre todos');
  return L;
}
