/* O formulário do hábito (saveGoal_ e o save de cada pronto no PWA), sem tela: confere os campos e monta a linha de goals.
   O erro volta com o campo, para a frase ficar embaixo dele. A dieta tem o seu (montarDieta, em dieta.ts). */
import { corDoHabito } from '@/tema/tokens';
import { hojeStr, somarDias } from '@/lib/datas';
import { lerNumero, nasceu, num, type Habito } from './base';
import { CICLO as CFG_CICLO, CONTRACEPTIVOS } from './ciclo';
import { PRONTOS_LUTA } from './luta';
import { planoSono } from './sono';
import { MODELOS as MODELOS_TREINO } from './treino';

export type FormHabito = {
  kind: string;
  title: string;
  /* a cor do cartão que a pessoa escolheu (CORES_DO_HABITO); vazio = a da sequência */
  cor?: string;
  emoji?: string;
  priv?: boolean;
  why?: string;
  /* do seu jeito */
  target?: string;
  period?: string;
  unit?: string;
  start?: string;
  /* criado por uma parte de meta: o peso e o contar nascem sem alvo ou sem o número de hoje (o primeiro registro vira o início) */
  daMeta?: boolean;
  /* hábito com tarefa: "@nova" cria uma tarefa que se repete (newTask, newTime) */
  taskTitle?: string | null;
  newTask?: string;
  newTime?: string;
  /* água */
  ml?: string;
  cup?: string;
  every?: string;
  from?: string;
  to?: string;
  /* corrida */
  rmode?: 'km' | 'days';
  rt?: string;
  rwd?: number[];
  /* treino */
  gt?: string;
  plan?: { id: string; n: string; wd: number[]; at?: string; ex: string[] }[];
  /* estudo */
  subj?: { id?: string; n: string; wd?: number[]; w?: number }[];
  sh?: string;
  focus?: string;
  pause?: string;
  exam?: string;
  smode?: string;
  rev?: boolean;
  /* respirar */
  cmode?: string;
  cmin?: string;
  cfreq?: string;
  /* luta */
  fpre?: string;
  frounds?: string;
  fmin?: string;
  frest?: string;
  fwd?: number[];
  ft?: string;
  fwarn?: boolean;
  /* leitura */
  pages?: string;
  bt?: string;
  bn?: string;
  ba?: string;
  /* parar de… */
  qdays?: string;
  qcost?: string;
  qsince?: string;
  /* jejum: as horas da janela e os dias na semana */
  jh?: string;
  jd?: string;
  /* ciclo */
  clen?: string;
  cdur?: string;
  clast?: string;
  bct?: string;
  bch?: string;
  /* sono */
  smodeSono?: string;
  bed?: string;
  wake?: string;
  hours?: string;
  days?: number[];
};
/* o que cada pronto já vem preenchido (o PWA abre com os valores mais comuns) */
export const PADRAO_FORM: Record<string, Partial<FormHabito>> = {
  habit: { target: '3', period: 'week', taskTitle: null },
  count: { target: '' },
  number: { unit: 'kg' },
  tasks: { target: '10', period: 'week' },
  water: { ml: '2000', cup: '250', every: '120', from: '08:00', to: '22:00' },
  run: { rmode: 'km', rt: '10', rwd: [] },
  gym: { plan: MODELOS_TREINO.ab.map((p, i) => ({ id: `n${i}`, ...p })), gt: '3' },
  study: { subj: [], sh: '2', focus: '25', pause: '5', smode: 'wd', rev: true },
  calm: { cmode: 'breathe', cmin: '5', cfreq: '1d' },
  fight: { fpre: '3x3', frest: '60', ft: '3', fwd: [], fwarn: true },
  read: { pages: '20' },
  quit: { title: '', qdays: '30', qcost: '' },
  fast: { jh: '16', jd: '5' },
  cycle: { clen: '28', cdur: '5', bct: '', bch: '08:00' },
  sleep: { smodeSono: 'hours', hours: '8', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6] },
};

/* privacidade dos hábitos de saúde (IA-050, R1): estes são sempre "Só eu"; peso e medidas e sono começam "Só eu" e a pessoa
   pode mostrar à casa se quiser */
export const SO_EU_SEMPRE: readonly string[] = ['mood', 'cycle', 'quit', 'fast', 'diet'];
export const SO_EU_PADRAO: readonly string[] = [...SO_EU_SEMPRE, 'number', 'sleep'];
export const soEuPadrao = (kind: string) => SO_EU_PADRAO.includes(kind);

