/* Remédio com horário e prazo (Gus, 15/11: "jeito de cadastrar medicação rapidamente com recorrência de horário e prazo final";
   16/11: "mais personalizável", como nos apps de remédio: Medisafe, MyTherapy e o Saúde do iPhone).
   No banco, o remédio é feito de tarefas comuns (tasks), uma por horário, com a repetição das tarefas (todo dia, dias da semana ou
   a cada N dias) e o fim em repeat_until; a marca opts.rem = { g: o id do remédio (junta os horários), d: a dose deste horário,
   i: como tomar } faz o Hoje, Tarefas e a janela tratarem como um remédio só. Sem tabela nova: o aviso na hora, o Hoje e a linha
   do tempo já funcionam para tarefa com hora. */
import { curto, diasEntre, hojeStr, somarDias } from '@/lib/datas';
import type { Tarefa } from './hoje';

/* g = o id do remédio; s = a dose de sempre; d = a dose só deste horário; i = como tomar */
export type MarcaRemedio = { g: string; s?: string; d?: string; i?: string };
/* a dose deste horário: a própria ou a de sempre */
export const doseDe = (r: MarcaRemedio | null) => r?.d || r?.s || '';
export const remedioDe = (t: { opts?: unknown }): MarcaRemedio | null => {
  const r = t.opts && typeof t.opts === 'object' ? (t.opts as { rem?: unknown }).rem : null;
  return r && typeof r === 'object' && typeof (r as MarcaRemedio).g === 'string' ? (r as MarcaRemedio) : null;
};
export const ehRemedio = (t: { opts?: unknown }) => !!remedioDe(t);

/* os horários de um remédio: as tarefas abertas com a mesma marca, na ordem do dia */
export const horariosDoRemedio = (ts: Tarefa[], g: string) =>
  ts.filter(t => t.status !== 'done' && remedioDe(t)?.g === g).sort((a, b) => (a.due_time ?? '').localeCompare(b.due_time ?? ''));

/* ---------- quando toma ---------- */
/* d = todo dia; w = em dias da semana; n = a cada N dias (de 2 em 2 dias, uma vez por semana no mesmo dia, de 15 em 15) */
export type Modo = 'd' | 'w' | 'n';
export const MODOS: [Modo, string][] = [
  ['d', 'Todo dia'],
  ['w', 'Na semana'],
  ['n', 'A cada X dias'],
];
export const CADA: [number, string][] = [
  [2, '2 dias'],
  [3, '3 dias'],
  [7, '7 dias'],
  [15, '15 dias'],
  [30, '30 dias'],
];

/* atalhos de horários, como o médico fala; depois cada horário muda à parte */
export const INTERVALOS: [number, string][] = [
  [1, '1 vez'],
  [2, '12 em 12 h'],
  [3, '8 em 8 h'],
  [4, '6 em 6 h'],
  [6, '4 em 4 h'],
];
export const MAX_HORARIOS = 8;

/* como tomar (o "intake advice" dos apps de remédio) */
export const COMO_TOMAR: [string, string][] = [
  ['', 'Sem instrução'],
  ['jejum', 'Em jejum'],
  ['antes', 'Antes de comer'],
  ['junto', 'Junto com a comida'],
  ['depois', 'Depois de comer'],
];
export const textoComoTomar = (i?: string | null) => (i ? (COMO_TOMAR.find(c => c[0] === i)?.[1] ?? '') : '');

const p2 = (n: number) => String(n).padStart(2, '0');
const minDe = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const deMin = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${p2(Math.floor(x / 60))}:${p2(x % 60)}`;
};
/* o que a pessoa escreveu ("7:30", "8", "20h") → "HH:MM"; null quando não é hora */
export const lerHorario = (t: string) => {
  const m = t.trim().match(/^(\d{1,2})(?:[:h.](\d{2}))?h?$/);
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`;
};
/* "08:00" e quantas vezes: os horários do dia, a partir do primeiro (o de 8 em 8 h que começa às 22h: 22h, 6h, 14h) */
export const horariosAPartir = (primeiro: string, vezes: number) => {
  const h = lerHorario(primeiro) ?? '08:00';
  return Array.from({ length: vezes }, (_, i) => deMin(minDe(h) + (i * 1440) / vezes));
};
/* o atalho que os horários seguem (8 em 8 h a partir do primeiro…), para a ficha ficar acesa; null quando a pessoa mudou algum */
export function intervaloDe(hs: string[]) {
  const n = hs.length;
  if (!INTERVALOS.some(([v]) => v === n)) return null;
  const lidos = hs.map(lerHorario);
  if (lidos.some(h => !h)) return null;
  return horariosAPartir(lidos[0]!, n).join() === lidos.join() ? n : null;
}
/* o próximo horário que a pessoa acrescenta: o meio da maior folga do dia, na meia hora */
export function proximoHorario(hs: string[]) {
  const ms = [...new Set(hs.map(lerHorario).filter((h): h is string => !!h).map(minDe))].sort((a, b) => a - b);
  if (!ms.length) return '08:00';
  let melhor = 0,
    folga = -1;
  ms.forEach((m, i) => {
    const prox = i + 1 < ms.length ? ms[i + 1] : ms[0] + 1440;
    if (prox - m > folga) {
      folga = prox - m;
      melhor = m + Math.floor((prox - m) / 2 / 30) * 30;
    }
  });
  return deMin(melhor);
}

