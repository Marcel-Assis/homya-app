/* Amanhã, depois das 20h (hojeAmanhaHtml e amanhaOf em js/home.js do PWA), sem tela e sem rede (testado em __tests__/amanha.test.ts):
   uma linha no fim do Hoje com o que amanhã tem para você. Tarefas abertas para amanhã e as repetições que vão cair nele
   (calDay e occursOn em js/tasks.js), as contas que vencem amanhã e que você paga, e os compromissos do dia. Só o que é seu,
   como o "Para hoje". Some quando amanhã não tem nada. */
import { deYmd, diasEntre, hora, mesChave, minutosDe, somarDias } from '@/lib/datas';
import { contaNoMes, ehMinha, maesComDentro, vencimento, type Compromisso, type Dados, type Tarefa } from './hoje';

export const AMANHA_H = 20;

export type ItemAmanha = { id: string; tipo: 'tarefa' | 'conta' | 'compromisso'; titulo: string; detalhe: string; hora: string | null; repete?: boolean };
export type Amanha = { dia: string; itens: ItemAmanha[]; nTarefas: number; nContas: number; nCompromissos: number; resumo: string };

type Rec = { w?: number[]; n?: number; m?: number };
const regra = (t: Tarefa): Rec => (t.opts && typeof t.opts === 'object' ? (t.opts as Rec) : {});
/* a repetição cai neste dia? (occursOn do PWA: dias da semana a cada n semanas, um dia do mês, ou a cada N dias) */
export function caiNoDia(t: Tarefa, d: string) {
  const o = regra(t);
  if (Array.isArray(o.w) && o.w.length) {
    const n = o.n || 1,
      ws = somarDias(t.due_date, -deYmd(t.due_date).getDay());
    return o.w.includes(deYmd(d).getDay()) && Math.floor(diasEntre(ws, d) / 7) % n === 0;
  }
  if (o.m) {
    const x = deYmd(d),
      ultimo = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    return x.getDate() === (o.m === -1 ? ultimo : Math.min(o.m, ultimo));
  }
  return !!t.recurrence_days && diasEntre(t.due_date, d) % t.recurrence_days === 0;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

const compromissoNoDia = (e: Compromisso, d: string) =>
  e.yearly ? e.on_day.slice(5, 10) === d.slice(5, 10) && e.on_day.slice(0, 10) <= d : e.on_day.slice(0, 10) <= d && d <= (e.end_day ?? e.on_day).slice(0, 10);

export function montarAmanha(d: Dados, eu: string, hoje: string): Amanha {
  const dia = somarDias(hoje, 1);
  const maes = maesComDentro(d.tarefas); // a mãe não conta sozinha: as de dentro já estão no dia delas
  const minha = (t: Tarefa) => t.status === 'open' && !maes.has(t.id) && ehMinha(t, eu, d.membros) && (!t.private || !t.created_by || t.created_by === eu);
  const abertas = d.tarefas.filter(t => minha(t) && t.due_date === dia);
  // a repetição que ainda vai cair amanhã (a instância de hoje continua aberta: amanhã é a próxima vez)
  const previstas = d.tarefas.filter(t => {
    if (!minha(t) || !t.recurrence_days || dia <= t.due_date) return false;
    const ate = (t as Tarefa & { repeat_until?: string | null }).repeat_until;
    if (ate && dia > String(ate).slice(0, 10)) return false;
    return caiNoDia(t, dia);
  });
  const k = mesChave(deYmd(dia));
  const contas = d.contas.filter(c => {
    if (c.private && c.created_by && c.created_by !== eu) return false;
    if (!contaNoMes(c, k, d.pagamentos) || vencimento(c, k) !== dia) return false;
    if (d.pagamentos.some(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k && p.paid !== false)) return false;
    return !(c.assigned_to && c.assigned_to !== eu && !c.private && d.membros.some(m => m.user_id === c.assigned_to)); // outra pessoa paga
  });
  const comps = d.compromissos.filter(e => compromissoNoDia(e, dia) && (!e.private || e.created_by === eu));

  const hm = (s: string | null) => (s ? s.slice(0, 5) : null);
  const itens: ItemAmanha[] = [
    ...[...abertas, ...previstas].map(t => ({ id: `t:${t.id}`, tipo: 'tarefa' as const, titulo: t.title, hora: hm(t.due_time), repete: previstas.includes(t), detalhe: t.due_time ? hora(hm(t.due_time)!) : previstas.includes(t) ? 'repete' : 'tarefa' })),
    ...comps.map(e => ({ id: `e:${e.id}`, tipo: 'compromisso' as const, titulo: e.title, hora: hm(e.at_time), detalhe: e.at_time ? hora(hm(e.at_time)!) : 'o dia todo' })),
    ...contas.map(c => ({ id: `c:${c.id}`, tipo: 'conta' as const, titulo: c.title, hora: null, detalhe: 'vence amanhã' })),
  ].sort((a, b) => (a.hora ? minutosDe(a.hora) : 9999) - (b.hora ? minutosDe(b.hora) : 9999));

  const nTarefas = abertas.length + previstas.length,
    nContas = contas.length,
    nCompromissos = comps.length;
  const resumo = [nTarefas && plural(nTarefas, 'tarefa', 'tarefas'), nCompromissos && plural(nCompromissos, 'compromisso', 'compromissos'), nContas && plural(nContas, 'conta', 'contas')]
    .filter(Boolean)
    .join(', ');
  return { dia, itens, nTarefas, nContas, nCompromissos, resumo };
}

/* a linha só aparece à noite (depois das 20h) e quando amanhã tem algo */
export const mostraAmanha = (a: Amanha, horaAgora: number) => horaAgora >= AMANHA_H && a.itens.length > 0;
