/* Tarefas (a aba tasks do PWA, js/tasks.js): a lista de tudo o que está aberto, por dia, sem tela e sem rede.
   O filtro é o mesmo de Finanças: Seu (forMe: com você, sem ninguém ou com quem já saiu), Da casa (o que não é só seu) e Tudo. */
import { dobrar, lerQuando } from './anotar';
import { diaLocal as diaLocalDe, diasEntre, hora, somarDias } from '@/lib/datas';
import { compromissoHoje, ehFreq, ehMinha, passosNoHoje, textoVenceu, venceu, type Compromisso, type Membro, type Passo, type Tarefa } from './hoje';

export type Filtro = 'seu' | 'casa' | 'tudo';
export type GrupoTarefas = { chave: string; rotulo: string; tarefas: Tarefa[]; atrasado?: boolean };

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function filtrar(ts: Tarefa[], filtro: Filtro, eu: string, membros: Membro[]) {
  const abertas = ts.filter(t => t.status === 'open' && (!t.private || t.created_by === eu || t.assigned_to === eu));
  if (filtro === 'seu') return abertas.filter(t => ehMinha(t, eu, membros));
  if (filtro === 'casa') return abertas.filter(t => !t.private);
  return abertas;
}

/* por dia: o que venceu primeiro, hoje, amanhã, os próximos 5 dias juntos em "Próximos dias" (o dia vai no detalhe da linha;
   curadoria de espaço, Gus 01/11: um título por dia com uma tarefa só alongava a lista) e o resto em "Depois"; dentro do dia, o
   que tem hora em ordem e o que não tem depois, pelo nome. dentro (de agrupar): as de dentro de cada mãe */
export function porDia(ts: Tarefa[], hoje: string, dentro?: Map<string, Tarefa[]>): GrupoTarefas[] {
  const ord = (a: Tarefa, b: Tarefa) =>
    a.due_date.localeCompare(b.due_date) || (a.due_time ?? '99').localeCompare(b.due_time ?? '99') || a.title.localeCompare(b.title, 'pt-BR');
  const gs = new Map<string, GrupoTarefas>();
  const pôr = (chave: string, rotulo: string, t: Tarefa, atrasado = false) => {
    if (!gs.has(chave)) gs.set(chave, { chave, rotulo, tarefas: [], atrasado });
    gs.get(chave)!.tarefas.push(t);
  };
  [...ts].sort(ord).forEach(t => {
    const n = diasEntre(hoje, t.due_date);
    /* a mãe vai para Atrasadas quando uma de dentro venceu (agrupar já põe nela o prazo da mais antiga): antes ficava em Hoje e
       o cartão Tarefas do Pessoal contava atrasadas que a lista não mostrava (Gus 02/11) */
    if (venceu(t, hoje) && (!regraDe(t).b || !!dentro?.get(t.id)?.some(k => venceu(k, hoje)))) pôr('atrasadas', 'Atrasadas', t, true);
    else if (n <= 0) pôr(hoje, 'Hoje', t); // a limpeza por frequência que passou do dia fica em Hoje, pedindo atenção
    else if (n === 1) pôr(t.due_date, 'Amanhã', t);
    else if (n <= 6) pôr('proximos', 'Próximos dias', t);
    else pôr('depois', 'Depois', t);
  });
  return [...gs.values()];
}

/* os compromissos e a ida ao mercado nos dias da lista (viewUpcoming do PWA): no alto do dia, pela hora. Só nos 7 dias que a
   lista mostra por nome (hoje e os próximos 6); um dia que só tem compromisso também aparece. O mercado só com algo na lista */
export type Extra = { tipo: 'compromisso'; id: string; hora: string | null; e: Compromisso; dia?: string } | { tipo: 'mercado'; id: string; hora: string | null; n: number; dia?: string };
/* o nome curto do dia, no detalhe da linha em "Próximos dias" ("sáb", "seg") */
export const diaCurto = (d: string) => DIAS[new Date(`${d}T12:00:00`).getDay()].slice(0, 3).toLowerCase();
export type GrupoComExtras = GrupoTarefas & { extras: Extra[] };
export function comExtras(gs: GrupoTarefas[], es: Compromisso[], mercado: { dia: string | null; hora: string | null; n: number }, hoje: string, eu: string): GrupoComExtras[] {
  const out: GrupoComExtras[] = gs.map(g => ({ ...g, extras: [] }));
  for (let i = 0; i < 7; i++) {
    const d = somarDias(hoje, i);
    const ex: Extra[] = es
      .filter(e => compromissoHoje(e, d) && (!e.private || e.created_by === eu))
      .map(e => ({ tipo: 'compromisso' as const, id: e.id, hora: e.at_time ? e.at_time.slice(0, 5) : null, e }));
    if (mercado.dia === d && mercado.n > 0) ex.push({ tipo: 'mercado', id: 'mercado', hora: mercado.hora ? mercado.hora.slice(0, 5) : null, n: mercado.n });
    if (!ex.length) continue;
    ex.sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''));
    /* de depois de amanhã em diante, tudo em "Próximos dias", com o dia em cada um */
    const chave = i <= 1 ? d : 'proximos';
    let g = out.find(x => x.chave === chave);
    if (!g) {
      g = { chave, rotulo: i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : 'Próximos dias', tarefas: [], extras: [] };
      const depois = out.findIndex(x => x.chave === 'depois' || (i <= 1 && x.chave !== 'atrasadas' && (x.chave === 'proximos' || x.chave > d)));
      out.splice(depois < 0 ? out.length : depois, 0, g);
    }
    g.extras = i <= 1 ? ex : [...g.extras, ...ex.map(x => ({ ...x, dia: d }))];
  }
  return out;
}

