/* Tarefas (a aba tasks do PWA, js/tasks.js): a lista de tudo o que está aberto, por dia, sem tela e sem rede.
   O filtro é o mesmo de Dinheiro: Seu (forMe: com você, sem ninguém ou com quem já saiu), Da casa (o que não é só seu) e Tudo. */
import { diasEntre, somarDias } from '@/lib/datas';
import { compromissoHoje, ehMinha, type Compromisso, type Membro, type Passo, type Tarefa } from './hoje';

export type Filtro = 'seu' | 'casa' | 'tudo';
export type GrupoTarefas = { chave: string; rotulo: string; tarefas: Tarefa[]; atrasado?: boolean };

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function filtrar(ts: Tarefa[], filtro: Filtro, eu: string, membros: Membro[]) {
  const abertas = ts.filter(t => t.status === 'open' && (!t.private || t.created_by === eu || t.assigned_to === eu));
  if (filtro === 'seu') return abertas.filter(t => ehMinha(t, eu, membros));
  if (filtro === 'casa') return abertas.filter(t => !t.private);
  return abertas;
}

/* por dia: o que venceu primeiro, hoje, amanhã, os próximos 5 dias pelo nome e o resto em "Depois"; dentro do dia, o que tem
   hora em ordem e o que não tem depois, pelo nome */
export function porDia(ts: Tarefa[], hoje: string): GrupoTarefas[] {
  const ord = (a: Tarefa, b: Tarefa) =>
    a.due_date.localeCompare(b.due_date) || (a.due_time ?? '99').localeCompare(b.due_time ?? '99') || a.title.localeCompare(b.title, 'pt-BR');
  const gs = new Map<string, GrupoTarefas>();
  const pôr = (chave: string, rotulo: string, t: Tarefa, atrasado = false) => {
    if (!gs.has(chave)) gs.set(chave, { chave, rotulo, tarefas: [], atrasado });
    gs.get(chave)!.tarefas.push(t);
  };
  [...ts].sort(ord).forEach(t => {
    const n = diasEntre(hoje, t.due_date);
    if (n < 0) pôr('atrasadas', 'Atrasadas', t, true);
    else if (n === 0) pôr(hoje, 'Hoje', t);
    else if (n === 1) pôr(t.due_date, 'Amanhã', t);
    else if (n <= 6) pôr(t.due_date, DIAS[new Date(`${t.due_date}T12:00:00`).getDay()], t);
    else pôr('depois', 'Depois', t);
  });
  return [...gs.values()];
}

/* o detalhe da linha (no máximo duas coisas): a hora ou quando venceu, e com quem está quando não é com você */
export function detalheDaTarefa(t: Tarefa, eu: string, membros: Membro[], hoje: string) {
  const n = diasEntre(hoje, t.due_date);
  const quando = n < 0 ? (n === -1 ? 'venceu ontem' : `venceu há ${-n} dias`) : t.due_time ? t.due_time.slice(0, 5) : '';
  const quem = t.assigned_to && t.assigned_to !== eu ? membros.find(m => m.user_id === t.assigned_to)?.display_name ?? '' : '';
  const rep = t.recurrence_days === 1 ? 'todo dia' : t.recurrence_days === 7 ? 'toda semana' : '';
  return [quando, quem || rep].filter(Boolean);
}

export const ateDomingo = (hoje: string) => somarDias(hoje, (7 - new Date(`${hoje}T12:00:00`).getDay()) % 7);

/* ---------- repetição (recOpts, nextDue, occursOn e recLabel em js/tasks.js do PWA; igual a private.task_next_due no banco) ----------
   recurrence_days diz que repete (e o ritmo aproximado); opts guarda a regra: w = dias da semana (0 = domingo) e n = a cada n
   semanas; m = dia do mês (-1 = o último); fix = "a cada N dias" contando da data marcada; ad = depois de feita. */