export type ErroForm = { campo: string; frase: string };
type Linha = Partial<Habito> & { kind: string; title: string };
const novoIdCurto = () => Math.random().toString(36).slice(2, 8);
const dias = (L?: number[]) => [...new Set((L || []).map(Number).filter(d => d >= 0 && d <= 6))].sort();

export function montarHabito(f: FormHabito, g0: Habito | null, sozinho: boolean, hoje = hojeStr()): { erro: ErroForm } | { row: Linha; tarefa?: { nome: string; hora?: string | null } } {
  const title = String(f.title || '')
    .trim()
    .slice(0, 60);
  if (!title) return { erro: { campo: 'title', frase: 'Escreva o nome do hábito, como “Ler 20 minutos”.' } };
  const K = f.kind,
    T = lerNumero(f.target),
    priv = !!f.priv || sozinho || SO_EU_SEMPRE.includes(K);
  const base: Linha = {
    kind: K,
    title,
    emoji: f.emoji || null,
    private: priv,
    contrib: 'me',
    contributors: [],
    due: null,
    start_value: null,
    unit: null,
    period: null,
    task_title: null,
    steps: null,
  };
  const cfg0 = g0?.cfg || {};
  let row: Linha,
    tarefa: { nome: string; hora?: string | null } | undefined;
  const erro = (campo: string, frase: string) => ({ erro: { campo, frase } });

  if (K === 'habit' || K === 'count' || K === 'number' || K === 'tasks') {
    const semAlvo = !!f.daMeta && (K === 'number' || K === 'count');
    if (T == null && !semAlvo) return erro('target', K === 'number' ? 'Diga aonde quer chegar.' : 'Escreva quanto quer alcançar, como 12.');
    if (K !== 'number' && T != null && T <= 0) return erro('target', 'Escreva um valor maior que zero.');
    if ((K === 'habit' || K === 'tasks') && !(T != null && T >= 1 && T <= 9999)) return erro('target', 'Escolha um número de 1 a 9999.');
    const st = lerNumero(f.start);
    if (K === 'number' && st == null && !f.daMeta) return erro('start', 'Diga quanto está hoje, como 80.');
    const per = ['day', 'week', 'month'].includes(f.period || '') ? (K === 'tasks' && f.period === 'day' ? 'week' : f.period!) : 'week';
    row = {
      ...base,
      target: T,
      start_value: K === 'number' || K === 'count' ? st : null,
      unit: K === 'count' || K === 'number' ? String(f.unit || '').trim().slice(0, 20) || null : K === 'tasks' ? (f.unit === 'pts' ? 'pts' : null) : null,
      period: K === 'habit' || K === 'tasks' ? per : null,
      task_title: K === 'habit' ? (f.taskTitle && f.taskTitle !== '@nova' ? f.taskTitle : null) : null,
    };
    if (K === 'habit' && f.taskTitle === '@nova' && !g0) {
      const nome = String(f.newTask ?? title)
        .trim()
        .slice(0, 80);
      if (!nome) return erro('newTask', 'Dê um nome para a tarefa, como “Ler 10 páginas”.');
      tarefa = { nome, hora: /^\d{2}:\d{2}$/.test(f.newTime || '') ? f.newTime : null };
    }
  } else if (K === 'water') {
    const ml = Math.round(num(lerNumero(f.ml) ?? 2000)),
      cup = Math.round(num(lerNumero(f.cup) ?? 250)),
      every = Math.round(num(lerNumero(f.every) ?? 120));
    if (!(ml >= 500 && ml <= 6000)) return erro('ml', 'Escolha quanto beber por dia, de 500 a 6000 ml.');
    if (!(cup >= 50 && cup <= 2000)) return erro('cup', 'Escolha o tamanho do copo, de 50 a 2000 ml.');
    if (every && !(every >= 15 && every <= 720)) return erro('every', 'Escolha um lembrete de 15 minutos até 12 horas.');
    const from = f.from || '08:00',
      to = f.to || '22:00';
    if (every && to <= from) return erro('to', 'O fim dos lembretes precisa ser depois do começo.');
    row = { ...base, target: ml, unit: 'ml', period: 'day', cfg: { ...cfg0, cup, every, from, to } };
  } else if (K === 'mood') {
    row = { ...base, target: 7, period: 'week', private: true, cfg: { ...cfg0 } };
  } else if (K === 'run') {
    const mode = f.rmode === 'days' ? 'days' : 'km',
      wd = dias(f.rwd),
      t = mode === 'days' && wd.length ? wd.length : num(lerNumero(f.rt));
    if (!(t > 0 && t <= (mode === 'days' ? 7 : 300))) return erro('rt', mode === 'days' ? 'Escolha de 1 a 7 dias por semana.' : 'Escolha o alvo da semana, até 300 km.');
    row = { ...base, target: t, unit: mode === 'days' ? 'dias' : 'km', period: 'week', cfg: { ...cfg0, mode, wd: wd.length ? wd : undefined } };
  } else if (K === 'gym') {
    const exAll: { id: string; n: string }[] = ((cfg0.ex as { id: string; n: string }[]) || []).slice();
    const idDe = (n: string) => {
      let x = exAll.find(o => o.n.toLowerCase() === n.toLowerCase());
      if (!x) exAll.push((x = { id: novoIdCurto(), n }));
      return x.id;
    };
    const L = (f.plan || [])
      .map(p => ({
        id: p.id || novoIdCurto(),
        n: String(p.n || '')
          .trim()
          .slice(0, 30),
        wd: dias(p.wd),
        at: /^\d{2}:\d{2}$/.test(p.at || '') ? p.at : '',
        ex: [...new Set((p.ex || []).map(x => String(x).trim().slice(0, 40)).filter(Boolean))].slice(0, 15),
      }))
      .filter(p => p.n)
      .slice(0, 7);
    if (!L.length) return erro('plan', 'Crie pelo menos um treino.');
    const plan = L.map(p => ({ id: p.id, n: p.n, wd: p.wd, ...(p.at && p.wd.length ? { at: p.at } : {}), ex: p.ex.map(idDe) }));
    const d = new Set(plan.flatMap(p => p.wd)).size,
      t = d || Math.round(num(lerNumero(f.gt)));
    if (!(t >= 1 && t <= 7)) return erro('gt', 'Escolha de 1 a 7 treinos por semana.');
    row = { ...base, target: t, unit: 'treinos', period: 'week', cfg: { ...cfg0, ex: exAll.slice(-80), plan } };
  } else if (K === 'study') {
    const old = (cfg0.subj as { id: string; n: string }[]) || [];
    const list = (f.subj || [])
      .map(x => ({
        n: String(x.n || '')
          .trim()
          .slice(0, 40),
        wd: dias(x.wd),
        w: Math.min(3, Math.max(1, Math.round(num(x.w) || 1))),
        id: x.id,
      }))
      .filter(x => x.n)
      .slice(0, 10);
    if (!list.length) return erro('subj', 'Escreva pelo menos uma matéria e toque no +.');
    const H = num(lerNumero(f.sh ?? '2')),
      FO = Math.round(num(lerNumero(f.focus ?? '25'))),
      PA = Math.round(num(lerNumero(f.pause ?? '5')));
    if (!(H > 0 && H <= 16)) return erro('sh', 'Escolha as horas por dia, até 16.');
    if (!(FO >= 5 && FO <= 90)) return erro('focus', 'O foco pode ser de 5 a 90 minutos.');
    if (!(PA >= 1 && PA <= 30)) return erro('pause', 'A pausa pode ser de 1 a 30 minutos.');
    const subj = list.map(({ n, wd, w, id }) => {
      const o = old.find(y => y.id === id || y.n.toLowerCase() === n.toLowerCase());
      return { id: o ? o.id : novoIdCurto(), n, ...(wd.length ? { wd } : {}), ...(w > 1 ? { w } : {}) };
    });
    const exam = f.exam && f.exam >= hoje ? f.exam : null,
      cyc = f.smode === 'cycle';
    const modo = cyc ? { mode: 'cycle', c0: cfg0.mode === 'cycle' && cfg0.c0 ? cfg0.c0 : hoje } : { mode: 'wd' };
    row = { ...base, target: H, unit: 'h', period: 'day', due: exam, cfg: { ...cfg0, subj, focus: FO, pause: PA, exam, ...modo, rev: f.rev === false ? false : undefined } };
  } else if (K === 'calm') {
    const min = Math.round(num(lerNumero(f.cmin ?? '5'))),
      mode = f.cmode === 'meditate' ? 'meditate' : 'breathe';
    if (!(min >= 1 && min <= 60)) return erro('cmin', 'Escolha de 1 a 60 minutos.');
    const [target, period] = f.cfreq === '5w' ? [5, 'week'] : f.cfreq === '2d' ? [2, 'day'] : [1, 'day'];
    row = { ...base, target, unit: 'vezes', period, cfg: { ...cfg0, mode, min } };
  } else if (K === 'fight') {
    let rounds: number, work: number;
    if (f.fpre === '?') {
      rounds = Math.round(num(lerNumero(f.frounds)));
      work = Math.round(num(lerNumero(f.fmin)) * 60);
    } else [rounds, work] = PRONTOS_LUTA[f.fpre || '3x3'] || PRONTOS_LUTA['3x3'];
    if (!(rounds >= 1 && rounds <= 30)) return erro('frounds', 'Escolha de 1 a 30 rounds.');
    if (!(work >= 30 && work <= 1200)) return erro('fmin', 'Cada round precisa ter de 0,5 a 20 minutos.');
    const wd = dias(f.fwd),
      rest = [30, 60, 120].includes(Number(f.frest)) ? Number(f.frest) : 60,
      t = wd.length || ([2, 3, 5].includes(Number(f.ft)) ? Number(f.ft) : 3);
    row = { ...base, target: t, unit: 'dias', period: 'week', cfg: { ...cfg0, rounds, work, rest, warn: f.fwarn !== false, wd: wd.length ? wd : undefined } };
  } else if (K === 'read') {
    const t = Math.round(num(lerNumero(f.pages ?? '20')));
    if (!(t >= 1 && t <= 500)) return erro('pages', 'Escolha de 1 a 500 páginas por dia.');
    const books = ((cfg0.books as unknown[]) || []).slice() as { id: string; t: string; n?: number; at: number }[];
    let cur = (cfg0.cur as string | null) ?? null;
    const bt = String(f.bt || '')
        .trim()
        .slice(0, 80),
      bn = Math.round(num(lerNumero(f.bn))),
      ba = Math.round(num(lerNumero(f.ba)));
    if (!g0 && bt) {
      if (bn && ba > bn) return erro('ba', 'A página atual passa do total do livro.');
      const b = { id: novoIdCurto(), t: bt, ...(bn > 0 ? { n: bn } : {}), at: Math.max(0, ba) };
      books.push(b);
      cur = b.id;
    }
    row = { ...base, target: t, unit: 'páginas', period: 'day', cfg: { ...cfg0, books, cur } };
  } else if (K === 'quit') {
    const t = Math.round(num(lerNumero(f.qdays ?? '30'))),
      custo = f.qcost?.trim() ? lerNumero(f.qcost.replace(/r\$\s*/i, '')) : 0;
    if (!(t >= 1 && t <= 3650)) return erro('qdays', 'Escolha de 1 a 3650 dias.');
    if (custo == null || custo < 0 || custo > 10000) return erro('qcost', 'Escreva quanto gastava por dia, como 12,50.');
    /* o dia em que parou: o que a pessoa escolheu (também ao editar: registrou dias depois de parar, Gus 02/11) */
    const since = f.qsince && f.qsince <= hoje ? f.qsince : (cfg0.since as string) || hoje;
    row = { ...base, target: t, unit: 'dias', period: null, private: true, cfg: { ...cfg0, since, cost: custo || undefined } };
  } else if (K === 'fast') {
    const h = Math.round(num(lerNumero(f.jh ?? '16'))),
      d = Math.round(num(lerNumero(f.jd ?? '5')));
    if (!(h >= 8 && h <= 72)) return erro('jh', 'Escolha de 8 a 72 horas de jejum.');
    if (!(d >= 1 && d <= 7)) return erro('jd', 'Escolha de 1 a 7 dias na semana.');
    row = { ...base, target: d, unit: 'dias', period: 'week', private: true, cfg: { ...cfg0, h, on: (cfg0.on as string | null) ?? null } };
  } else if (K === 'cycle') {
    const len = Math.round(num(lerNumero(f.clen ?? '28'))),
      dur = Math.round(num(lerNumero(f.cdur))) || 5;
    if (!(len >= 20 && len <= 45)) return erro('clen', 'O ciclo costuma ter de 20 a 45 dias.');
    if (f.bct === 'pill' && !/^\d{2}:\d{2}$/.test(f.bch || '08:00')) return erro('bch', 'Confira o horário da pílula, como 08:00.');
    const last = !g0 && f.clast && f.clast <= hoje ? f.clast : null;
    const bc = f.bct && CONTRACEPTIVOS[f.bct] ? { t: f.bct, ...(f.bct === 'pill' ? { h: f.bch || '08:00' } : {}) } : null;
    row = {
      ...base,
      target: len,
      unit: 'dias',
      private: true,
      cfg: { ...CFG_CICLO, ...cfg0, len, dur, bc, next: (cfg0.next as string | null) || (last ? somarDias(last, len) : null) },
    };
  } else if (K === 'sleep') {
    const p = planoSono({ smode: f.smodeSono, bed: f.bed, wake: f.wake, hours: f.hours });
    if (f.smodeSono !== 'times' && !(num(lerNumero(f.hours)) >= 4 && num(lerNumero(f.hours)) <= 12)) return erro('hours', 'Escreva quantas horas de sono, de 4 a 12.');
    const d = dias(f.days ?? [0, 1, 2, 3, 4, 5, 6]);
    if (!d.length) return erro('days', 'Escolha pelo menos um dia.');
    if (p.hours < 4 || p.hours > 12) return erro(f.smodeSono === 'times' ? 'bed' : 'wake', `Confira os horários: a noite precisa ter de 4 a 12 h de sono.`);
    row = { ...base, target: p.hours, unit: 'h', period: 'week', sleep: { mode: f.smodeSono === 'times' ? 'times' : 'hours', bed: p.bed, wake: p.wake, days: d } };
  } else return erro('kind', 'Escolha o tipo do hábito.');

  /* o porquê fica junto da configuração */
  const why = String(f.why ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 140);
  const c = { ...(row.cfg || (g0 ? cfg0 : {})) };
  if (why) c.why = why;
  else delete c.why;
  const cor = corDoHabito(f.cor);
  if (cor) c.cor = cor;
  else delete c.cor;
  if (Object.keys(c).length) row.cfg = c;
  return { row, tarefa };
}