/* o detalhe da linha (no máximo duas coisas): a hora ou quando venceu, e com quem está quando não é com você */
export function detalheDaTarefa(t: Tarefa, eu: string, membros: Membro[], hoje: string) {
  const quando = venceu(t, hoje) ? textoVenceu(t.due_date, hoje) : t.due_date < hoje && ehFreq(t) ? 'pede atenção' : t.due_time ? hora(t.due_time.slice(0, 5)) : '';
  const quem = t.assigned_to && t.assigned_to !== eu ? membros.find(m => m.user_id === t.assigned_to)?.display_name ?? '' : '';
  const rep = t.recurrence_days === 1 ? 'todo dia' : t.recurrence_days === 7 ? 'toda semana' : '';
  /* rodízio à vista (rotMetaHtml do PWA): "sua vez" quando é você; senão quem vem depois */
  const nx = t.private ? null : proximoDaVez(t, membros);
  const vez = !nx ? '' : t.assigned_to === eu ? 'sua vez' : `depois: ${nx === eu ? 'você' : (membros.find(m => m.user_id === nx)?.display_name ?? '')}`;
  /* os passos que a lista mostra abaixo da tarefa: os seus e os de ninguém, como no Hoje */
  const ps = passosNoHoje(t, eu);
  const passos = ps.length ? `${ps.filter(x => x.done).length} de ${ps.length} passos` : '';
  /* a só sua leva a marca, como no Hoje (a exceção ganha marca; "da casa" é o normal) */
  return [quando, vez || quem || passos || (t.private ? 'só eu' : '') || rep].filter(Boolean);
}
/* rodízio: quem vem depois de quem está com a tarefa (rotNext do PWA; quem saiu da casa sai da ordem, como no banco) */
export function proximoDaVez(t: Pick<Tarefa, 'opts' | 'assigned_to'>, membros: Membro[]) {
  const r = (Array.isArray(regraDe(t).r) ? (regraDe(t).r as string[]) : []).filter(u => membros.some(m => m.user_id === u));
  if (r.length < 2) return null;
  const i = r.indexOf(t.assigned_to ?? '');
  return r[i < 0 ? 0 : (i + 1) % r.length];
}

export const ateDomingo = (hoje: string) => somarDias(hoje, (7 - new Date(`${hoje}T12:00:00`).getDay()) % 7);

/* ---------- repetição (recOpts, nextDue, occursOn e recLabel em js/tasks.js do PWA; igual a private.task_next_due no banco) ----------
   recurrence_days diz que repete (e o ritmo aproximado); opts guarda a regra: w = dias da semana (0 = domingo) e n = a cada n
   semanas; m = dia do mês (-1 = o último); fix = "a cada N dias" contando da data marcada; ad = depois de feita. */
export type Regra = { w?: number[]; n?: number; m?: number; fix?: boolean; ad?: boolean; ac?: string; [k: string]: unknown };
/* a âncora do ritmo (opts.ac, IA-024): adiar muda a data marcada, mas "a cada 15 dias" e "a cada 2 semanas" seguem contando da data
   de antes. Sem âncora, a data marcada. O banco faz a mesma conta (private.task_next_due, v215) */
const ancora = (due: string, o: Regra) => (typeof o.ac === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.ac) ? o.ac : due);
/* adiar ou mover a data: as regras que contam da data marcada ganham a âncora (uma vez só: a primeira data é a que vale);
   as outras (dia da semana, dia do mês, depois de feita) não dependem da data marcada e ficam como estão */
export function optsAoAdiar(t: { due_date: string; recurrence_days: number | null; opts?: Record<string, unknown> | null }): Record<string, unknown> | null {
  const o = regraDe(t);
  if (!t.recurrence_days || o.ac || o.ad) return null;
  if (!(o.fix || (o.w?.length && (o.n || 1) > 1))) return null;
  return { ...(t.opts ?? {}), ac: t.due_date };
}
const dow = (d: string) => new Date(`${d}T12:00:00`).getDay();
export const regraDe = (t: { opts?: Record<string, unknown> | null }): Regra => (t.opts && typeof t.opts === 'object' ? (t.opts as Regra) : {});