/* ---------- até quando ---------- */
/* 0 = uso contínuo; o prazo conta o dia de começar (7 dias a partir de hoje terminam daqui a 6) */
export const PRAZOS: [number, string][] = [
  [0, 'Uso contínuo'],
  [5, '5 dias'],
  [7, '7 dias'],
  [10, '10 dias'],
  [14, '14 dias'],
  [30, '30 dias'],
];
export const fimDoPrazo = (inicio: string, dias: number) => (dias > 0 ? somarDias(inicio, dias - 1) : '');
export const diasDoPrazo = (inicio: string, ate: string) => (ate ? diasEntre(inicio, ate) + 1 : 0);
export const textoDoPrazo = (ate: string, hoje = hojeStr()) => {
  if (!ate) return 'Uso contínuo';
  if (ate < hoje) return `Terminou ${curto(ate)}`;
  return ate === hoje ? 'Termina hoje' : `Até ${curto(ate)}`;
};

/* ---------- o formulário ---------- */
export type Horario = { h: string; d: string }; // a hora e a dose deste horário ('' = a dose de sempre)
export type FormRemedio = {
  nome: string;
  dose: string; // a dose de sempre ("1 comprimido")
  modo: Modo;
  semana: number[]; // 0 = domingo
  cada: number; // a cada N dias
  horarios: Horario[];
  inicio: string;
  ate: string; // '' = uso contínuo
  como: string; // COMO_TOMAR
  aviso: number | null; // minutos antes (0 = na hora; null = sem aviso)
  soEu: boolean;
};

const dow = (d: string) => new Date(`${d}T12:00:00`).getDay();

export function formDoRemedio(hs: Tarefa[], hoje = hojeStr()): FormRemedio {
  if (!hs.length) {
    /* o novo: o horário vazio, para a pessoa escrever (Gus 16/11: vinha 00:00 e não dava para editar) */
    return { nome: '', dose: '', modo: 'd', semana: [dow(hoje)], cada: 2, horarios: [{ h: '', d: '' }], inicio: hoje, ate: '', como: '', aviso: 0, soEu: true };
  }
  const t = hs[0];
  const o = (t.opts ?? {}) as { a?: unknown; w?: unknown };
  const sempre = remedioDe(t)?.s ?? '';
  const rec = t.recurrence_days || 1;
  const w = Array.isArray(o.w) ? (o.w as number[]) : null;
  return {
    nome: t.title,
    dose: sempre,
    modo: w?.length ? 'w' : rec === 1 ? 'd' : 'n',
    semana: w?.length ? [...w] : [dow(t.due_date)],
    cada: w?.length || rec === 1 ? 2 : rec,
    horarios: hs.map(x => ({ h: (x.due_time ?? '08:00').slice(0, 5), d: remedioDe(x)?.d ?? '' })),
    inicio: hs.map(x => x.due_date).sort()[0],
    ate: t.repeat_until ? String(t.repeat_until).slice(0, 10) : '',
    como: remedioDe(t)?.i ?? '',
    aviso: typeof o.a === 'number' ? o.a : null,
    soEu: !!t.private,
  };
}