export type Regra = { w?: number[]; n?: number; m?: number; fix?: boolean; ad?: boolean; [k: string]: unknown };
const dow = (d: string) => new Date(`${d}T12:00:00`).getDay();
export const regraDe = (t: { opts?: Record<string, unknown> | null }): Regra => (t.opts && typeof t.opts === 'object' ? (t.opts as Regra) : {});

export function proximaData(due: string, base: string, dias: number, o: Regra = {}): string {
  if (o.w?.length) {
    const n = o.n || 1, ws = somarDias(due, -dow(due));
    for (let i = 1, d = somarDias(base, 1); i <= 7 * n + 7; i++, d = somarDias(d, 1)) if (o.w.includes(dow(d)) && Math.floor(diasEntre(ws, d) / 7) % n === 0) return d;
    return somarDias(base, 7 * n);
  }
  if (o.m) {
    const b = new Date(`${base}T12:00:00`);
    for (let i = 0; i < 3; i++) {
      const y = b.getFullYear(), mo = b.getMonth() + i, ult = new Date(y, mo + 1, 0).getDate();
      const x = new Date(y, mo, o.m === -1 ? ult : Math.min(o.m, ult), 12);
      const d = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      if (d > base) return d;
    }
    return somarDias(base, 30);
  }
  if (o.fix) return somarDias(due, (Math.floor(diasEntre(due, base) / dias) + 1) * dias);
  return somarDias(base, dias);
}
/* a tarefa cai neste dia? (o Mês mostra as próximas vezes) */
export function caiNoDia(t: { due_date: string; recurrence_days: number | null; opts?: Record<string, unknown> | null }, d: string) {
  if (d === t.due_date) return true;
  if (!t.recurrence_days || d < t.due_date) return false;
  const o = regraDe(t);
  if (o.w?.length) {
    const n = o.n || 1, ws = somarDias(t.due_date, -dow(t.due_date));
    return o.w.includes(dow(d)) && Math.floor(diasEntre(ws, d) / 7) % n === 0;
  }
  if (o.m) {
    const x = new Date(`${d}T12:00:00`), ult = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    return x.getDate() === (o.m === -1 ? ult : Math.min(o.m, ult));
  }
  return diasEntre(t.due_date, d) % t.recurrence_days === 0;
}