export function proximaData(due: string, base: string, dias: number, o: Regra = {}): string {
  if (o.w?.length) {
    const a = ancora(due, o), n = o.n || 1, ws = somarDias(a, -dow(a));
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
  if (o.fix) {
    const a = ancora(due, o);
    return somarDias(a, (Math.floor(diasEntre(a, base) / dias) + 1) * dias);
  }
  return somarDias(base, dias);
}
/* quando a que se repete volta depois de feita hoje, para o aviso de feita em Tarefas (Gus 02/11: a próxima aparecia na lista e
   parecia que a feita não tinha ido). Como complete_task: depois de feita conta de hoje; a atrasada que também cai hoje volta hoje (v173) */
export function quandoVolta(t: Pick<Tarefa, 'due_date' | 'recurrence_days' | 'opts' | 'repeat_until'>, hoje: string): string | null {
  if (!t.recurrence_days) return null;
  const o = regraDe(t);
  const d = t.due_date < hoje && !o.ad && !o.f && caiNoDia(t, hoje) ? hoje : proximaData(t.due_date, o.ad || t.due_date < hoje ? hoje : t.due_date, t.recurrence_days, o);
  return t.repeat_until && d > t.repeat_until ? null : d;
}
/* a tarefa cai neste dia? (o Mês mostra as próximas vezes) */
export function caiNoDia(t: { due_date: string; recurrence_days: number | null; opts?: Record<string, unknown> | null }, d: string) {
  if (d === t.due_date) return true;
  if (!t.recurrence_days || d < t.due_date) return false;
  const o = regraDe(t);
  /* depois de feita (IA-030): a próxima depende de quando for feita, então não há data certa para mostrar além da marcada */
  if (o.ad) return false;
  if (o.w?.length) {
    const a = ancora(t.due_date, o), n = o.n || 1, ws = somarDias(a, -dow(a));
    return o.w.includes(dow(d)) && Math.floor(diasEntre(ws, d) / 7) % n === 0;
  }
  if (o.m) {
    const x = new Date(`${d}T12:00:00`), ult = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    return x.getDate() === (o.m === -1 ? ult : Math.min(o.m, ult));
  }
  return diasEntre(o.fix ? ancora(t.due_date, o) : t.due_date, d) % t.recurrence_days === 0;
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
  return dias === 1 ? 'Todo dia' : dias === 7 ? 'Toda semana' : dias === 365 ? 'Todo ano' : `A cada ${dias} dias`;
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
  revezar: string[]; // rodízio, na ordem da vez (duas pessoas ou mais, só no que se repete)
  /* "Revezando entre vocês" das boas-vindas (opts.rj, v197): o banco põe quem entrar na casa na vez; sai quando a pessoa escolhe outro "Quem faz" */
  revezarAoEntrar: boolean;
  soEu: boolean;
  comodo: string;
  /* vários cômodos (cs do PWA): com dois ou mais, cada um vira um passo (r: true) e a tarefa fica feita no último */
  comodos: string[];
  passos: Passo[];
  /* termina (opts.e), os dois avisos em minutos antes (opts.a, opts.a2; null = sem aviso) e os outros horários do mesmo dia (só na nova, todo dia) */
  fim: string;
  aviso: number | null;
  aviso2: number | null;
  horarios: string[];
  /* repetir até (repeat_until; '' = sem fim), a próxima depois de feita (opts.ad), a cada 2 semanas (opts.n) e pedir atenção aos poucos (opts.f) */
  ate: string;
  depoisDeFeita: boolean;
  semanas: number;
  freq: boolean;
};
export function formDe(t: Tarefa | null, hoje: string): FormTarefa {
  const o = t ? regraDe(t) : {}, rec = t?.recurrence_days || 0;
  const d = t?.due_date ?? hoje;
  return {
    titulo: t?.title ?? '',
    dia: d,
    hora: t?.due_time ? t.due_time.slice(0, 5) : '',
    /* 7 dias sem regra (a agenda dos hábitos) é "Toda semana" no dia dela, não "A cada 7 dias" */
    repete: !rec ? '' : o.w?.length || (rec === 7 && !o.m && !o.ad && !o.fix) ? 'w' : o.m ? 'm' : 'd',
    cada: o.w || o.m ? 1 : rec || 1,
    semana: o.w?.length ? [...o.w] : [dow(d)],
    diaMes: o.m || Number(d.slice(8, 10)),
    quem: t?.assigned_to ?? '',
    revezar: Array.isArray(o.r) ? [...(o.r as string[])] : [],
    revezarAoEntrar: o.rj === true,
    soEu: !!t?.private,
    comodo: typeof o.c === 'string' ? o.c : '',
    comodos: Array.isArray(o.cs) ? (o.cs as string[]).filter(x => typeof x === 'string') : typeof o.c === 'string' ? [o.c] : [],
    passos: Array.isArray(t?.subtasks) ? t!.subtasks!.map(p => ({ ...p })) : [],
    fim: typeof o.e === 'string' ? o.e : '',
    aviso: typeof o.a === 'number' ? o.a : null,
    aviso2: typeof o.a2 === 'number' ? o.a2 : null,
    horarios: [],
    ate: t?.repeat_until ? String(t.repeat_until).slice(0, 10) : '',
    depoisDeFeita: !!o.ad,
    semanas: o.w?.length && (o.n || 1) > 1 ? o.n! : 1,
    freq: !!o.f,
  };
}
/* do formulário para as colunas: recurrence_days e opts (o resto da regra antiga fica: rodízio, avisos, mãe…) */
export function colunasDe(f: FormTarefa, antes: Record<string, unknown> | null = null) {
  const A = (antes ?? {}) as Regra;
  /* salvar pelo formulário marca o ritmo de novo pela data escolhida: a âncora de quem adiou (ac) sai */
  const { w: _w, n: _n, m: _m, fix: _f, ad: _a, c: _c, cs: _cs, r: _r, e: _e, a: _al, a2: _al2, f: _fq, rj: _rj, ac: _ac, ...resto } = A;
  const o: Regra = { ...resto };
  let rec: number | null = null;
  if (f.repete === 'w') {
    o.w = (f.semana.length ? [...new Set(f.semana)] : [dow(f.dia)]).sort();
    if ((f.semanas || 1) > 1) o.n = f.semanas;
    rec = 7 * (o.n || 1);
    /* toda semana só no dia da data, numa que não tinha a regra (a agenda dos hábitos): é a mesma coisa sem opts.w, e assim abrir
       e fechar não grava nada */
    if (!A.w && rec === 7 && o.w.length === 1 && o.w[0] === dow(f.dia)) delete o.w;
  } else if (f.repete === 'm') {
    o.m = f.diaMes === -1 ? -1 : Math.max(1, Math.min(31, f.diaMes || Number(f.dia.slice(8, 10))));
    rec = 30;
  } else if (f.repete === 'd') {
    rec = Math.max(1, Math.min(366, f.cada || 1)); // até 366 desde a v229 (a vacina do pet, todo ano)
    if (f.depoisDeFeita) o.ad = true; // depois de feita; senão "contando da data marcada" fica como estava
    else if (A.fix) o.fix = true;
  }
  if (rec && f.freq) o.f = true;
  if (f.hora && f.fim && f.fim !== f.hora) o.e = f.fim;
  if (f.hora && f.aviso != null) o.a = f.aviso;
  if (f.hora && f.aviso2 != null) o.a2 = f.aviso2;
  const rot = rec && !f.soEu && f.revezar.length >= 2 ? f.revezar : null; // sem repetir (ou só seu) não há rodízio
  if (rot) o.r = rot;
  if (rec && !f.soEu && f.revezarAoEntrar) o.rj = true;
  const cs = f.comodos.length ? f.comodos : f.comodo ? [f.comodo] : [];
  if (cs.length) o.c = cs[0];
  if (cs.length > 1) o.cs = cs;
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
    assigned_to: f.soEu ? null : rot ? (rot.includes(f.quem) ? f.quem : rot[0]) : f.quem || null, // o rodízio começa pela primeira da ordem
    subtasks: f.passos.length ? f.passos : null,
    repeat_until: rec && f.ate ? f.ate : null,
  };
}
/* vários cômodos (roomSubs do PWA): com dois ou mais, cada cômodo vira um passo (r: true, c = o cômodo) para marcar à parte;
   os passos da pessoa ficam depois, e tirar o cômodo tira o passo dele */