/* o formulário a partir de um hábito (para editar) */
export function formDe(g: Habito): FormHabito {
  const c = g.cfg || {},
    s = (v: unknown) => (v == null ? '' : String(v).replace('.', ','));
  const f: FormHabito = { kind: g.kind, title: g.title, emoji: g.emoji || undefined, priv: !!g.private, why: c.why || '', cor: corDoHabito(c.cor) ?? '', target: s(g.target), period: g.period || 'week', unit: g.unit || '', start: s(g.start_value), taskTitle: g.task_title };
  if (g.kind === 'water') Object.assign(f, { ml: s(g.target), cup: s(c.cup ?? 250), every: s(c.every ?? 120), from: c.from || '08:00', to: c.to || '22:00' });
  if (g.kind === 'run') Object.assign(f, { rmode: c.mode === 'days' ? 'days' : 'km', rt: s(g.target), rwd: c.wd || [] });
  if (g.kind === 'gym') Object.assign(f, { gt: s(g.target), plan: ((c.plan as { id: string; n: string; wd: number[]; at?: string; ex: string[] }[]) || []).map(p => ({ ...p, ex: p.ex.map(id => ((c.ex as { id: string; n: string }[]) || []).find(x => x.id === id)?.n || id) })) });
  if (g.kind === 'study') Object.assign(f, { subj: c.subj || [], sh: s(g.target), focus: s(c.focus ?? 25), pause: s(c.pause ?? 5), exam: c.exam || '', smode: c.mode === 'cycle' ? 'cycle' : 'wd', rev: c.rev !== false });
  if (g.kind === 'calm') Object.assign(f, { cmode: c.mode || 'breathe', cmin: s(c.min ?? 5), cfreq: g.period === 'week' ? '5w' : num(g.target) >= 2 ? '2d' : '1d' });
  if (g.kind === 'fight') {
    const pre = Object.entries(PRONTOS_LUTA).find(([, v]) => v[0] === c.rounds && v[1] === c.work)?.[0];
    Object.assign(f, { fpre: pre || '?', frounds: s(c.rounds ?? 3), fmin: s((c.work ?? 180) / 60), frest: s(c.rest ?? 60), fwd: c.wd || [], ft: s(g.target), fwarn: c.warn !== false });
  }
  if (g.kind === 'read') Object.assign(f, { pages: s(g.target) });
  if (g.kind === 'quit') Object.assign(f, { qdays: s(g.target), qcost: c.cost ? s(c.cost) : '', qsince: String(c.since || '') || nasceu(g, hojeStr()) });
  if (g.kind === 'fast') Object.assign(f, { jh: s(c.h ?? 16), jd: s(g.target) });
  if (g.kind === 'cycle') Object.assign(f, { clen: s(c.len ?? 28), cdur: s(c.dur ?? 5), bct: c.bc?.t || '', bch: c.bc?.h || '08:00' });
  if (g.kind === 'sleep') {
    const sl = { mode: 'hours', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6], ...(g.sleep || {}) };
    Object.assign(f, { smodeSono: sl.mode, bed: sl.bed, wake: sl.wake, hours: s(g.target), days: sl.days });
  }
  return f;
}