const SEMANA = [1, 2, 3, 4, 5, 6, 0]; // a semana começa na segunda, como no calendário do iPhone
const NOME_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const eLista = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} e ${a[a.length - 1]}` : a[0] ?? '');
/* "Seg, qua e sex", "Dias úteis", "Todo dia 5"… */
export function rotuloRepetir(dias: number | null, o: Regra = {}) {
  if (!dias) return 'Não repete';
  if (o.w?.length) {
    const w = [...o.w].sort((a, b) => SEMANA.indexOf(a) - SEMANA.indexOf(b)), k = w.join('');
    const base = w.length === 7 ? 'Todo dia' : k === '12345' ? 'Dias úteis' : k === '60' ? 'Fim de semana' : (s => s[0].toUpperCase() + s.slice(1))(eLista(w.map(i => NOME_DIA[i].slice(0, 3))));
    if ((o.n || 1) > 1) return `A cada ${o.n} semanas: ${w.length === 1 ? NOME_DIA[w[0]] : base.toLowerCase()}`;
    return w.length === 1 ? `${w[0] === 0 || w[0] === 6 ? 'Todo' : 'Toda'} ${NOME_DIA[w[0]]}` : base;
  }
  if (o.m) return o.m === -1 ? 'Último dia do mês' : `Todo dia ${o.m}`;
  if (o.ad) return `${dias === 1 ? '1 dia' : `${dias} dias`} depois de feita`;
  return dias === 1 ? 'Todo dia' : dias === 7 ? 'Toda semana' : `A cada ${dias} dias`;
}

/* ---------- o formulário da tarefa (recForm, recOfForm e saveTask do PWA) ---------- */
export type TipoRepetir = '' | 'd' | 'w' | 'm';
export type FormTarefa = {
  titulo: string;
  dia: string;
  hora: string; // "HH:MM" ou ""
  repete: TipoRepetir;
  cada: number; // a cada N dias
  semana: number[]; // dias da semana
  diaMes: number; // 1 a 31, -1 = o último
  quem: string; // '' = qualquer pessoa
  soEu: boolean;
  comodo: string;
  passos: Passo[];
};
export function formDe(t: Tarefa | null, hoje: string): FormTarefa {
  const o = t ? regraDe(t) : {}, rec = t?.recurrence_days || 0;
  const d = t?.due_date ?? hoje;
  return {
    titulo: t?.title ?? '',
    dia: d,
    hora: t?.due_time ? t.due_time.slice(0, 5) : '',
    repete: !rec ? '' : o.w?.length ? 'w' : o.m ? 'm' : 'd',
    cada: o.w || o.m ? 1 : rec || 1,
    semana: o.w?.length ? [...o.w] : [dow(d)],
    diaMes: o.m || Number(d.slice(8, 10)),
    quem: t?.assigned_to ?? '',
    soEu: !!t?.private,
    comodo: typeof o.c === 'string' ? o.c : '',
    passos: Array.isArray(t?.subtasks) ? t!.subtasks!.map(p => ({ ...p })) : [],
  };
}
/* do formulário para as colunas: recurrence_days e opts (o resto da regra antiga fica: rodízio, avisos, mãe…) */
export function colunasDe(f: FormTarefa, antes: Record<string, unknown> | null = null) {
  const A = (antes ?? {}) as Regra;
  const { w: _w, n: _n, m: _m, fix: _f, ad: _a, c: _c, cs: _cs, ...resto } = A;
  const o: Regra = { ...resto };
  let rec: number | null = null;
  if (f.repete === 'w') {
    o.w = (f.semana.length ? [...new Set(f.semana)] : [dow(f.dia)]).sort();
    if ((A.n || 1) > 1 && A.w?.length) o.n = A.n; // "a cada 2 semanas", escolhido no homya.app: fica
    rec = 7 * (o.n || 1);
  } else if (f.repete === 'm') {
    o.m = f.diaMes === -1 ? -1 : Math.max(1, Math.min(31, f.diaMes || Number(f.dia.slice(8, 10))));
    rec = 30;
  } else if (f.repete === 'd') {
    rec = Math.max(1, Math.min(90, f.cada || 1));
    if (A.ad) o.ad = true; // "depois de feita" e "contando da data marcada" ficam como estavam
    else if (A.fix) o.fix = true;
  }
  if (!rec) {
    delete o.r; // sem repetir não há rodízio
    delete o.f;
  }
  const cs = Array.isArray((antes as Regra | null)?.cs) ? ((antes as Regra).cs as string[]) : null;
  if (f.comodo) {
    o.c = f.comodo;
    if (cs && cs[0] === f.comodo) o.cs = cs; // vários cômodos que já estavam: ficam
  }
  /* dias da semana ou dia do mês: a primeira vez cai num dia da regra */
  const prova = { due_date: somarDias(f.dia, -7 * (o.n || 1)), recurrence_days: rec, opts: o }; // uma volta antes: caiNoDia não aceita o dia só por ser o marcado
  const due = rec && (o.w || o.m) && !caiNoDia(prova, f.dia) ? proximaData(f.dia, f.dia, rec, o) : f.dia;
  return {
    title: f.titulo.replace(/\s+/g, ' ').trim().slice(0, 80),
    due_date: due,
    due_time: f.hora || null,
    recurrence_days: rec,
    opts: Object.keys(o).length ? o : null,
    private: f.soEu,
    assigned_to: f.soEu ? null : f.quem || null,
    subtasks: f.passos.length ? f.passos : null,
  };
}
export function erroDaTarefa(f: FormTarefa): Partial<Record<'titulo' | 'hora' | 'diaMes', string>> {
  const e: Partial<Record<'titulo' | 'hora' | 'diaMes', string>> = {};
  if (!f.titulo.trim()) e.titulo = 'Escreva o nome da tarefa, como “Lavar a louça”.';
  if (f.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.hora)) e.hora = 'Escreva a hora assim: 18:30.';
  if (f.repete === 'm' && f.diaMes !== -1 && !(f.diaMes >= 1 && f.diaMes <= 31)) e.diaMes = 'Escolha um dia de 1 a 31.';
  return e;
}
/* as próximas três vezes, para a pessoa conferir a regra antes de salvar */
export function proximasVezes(f: FormTarefa, n = 3) {
  const c = colunasDe(f);
  if (!c.recurrence_days) return [];
  const out = [c.due_date];
  let d = c.due_date;
  while (out.length < n) out.push((d = proximaData(d, d, c.recurrence_days, (c.opts ?? {}) as Regra)));
  return out;
}
/* só quem criou muda (canEditTask do PWA): a sua, a só sua, a de quem saiu da casa (não sendo dependente)
   e, para o responsável, a de um dependente */
/* o passo que vai para a lista de Compras (tsubshop em js/tasks.js): "Comprar desinfetante" entra como "Desinfetante" */
export function compraDoPasso(p: Pick<Passo, 't'>) {
  const n = p.t.replace(/^comprar\s+/i, '').trim() || p.t;
  return n[0].toUpperCase() + n.slice(1);
}

export function podeMudar(t: Tarefa, eu: string, membros: Membro[]) {
  if (t.private || !t.created_by || t.created_by === eu) return true;
  const dep = (u?: Membro) => u?.role === 'dependent';
  const euM = membros.find(m => m.user_id === eu), por = membros.find(m => m.user_id === t.created_by);
  if (!por) return !dep(euM);
  return !dep(euM) && dep(por);
}

/* ---------- o Dia e o Mês (a Agenda do PWA, js/agenda.js) ---------- */
export type ItemAgenda =
  | { tipo: 'tarefa'; id: string; titulo: string; hora: string | null; t: Tarefa; atrasado: boolean; previsto: boolean }
  | { tipo: 'compromisso'; id: string; titulo: string; hora: string | null; e: Compromisso };
/* o que cai no dia d: hoje, também o que venceu; num dia que vem, as próximas vezes do que se repete (previsto); o compromisso
   só seu, só para quem criou. Primeiro o que não tem hora, depois pela hora. */
export function agendaDoDia(ts: Tarefa[], es: Compromisso[], d: string, hoje: string, eu: string): ItemAgenda[] {
  const abertas = ts.filter(t => t.status === 'open');
  const tar: ItemAgenda[] = abertas
    .filter(t => (d === hoje ? t.due_date <= hoje : d > hoje ? t.due_date <= d && caiNoDia(t, d) && (!t.repeat_until || d <= t.repeat_until) : t.due_date === d))
    .map(t => ({ tipo: 'tarefa', id: t.id, titulo: t.title, hora: t.due_time ? t.due_time.slice(0, 5) : null, t, atrasado: t.due_date < hoje, previsto: t.due_date !== d && d > hoje }));
  const comp: ItemAgenda[] = es
    .filter(e => compromissoHoje(e, d) && (!e.private || e.created_by === eu))
    .map(e => ({ tipo: 'compromisso', id: e.id, titulo: e.title, hora: e.at_time ? e.at_time.slice(0, 5) : null, e }));
  const atr = (i: ItemAgenda) => (i.tipo === 'tarefa' && i.atrasado ? 0 : 1);
  return [...tar, ...comp].sort((a, b) => atr(a) - atr(b) || (a.hora ?? '').localeCompare(b.hora ?? '') || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
/* a grade do mês, começando na segunda: null nas casas antes do dia 1 e depois do último */
export function gradeDoMes(mes: string): (string | null)[] {
  const ini = new Date(`${mes.slice(0, 7)}-01T12:00:00`), n = new Date(ini.getFullYear(), ini.getMonth() + 1, 0).getDate();
  const vazio = (ini.getDay() + 6) % 7;
  const dias = Array.from({ length: n }, (_, i) => `${mes.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`);
  const g = [...Array<null>(vazio).fill(null), ...dias];
  while (g.length % 7) g.push(null);
  return g;
}