export function passosDosComodos(passos: Passo[], comodos: { id: string; n: string }[], novoId: () => string): Passo[] {
  const meus = passos.filter(x => !x.r), deles = passos.filter(x => x.r);
  if (comodos.length < 2) return meus;
  return [...comodos.map(c => deles.find(x => x.c === c.id) ?? { id: novoId().slice(0, 8), t: c.n, done: false, c: c.id, r: true }), ...meus];
}
/* termina depois de começar (tendBad do PWA) */
const minDe = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
export const fimAntes = (f: Pick<FormTarefa, 'hora' | 'fim'>) => !!(f.hora && f.fim && f.fim !== f.hora && minDe(f.fim) < minDe(f.hora));
/* os avisos (T_ALERTS do PWA), em minutos antes */
export const AVISOS: [number, string][] = [
  [0, 'Na hora'],
  [5, '5 min antes'],
  [10, '10 min antes'],
  [15, '15 min antes'],
  [30, '30 min antes'],
  [60, '1 h antes'],
  [120, '2 h antes'],
  [1440, '1 dia antes'],
  [2880, '2 dias antes'],
  [10080, '1 semana antes'],
];
export const textoDoAviso = (v: number | null) => (v == null ? 'Nenhum' : (AVISOS.find(x => x[0] === v)?.[1] ?? `${v} min antes`));
/* a hora mais N minutos (os atalhos de duração) */
export const somarMin = (h: string, m: number) => {
  const t = Math.min(23 * 60 + 59, minDe(h) + m);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
export type ErrosTarefa = Partial<Record<'titulo' | 'hora' | 'diaMes' | 'revezar' | 'fim' | 'ate', string>>;
export function erroDaTarefa(f: FormTarefa): ErrosTarefa {
  const e: ErrosTarefa = {};
  if (!f.titulo.trim()) e.titulo = 'Escreva o nome da tarefa, como “Lavar a louça”.';
  if (f.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.hora)) e.hora = 'Escreva a hora assim: 18:30.';
  if (f.repete === 'm' && f.diaMes !== -1 && !(f.diaMes >= 1 && f.diaMes <= 31)) e.diaMes = 'Escolha um dia de 1 a 31.';
  if (f.fim && !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.fim)) e.fim = 'Escreva a hora assim: 19:30.';
  else if (fimAntes(f)) e.fim = 'Termina depois de começar: escolha um horário mais tarde.';
  if (f.repete && f.ate && f.ate < f.dia) e.ate = 'Escolha uma data final depois do dia da tarefa.';
  if (f.repete && !f.soEu && f.revezar.length === 1) e.revezar = 'Toque em pelo menos duas pessoas, na ordem da vez. Ou escolha “Uma pessoa”.';
  return e;
}
/* as próximas três vezes, para a pessoa conferir a regra antes de salvar */
export function proximasVezes(f: FormTarefa, n = 3) {
  const c = colunasDe(f);
  if (!c.recurrence_days) return [];
  const out = [c.due_date];
  let d = c.due_date;
  while (out.length < n) {
    d = proximaData(d, d, c.recurrence_days, (c.opts ?? {}) as Regra);
    if (c.repeat_until && d > c.repeat_until) break;
    out.push(d);
  }
  return out;
}
/* o passo que vai para a lista de Compras (tsubshop em js/tasks.js): "Comprar desinfetante" entra como "Desinfetante" */
export function compraDoPasso(p: Pick<Passo, 't'>) {
  const n = p.t.replace(/^comprar\s+/i, '').trim() || p.t;
  return n[0].toUpperCase() + n.slice(1);
}

