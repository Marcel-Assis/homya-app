/* Remédio com horário e prazo (Gus, 15/11): um jeito rápido de cadastrar o remédio, com as vezes por dia, os horários e até quando.
   No banco, o remédio é feito de tarefas comuns (tasks), uma por horário, todo dia, com o fim em repeat_until; a marca em
   opts.rem = { g: o id do remédio (junta os horários), d: a dose } faz o Hoje, Tarefas e a janela tratarem como um remédio só.
   Sem tabela nova: o aviso na hora, o Hoje e a linha do tempo já funcionam para tarefa com hora. */
import { curto, hojeStr, somarDias } from '@/lib/datas';
import type { Tarefa } from './hoje';

export type MarcaRemedio = { g: string; d?: string };
export const remedioDe = (t: { opts?: unknown }): MarcaRemedio | null => {
  const r = t.opts && typeof t.opts === 'object' ? (t.opts as { rem?: unknown }).rem : null;
  return r && typeof r === 'object' && typeof (r as MarcaRemedio).g === 'string' ? (r as MarcaRemedio) : null;
};
export const ehRemedio = (t: { opts?: unknown }) => !!remedioDe(t);

/* os horários de um remédio: as tarefas abertas com a mesma marca, na ordem do dia */
export const horariosDoRemedio = (ts: Tarefa[], g: string) =>
  ts.filter(t => t.status !== 'done' && remedioDe(t)?.g === g).sort((a, b) => (a.due_time ?? '').localeCompare(b.due_time ?? ''));

/* as vezes por dia, com o intervalo que o médico costuma falar */
export const VEZES: [number, string][] = [
  [1, '1 vez'],
  [2, '12 em 12 h'],
  [3, '8 em 8 h'],
  [4, '6 em 6 h'],
];
export const textoDasVezes = (n: number) => (n === 1 ? '1 vez por dia' : `${n} vezes por dia`);

/* "08:00" e o intervalo: os horários do dia, a partir do primeiro (o de 8 em 8 h que começa às 22h: 22h, 6h, 14h) */
const p2 = (n: number) => String(n).padStart(2, '0');
const minDe = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const deMin = (m: number) => `${p2(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${p2((((m % 1440) + 1440) % 1440) % 60)}`;
export const horariosAPartir = (primeiro: string, vezes: number) => {
  const h = lerHorario(primeiro) ?? '08:00';
  return Array.from({ length: vezes }, (_, i) => deMin(minDe(h) + (i * 1440) / vezes));
};
/* o que a pessoa escreveu ("7:30", "8", "20h") → "HH:MM"; null quando não é hora */
export const lerHorario = (t: string) => {
  const m = t.trim().match(/^(\d{1,2})(?:[:h.](\d{2}))?h?$/);
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`;
};

/* por quanto tempo: 0 = uso contínuo; o prazo conta o dia de começar (7 dias a partir de hoje terminam daqui a 6) */
export const PRAZOS: [number, string][] = [
  [0, 'Uso contínuo'],
  [3, '3 dias'],
  [5, '5 dias'],
  [7, '7 dias'],
  [10, '10 dias'],
  [14, '14 dias'],
  [30, '30 dias'],
];
export const fimDoPrazo = (inicio: string, dias: number) => (dias > 0 ? somarDias(inicio, dias - 1) : '');
export const textoDoPrazo = (ate: string, hoje = hojeStr()) => {
  if (!ate) return 'Uso contínuo';
  if (ate < hoje) return `Terminou ${curto(ate)}`;
  return ate === hoje ? 'Termina hoje' : `Até ${curto(ate)}`;
};

export type FormRemedio = {
  nome: string;
  dose: string;
  vezes: number;
  horarios: string[]; // "HH:MM", um por vez
  inicio: string;
  ate: string; // '' = uso contínuo
  aviso: number | null; // minutos antes (0 = na hora; null = sem aviso)
  soEu: boolean;
};

export function formDoRemedio(hs: Tarefa[], hoje = hojeStr(), agora = new Date()): FormRemedio {
  if (!hs.length) {
    /* o novo: a próxima hora cheia, para o primeiro horário não nascer atrasado */
    const prox = `${p2((agora.getHours() + 1) % 24)}:00`;
    return { nome: '', dose: '', vezes: 1, horarios: [prox], inicio: hoje, ate: '', aviso: 0, soEu: true };
  }
  const t = hs[0];
  const o = (t.opts ?? {}) as { a?: unknown };
  return {
    nome: t.title,
    dose: remedioDe(t)?.d ?? '',
    vezes: hs.length,
    horarios: hs.map(x => (x.due_time ?? '08:00').slice(0, 5)),
    inicio: hs.map(x => x.due_date).sort()[0],
    ate: t.repeat_until ? String(t.repeat_until).slice(0, 10) : '',
    aviso: typeof o.a === 'number' ? o.a : null,
    soEu: !!t.private,
  };
}

/* o erro de cada campo, com o que fazer (embaixo do campo, nunca em aviso) */
export function errosDoRemedio(f: FormRemedio): { nome?: string; horarios?: string; ate?: string } {
  const e: { nome?: string; horarios?: string; ate?: string } = {};
  if (!f.nome.trim()) e.nome = 'Escreva o nome do remédio, como “Amoxicilina”.';
  const hs = f.horarios.map(lerHorario);
  if (hs.some(h => !h)) e.horarios = 'Escreva cada horário assim: 08:00.';
  else if (new Set(hs).size < hs.length) e.horarios = 'Dois horários iguais: mude um deles.';
  if (f.ate && f.ate < f.inicio) e.ate = 'O fim vem antes do começo: escolha outro prazo.';
  return e;
}

/* o dia da primeira vez de cada horário: começando hoje, o horário que já passou fica para amanhã (não nasce atrasado) */
export const primeiroDia = (inicio: string, h: string, hoje: string, agoraMin: number) => (inicio === hoje && minDe(h) < agoraMin ? somarDias(inicio, 1) : inicio);

/* as colunas de cada horário (o id e a casa ficam com quem grava) */
export function linhasDoRemedio(f: FormRemedio, g: string, hoje = hojeStr(), agora = new Date()) {
  const am = agora.getHours() * 60 + agora.getMinutes();
  const hs = [...new Set(f.horarios.map(lerHorario).filter((h): h is string => !!h))].sort();
  const dose = f.dose.replace(/\s+/g, ' ').trim().slice(0, 40);
  return hs.map(h => {
    const opts: Record<string, unknown> = { rem: dose ? { g, d: dose } : { g } };
    if (f.aviso != null) opts.a = f.aviso;
    const dia = primeiroDia(f.inicio, h, hoje, am);
    return {
      title: f.nome.replace(/\s+/g, ' ').trim().slice(0, 80),
      due_date: f.ate && dia > f.ate ? f.ate : dia,
      due_time: h,
      recurrence_days: 1,
      opts,
      private: f.soEu,
      assigned_to: null,
      subtasks: null,
      repeat_until: f.ate || null,
    };
  });
}

/* o detalhe da linha (no máximo duas partes): a hora e a dose; sem dose, até quando */
export const detalheDoRemedio = (t: Tarefa, hoje = hojeStr()) => {
  const r = remedioDe(t);
  const fim = t.repeat_until ? String(t.repeat_until).slice(0, 10) : '';
  return r?.d ? r.d : fim ? textoDoPrazo(fim, hoje).toLowerCase() : 'remédio';
};