/* o erro de cada campo, com o que fazer (embaixo do campo, nunca em aviso) */
export type ErrosRemedio = { nome?: string; horarios?: string; ate?: string; semana?: string; cada?: string };
export function errosDoRemedio(f: FormRemedio): ErrosRemedio {
  const e: ErrosRemedio = {};
  if (!f.nome.trim()) e.nome = 'Escreva o nome do remédio, como “Amoxicilina”.';
  const hs = f.horarios.map(x => lerHorario(x.h));
  if (!hs.length) e.horarios = 'Toque em Outro horário para pôr a hora.';
  else if (hs.some(h => !h)) e.horarios = 'Escreva cada horário assim: 08:00.';
  else if (new Set(hs).size < hs.length) e.horarios = 'Dois horários iguais: mude um deles.';
  if (f.modo === 'w' && !f.semana.length) e.semana = 'Toque nos dias em que você toma.';
  if (f.modo === 'n' && !(f.cada >= 2 && f.cada <= 90)) e.cada = 'Escreva de 2 a 90 dias.';
  if (f.ate && f.ate < f.inicio) e.ate = 'O fim vem antes do começo: escolha outro prazo.';
  return e;
}

/* a repetição das tarefas (recurrence_days e opts, como as outras tarefas): todo dia; dias da semana (opts.w, 7); a cada N dias
   contando do dia marcado (opts.fix, para o tratamento não andar quando a pessoa toma atrasado) */
export function repeticao(f: Pick<FormRemedio, 'modo' | 'semana' | 'cada'>): { rec: number; o: Record<string, unknown> } {
  if (f.modo === 'w') return { rec: 7, o: { w: [...new Set(f.semana)].sort() } };
  if (f.modo === 'n') return { rec: Math.max(2, Math.min(90, f.cada)), o: { fix: true } };
  return { rec: 1, o: {} };
}

/* o dia da primeira vez de cada horário: o primeiro dia da regra a partir do começo; começando hoje, o horário que já passou fica
   para a próxima vez (não nasce atrasado) */
export function primeiroDia(f: Pick<FormRemedio, 'modo' | 'semana' | 'cada' | 'inicio'>, h: string, hoje: string, agoraMin: number) {
  const passou = (d: string) => d === hoje && minDe(h) < agoraMin;
  if (f.modo === 'w') {
    for (let i = 0, d = f.inicio; i < 15; i++, d = somarDias(d, 1)) if (f.semana.includes(dow(d)) && !passou(d)) return d;
    return f.inicio;
  }
  if (f.modo === 'n') return passou(f.inicio) ? somarDias(f.inicio, Math.max(2, f.cada)) : f.inicio;
  return passou(f.inicio) ? somarDias(f.inicio, 1) : f.inicio;
}

/* as colunas de cada horário (o id e a casa ficam com quem grava) */
export function linhasDoRemedio(f: FormRemedio, g: string, hoje = hojeStr(), agora = new Date()) {
  const am = agora.getHours() * 60 + agora.getMinutes();
  const limpa = (s: string, n: number) => s.replace(/\s+/g, ' ').trim().slice(0, n);
  const vistos = new Set<string>();
  const hs: { h: string; d: string }[] = [];
  f.horarios.forEach(x => {
    const h = lerHorario(x.h);
    if (!h || vistos.has(h)) return;
    vistos.add(h);
    hs.push({ h, d: limpa(x.d, 40) });
  });
  hs.sort((a, b) => a.h.localeCompare(b.h));
  const { rec, o: regra } = repeticao(f);
  return hs.map(({ h, d }) => {
    const rem: MarcaRemedio = { g };
    if (limpa(f.dose, 40)) rem.s = limpa(f.dose, 40);
    if (d) rem.d = d;
    if (f.como) rem.i = f.como;
    const opts: Record<string, unknown> = { ...regra, rem };
    if (f.aviso != null) opts.a = f.aviso;
    const dia = primeiroDia(f, h, hoje, am);
    return {
      title: limpa(f.nome, 80),
      due_date: f.ate && dia > f.ate ? f.ate : dia,
      due_time: h,
      recurrence_days: rec,
      opts,
      private: f.soEu,
      assigned_to: null,
      subtasks: null,
      repeat_until: f.ate || null,
    };
  });
}

/* o detalhe da linha (no máximo duas partes, a hora vem antes): a dose e como tomar numa parte só; sem nenhum, até quando */
export const detalheDoRemedio = (t: Tarefa, hoje = hojeStr()) => {
  const r = remedioDe(t);
  const como = textoComoTomar(r?.i).toLowerCase();
  const dose = doseDe(r);
  if (dose || como) return [dose, como].filter(Boolean).join(', ');
  const fim = t.repeat_until ? String(t.repeat_until).slice(0, 10) : '';
  return fim ? textoDoPrazo(fim, hoje).toLowerCase() : 'remédio';
};