/* só quem criou muda (canEditTask do PWA): a sua, a só sua, a de quem saiu da casa (não sendo dependente)
   e, para o responsável, a de um dependente */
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
  | { tipo: 'compromisso'; id: string; titulo: string; hora: string | null; e: Compromisso }
  | { tipo: 'filme'; id: string; titulo: string; hora: string | null; fim: string | null };
type SessaoFilme = { id: string; title: string; session_at: string | null; runtime: number | null };
const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
/* o que cai no dia d: hoje, também o que venceu; num dia que vem, as próximas vezes do que se repete (previsto); o compromisso
   só seu, só para quem criou. Na ordem do Hoje: o que venceu, o que tem hora, em ordem, e depois o que não tem hora. */
export function agendaDoDia(ts: Tarefa[], es: Compromisso[], d: string, hoje: string, eu: string, filmes: SessaoFilme[] = []): ItemAgenda[] {
  const abertas = ts.filter(t => t.status === 'open');
  const tar: ItemAgenda[] = abertas
    .filter(t => (d === hoje ? t.due_date <= hoje : d > hoje ? t.due_date <= d && caiNoDia(t, d) && (!t.repeat_until || d <= t.repeat_until) : t.due_date === d))
    .map(t => ({ tipo: 'tarefa', id: t.id, titulo: t.title, hora: t.due_time ? t.due_time.slice(0, 5) : null, t, atrasado: venceu(t, hoje) && !regraDe(t).b, previsto: t.due_date !== d && d > hoje }));
  const comp: ItemAgenda[] = es
    .filter(e => compromissoHoje(e, d) && (!e.private || e.created_by === eu))
    .map(e => ({ tipo: 'compromisso', id: e.id, titulo: e.title, hora: e.at_time ? e.at_time.slice(0, 5) : null, e }));
  /* a sessão de filme marcada para o dia (a Agenda do PWA): das 21:00 às 23:46 */
  const fil: ItemAgenda[] = filmes
    .filter(m => m.session_at && diaLocalDe(m.session_at) === d)
    .map(m => {
      const ini = new Date(m.session_at!);
      return { tipo: 'filme', id: m.id, titulo: m.title, hora: hm(ini), fim: m.runtime ? hm(new Date(ini.getTime() + m.runtime * 60000)) : null };
    });
  const atr = (i: ItemAgenda) => (i.tipo === 'tarefa' && i.atrasado ? 0 : 1);
  return [...tar, ...comp, ...fil].sort((a, b) => atr(a) - atr(b) || (a.hora ?? '99').localeCompare(b.hora ?? '99') || a.titulo.localeCompare(b.titulo, 'pt-BR'));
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

/* ---------- Tempo gasto (viewTime do PWA, Casa › Quem fez o quê › Tempo gasto): hoje, semana ou mês, comparado ao mesmo trecho
   do período anterior; só entram as conclusões com tempo anotado (cronômetro ou "quanto tempo levou") ---------- */
export type PeriodoTempo = 'dia' | 'semana' | 'mes';
type ComTempo = { title: string; user_id: string; completed_at: string; minutes?: number | null };
export function periodoDoTempo(r: PeriodoTempo, hoje: string) {
  if (r === 'dia') return { ini: hoje, fim: hoje, pIni: somarDias(hoje, -1), pFim: somarDias(hoje, -1), nome: 'hoje', pNome: 'ontem' };
  if (r === 'mes') {
    const d = new Date(`${hoje}T12:00:00`), ini = `${hoje.slice(0, 8)}01`;
    const pm = new Date(d.getFullYear(), d.getMonth() - 1, 1), ult = new Date(d.getFullYear(), d.getMonth(), 0).getDate();
    const ymd = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    return { ini, fim: hoje, pIni: ymd(pm), pFim: ymd(new Date(pm.getFullYear(), pm.getMonth(), Math.min(d.getDate(), ult))), nome: 'neste mês', pNome: 'o mesmo trecho do mês passado' };
  }
  const ini = somarDias(hoje, -((new Date(`${hoje}T12:00:00`).getDay() + 6) % 7)); // a semana começa na segunda
  return { ini, fim: hoje, pIni: somarDias(ini, -7), pFim: somarDias(hoje, -7), nome: 'nesta semana', pNome: 'o mesmo trecho da semana passada' };
}
export function tempoGasto(cs: ComTempo[], membros: Membro[], r: PeriodoTempo, hoje: string, eu: string) {
  const P = periodoDoTempo(r, hoje);
  const no = (c: ComTempo, a: string, b: string) => (d => d >= a && d <= b)(diaLocalDe(c.completed_at));
  const noPeriodo = cs.filter(c => no(c, P.ini, P.fim));
  const comTempo = noPeriodo.filter(c => c.minutes);
  const soma = (xs: ComTempo[]) => xs.reduce((s, c) => s + (c.minutes ?? 0), 0);
  const total = soma(comTempo), antes = soma(cs.filter(c => no(c, P.pIni, P.pFim)));
  const dif = antes ? Math.round(((total - antes) / antes) * 100) : null;
  const porPessoa = membros.map(m => ({ u: m.user_id, min: soma(comTempo.filter(c => c.user_id === m.user_id)) })).filter(x => x.min).sort((a, b) => b.min - a.min);
  const mapa = new Map<string, { titulo: string; min: number; n: number }>();
  comTempo.forEach(c => {
    const k = c.title.trim().toLowerCase(), x = mapa.get(k) ?? { titulo: c.title.trim(), min: 0, n: 0 };
    x.min += c.minutes ?? 0;
    x.n++;
    mapa.set(k, x);
  });
  const fimGrafico = r === 'semana' ? somarDias(P.ini, 6) : r === 'mes' ? somarDias(P.ini, new Date(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)), 0).getDate() - 1) : P.ini;
  const dias: string[] = [];
  for (let d = P.ini; d <= fimGrafico; d = somarDias(d, 1)) dias.push(d);
  return {
    ...P,
    total,
    meu: soma(comTempo.filter(c => c.user_id === eu)),
    comparado: dif == null ? `sem tempo anotado ${P.pNome}` : Math.abs(dif) < 5 ? `parecido com ${P.pNome}` : `${dif > 0 ? '+' : ''}${dif}% que ${P.pNome}`,
    porPessoa,
    porTarefa: [...mapa.values()].sort((a, b) => b.min - a.min),
    porDia: dias.map(d => ({ dia: d, por: membros.map(m => soma(comTempo.filter(c => c.user_id === m.user_id && diaLocalDe(c.completed_at) === d))) })),
    comTempo: comTempo.length,
    feitas: noPeriodo.length,
  };
}
/* 95 → "1 h 35 min" */
export const fmtMin = (m: number) => {
  const r = Math.round(m), h = Math.floor(r / 60), mm = r % 60;
  return h ? `${h} h${mm ? ` ${mm} min` : ''}` : `${mm} min`;
};

/* ---------- Ideias para a casa (IDEIAS em js/agenda.js do PWA): tarefas prontas por cômodo, com a frequência de costume ---------- */
export type Ideia = { id: string; titulo: string; comodo: string; dias: number };
export const IDEIAS: Ideia[] = (
  [
    ['louca', 'Lavar a louça', 'cozinha', 1], ['lixo', 'Tirar o lixo', 'cozinha', 2], ['fogao', 'Limpar o fogão', 'cozinha', 7], ['micro', 'Limpar o micro-ondas', 'cozinha', 7],
    ['geladeira', 'Limpar a geladeira', 'cozinha', 15], ['coifa', 'Limpar o filtro da coifa', 'cozinha', 30], ['armarios', 'Tirar o vencido dos armários', 'cozinha', 30], ['forno', 'Limpar o forno', 'cozinha', 120],
    ['vaso', 'Lavar o vaso e a pia', 'banheiro', 7], ['box', 'Lavar o box e o chão do banheiro', 'banheiro', 7], ['toalhas', 'Trocar as toalhas de banho', 'banheiro', 3], ['rosto', 'Trocar a toalha de rosto', 'banheiro', 1],
    ['cama', 'Trocar a roupa de cama', 'quartos', 7], ['travesseiros', 'Lavar os travesseiros', 'quartos', 90],
    ['aspirar', 'Aspirar o chão', 'sala', 7], ['po', 'Tirar o pó', 'sala', 7], ['manta', 'Lavar a manta do sofá', 'sala', 15], ['sofa', 'Limpar o sofá', 'sala', 365],
    ['roupa', 'Lavar a roupa', 'servico', 7], ['arcond', 'Limpar o filtro do ar-condicionado', 'servico', 30], ['ventilador', 'Limpar os ventiladores', 'servico', 30], ['vidros', 'Limpar os vidros', 'servico', 90],
    ['varrer', 'Varrer a varanda', 'varanda', 7], ['plantas', 'Regar as plantas', 'varanda', 2],
  ] as [string, string, string, number][]
).map(([id, titulo, comodo, dias]) => ({ id, titulo, comodo, dias }));
export const frequenciaDaIdeia = (n: number) =>
  n === 1 ? 'todo dia' : n === 7 ? 'toda semana' : n === 15 ? 'a cada 15 dias' : n === 30 ? 'todo mês' : n === 365 ? 'uma vez por ano' : n % 30 === 0 ? `a cada ${n / 30} meses` : `a cada ${n} dias`;
/* o cômodo da ideia nesta casa: o mesmo id ou o primeiro com o nome parecido (Quarto do John → quartos) */
export const comodoDaIdeia = (id: string, comodos: { id: string; n: string }[]) =>
  comodos.find(c => c.id === id) ?? comodos.find(c => c.n.toLowerCase().startsWith(id.slice(0, 5))) ?? null;
/* já existe uma aberta com o mesmo nome (no mesmo cômodo, quando ela tem um) */
export const temIdeia = (x: Ideia, ts: Tarefa[], comodo: string | null) =>
  ts.some(t => t.status === 'open' && t.title.toLowerCase() === x.titulo.toLowerCase() && (!comodo || !regraDe(t).c || regraDe(t).c === comodo));
/* a tarefa da ideia (ideaRow do PWA): toda semana cai num dia da semana; mais espaçada vira limpeza por frequência (pede atenção, não atrasa) */
/* a página da ideia (ideaRow do PWA): o dia da semana do cômodo (toda semana), o rodízio (a vez começa no primeiro) ou quem faz */
export function tarefaDaIdeia(x: Ideia, comodo: string | null, hoje: string, q: { wd?: number; rot?: string[] | null; quem?: string | null } = {}) {
  const wd = q.wd ?? new Date(`${hoje}T12:00:00`).getDay(), o: Regra = {};
  if (x.dias === 7) o.w = [wd];
  else if (x.dias >= 15) o.f = true;
  if (comodo) o.c = comodo;
  if (q.rot && q.rot.length >= 2) o.r = q.rot;
  let due = hoje;
  if (x.dias === 7) while (new Date(`${due}T12:00:00`).getDay() !== wd) due = somarDias(due, 1);
  const assigned_to = q.rot && q.rot.length >= 2 ? q.rot[0] : (q.quem ?? null);
  return { title: x.titulo, due_date: due, due_time: null, recurrence_days: x.dias, opts: Object.keys(o).length ? o : null, private: false, assigned_to, subtasks: null };
}
/* uma tarefa por cômodo escolhido; no rodízio, cada cômodo começa com uma pessoa diferente */
export function tarefasDaIdeia(x: Ideia, on: Record<string, number>, hoje: string, quem: 'r' | 'q' | 'v', membros: string[], eu: string) {
  const rot = quem === 'r' && membros.length > 1 ? membros : null;
  return Object.keys(on).map((c, i) =>
    tarefaDaIdeia(x, c, hoje, { wd: x.dias === 7 ? on[c] : undefined, rot: rot ? [...rot.slice(i % rot.length), ...rot.slice(0, i % rot.length)] : null, quem: quem === 'v' ? eu : null }),
  );
}

/* ---------- tarefa com tarefas dentro (js/dentro.js do PWA): a mãe (opts.b) junta as de dentro (opts.in = id da mãe) ----------
   Cada de dentro continua nos dias dela e, na lista, aparece só dentro da mãe; a mãe não tem dia próprio: cai no dia da primeira
   de dentro e não atrasa sozinha. Sem nenhuma de dentro aberta, a mãe é uma tarefa comum. */
export function agrupar(ts: Tarefa[]) {
  const abertas = ts.filter(t => t.status === 'open');
  const maes = new Map(abertas.filter(t => regraDe(t).b).map(t => [t.id, t]));
  const dentro = new Map<string, Tarefa[]>();
  abertas.forEach(t => {
    const m = regraDe(t).in;
    if (typeof m === 'string' && maes.has(m) && !regraDe(t).b) dentro.set(m, [...(dentro.get(m) ?? []), t]);
  });
  const soltas = ts
    .filter(t => !(typeof regraDe(t).in === 'string' && dentro.has(regraDe(t).in as string) && dentro.get(regraDe(t).in as string)!.includes(t)))
    .map(t => {
      const ks = dentro.get(t.id);
      return ks ? { ...t, due_date: ks.reduce((a, k) => (k.due_date < a ? k.due_date : a), ks[0].due_date) } : t;
    });
  return { soltas, dentro };
}

/* marcar um passo (subTimed do PWA): com o cronômetro da tarefa ligado, guarda quanto ele levou desde o passo anterior
   (s = segundos, at = a marca do cronômetro); desmarcar tira o tempo. Sem cronômetro, só marca */
export function marcarComTempo<P extends { id: string; done: boolean; s?: unknown; at?: unknown }>(passos: P[], id: string, cur: number | null): P[] {
  const ult = Math.max(0, ...passos.filter(y => y.done && typeof y.at === 'number').map(y => y.at as number));
  return passos.map(x => {
    if (x.id !== id) return x;
    if (x.done) {
      const { s: _s, at: _at, ...resto } = x;
      return { ...resto, done: false } as P;
    }
    return cur == null ? { ...x, done: true } : { ...x, done: true, at: cur, s: Math.max(0, cur - ult) };
  });
}
/* o tempo do passo feito, como "12 min" (só de 1 minuto para cima) */
export const tempoDoPasso = (p: { done: boolean; s?: unknown }) => (p.done && typeof p.s === 'number' && p.s >= 60 ? `${Math.round(p.s / 60)} min` : null);

/* o histórico na janela da tarefa (taskHistHtml do PWA): quantas vezes foi feita e a última (quem e quando).
   Conta pela própria tarefa e pelo nome, porque a que se repete ganha uma linha nova a cada vez */
const semAcento = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function historicoDaTarefa(t: Pick<Tarefa, 'id' | 'title'>, cs: { task_id: string | null; title: string; user_id: string; completed_at: string }[], desde?: string | null) {
  const nome = semAcento(t.title);
  /* desde: o primeiro dia que o Grátis vê (o mês atual); o de antes fica no Plus */
  const xs = cs.filter(c => (c.task_id === t.id || (!!c.title && semAcento(c.title) === nome)) && (!desde || diaLocalDe(c.completed_at) >= desde)).sort((a, b) => b.completed_at.localeCompare(a.completed_at));
  return xs.length ? { n: xs.length, ultima: xs[0] } : null;
}

/* o banco de tarefas (templates do PWA): a casa toda vê; uses conta quantas vezes foi usada */
export type ModeloTarefa = { id: string; title: string; uses: number | null; recurrence_days: number | null; points?: number | null };
/* as sugestões enquanto escreve o nome: as mais usadas que têm o que foi escrito, sem a que já é o nome inteiro */
export function sugestoesDeTarefa(ms: ModeloTarefa[], texto: string, n = 5) {
  const q = semAcento(texto);
  if (q.length < 2) return [];
  return ms.filter(m => semAcento(m.title).includes(q) && semAcento(m.title) !== q).slice(0, n);
}

/* data e pessoa escritas no nome (parseTaskText do PWA): "lavar o carro sexta 18h com Marcel" vira o nome limpo, o dia, a hora,
   a repetição e quem faz. null quando não há nada para entender */
export function lerTarefaEscrita(texto: string, membros: Membro[], eu: string, hoje: string) {
  const q = lerQuando(texto, hoje);
  let titulo = q.titulo, quem: string | null = null;
  for (const m of membros) {
    if (m.user_id === eu) continue;
    const nome = dobrar(m.display_name.split(' ')[0]);
    const re = new RegExp(`(?:^|\\s)(?:com|para|pra)\\s+(?:a\\s+|o\\s+)?${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s|$)`, 'i');
    const k = dobrar(titulo).match(re);
    if (k && k.index != null) {
      quem = m.user_id;
      titulo = (titulo.slice(0, k.index) + titulo.slice(k.index + k[0].length)).replace(/\s{2,}/g, ' ').trim();
      break;
    }
  }
  if (!q.dia && !q.hora && !q.repete && !quem) return null;
  const nome = membros.find(m => m.user_id === quem)?.display_name.split(' ')[0];
  return { titulo: titulo ? titulo[0].toUpperCase() + titulo.slice(1) : titulo, dia: q.dia, hora: q.hora, repete: q.repete, quem, partes: [...q.partes, ...(nome ? [`com ${nome}`] : [])] };
}

/* põe no formulário o que foi entendido do nome ("lavar o carro sexta 18h com Ana"): o nome limpo, o dia, a hora, a repetição
   (menos no Grátis cheio) e quem faz */
export function comEscrita(x: FormTarefa, w: NonNullable<ReturnType<typeof lerTarefaEscrita>>, travaRepete = false): FormTarefa {
  return {
    ...x,
    titulo: w.titulo || x.titulo,
    ...(w.dia ? { dia: w.dia, semana: [new Date(`${w.dia}T12:00:00`).getDay()], diaMes: Number(w.dia.slice(8, 10)) } : {}),
    ...(w.hora ? { hora: w.hora } : {}),
    ...(travaRepete ? {} : w.repete === 1 ? { repete: 'd' as const, cada: 1 } : w.repete === 7 ? { repete: 'w' as const } : {}),
    ...(w.quem ? { quem: w.quem, soEu: false } : {}),
  };
}
/* uma escolha da pessoa (dia, hora, repete, quem faz, quem vê), nas pílulas ou no "Mais": usa antes o que foi escrito no nome,
   e a escolha vale por cima dele. Senão o nome com "sexta" punha a sexta de volta ao salvar (Gus, 12/12/2026: "mesmo selecionando
   hoje ao salvar ela grava com a sugestão da Mya") */
export function comEscolha(x: FormTarefa, w: ReturnType<typeof lerTarefaEscrita>, p: Partial<FormTarefa>, travaRepete = false): FormTarefa {
  return { ...(w ? comEscrita(x, w, travaRepete) : x), ...p };
}

/* as atrasadas que você pode mudar, para passar de uma vez (moveLate do PWA); a mãe das de dentro fica de fora */
export function atrasadasDe(ts: Tarefa[], hoje: string, eu: string, membros: Membro[]) {
  return ts.filter(t => venceu(t, hoje) && !regraDe(t).b && podeMudar(t, eu, membros));
}
/* a previsão do que falta hoje (todayEstimate do PWA): a média de cada tarefa (as últimas 10 com tempo), menos o cronômetro
   que já rodou. known = quantas têm média; o Hoje mostra só quando todas têm (known === n) */
export function previsaoDoDia(ts: Pick<Tarefa, 'id' | 'title'>[], cs: { title: string; minutes?: number | null }[], jaRodou: (id: string) => number = () => 0) {
  let min = 0, known = 0;
  for (const t of ts) {
    const k = t.title.trim().toLowerCase();
    const xs = cs.filter(c => c.minutes && c.title.trim().toLowerCase() === k).slice(0, 10);
    if (!xs.length) continue;
    known++;
    min += Math.max(0, xs.reduce((a, c) => a + (c.minutes ?? 0), 0) / xs.length - jaRodou(t.id) / 60);
  }
  return known ? { min: Math.max(1, Math.round(min)), known, n: ts.length } : null;
}

/* o Acompanhamento no fim de Tarefas (Gus 25/10): o que você fez nesta semana (de segunda a hoje), a sua parte no que a casa fez
   (o pessoal não entra na casa) e as últimas n semanas para o gráfico, com a média das que já fecharam */
type Conc = { user_id: string; completed_at: string; private?: boolean | null };
export function acompanhamentoDeTarefas(cs: Conc[], eu: string, hoje: string, n = 8) {
  const seg = somarDias(hoje, -((new Date(`${hoje}T12:00:00`).getDay() + 6) % 7));
  const daSemana = (de: string) => cs.filter(c => {
    const d = diaLocalDe(c.completed_at);
    return d >= de && d < somarDias(de, 7);
  });
  const agora = daSemana(seg);
  const minhas = agora.filter(c => c.user_id === eu).length;
  const casa = agora.filter(c => !c.private);
  const parte = casa.length ? casa.filter(c => c.user_id === eu).length / casa.length : null;
  const barras = Array.from({ length: n }, (_, i) => {
    const de = somarDias(seg, -7 * (n - 1 - i));
    const v = daSemana(de).filter(c => c.user_id === eu).length;
    return { rotulo: `${de.slice(8, 10)}/${de.slice(5, 7)}`, v, dica: `${v} ${v === 1 ? 'feita' : 'feitas'} na semana de ${de.slice(8, 10)}/${de.slice(5, 7)}` };
  });
  const fechadas = barras.slice(0, -1);
  const media = fechadas.length ? fechadas.reduce((s, b) => s + b.v, 0) / fechadas.length : 0;
  return { minhas, parte, barras, media };
}
