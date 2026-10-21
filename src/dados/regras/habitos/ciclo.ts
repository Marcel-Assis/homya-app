/* Ciclo menstrual (js/ciclo.js, kind 'cycle', sempre "Só eu"): cada dia é um registro com o fluxo em amount (0 a 3) e o resto em info
   ({ sp escape, s sintomas, h humor, mu muco, t temperatura, sx, ov, pg, bc tomou, n nota }). cfg = CICLO. A previsão é estimativa. */
import { diasEntre, somarDias } from '../../../lib/datas';
import { cfgDe, num, type Ctx, type Entrada, type Habito } from './base';
import { KIT } from './progresso';

export type Contraceptivo = { t: 'pill' | 'patch' | 'ring' | 'shot'; f?: string; p?: boolean; e?: number; h?: string };
export const CICLO = {
  len: 28,
  dur: 5,
  warn: false,
  fw: false,
  next: null as string | null,
  mode: 'track',
  bc: null as Contraceptivo | null,
  bcw: false,
  sym: [] as string[],
  ended: null as string | null,
};
export const FLUXOS: [string, string][] = [
  ['0', 'Não'],
  ['1', 'Leve'],
  ['2', 'Médio'],
  ['3', 'Intenso'],
];
export const SINTOMAS: [string, string][] = [
  ['col', 'Cólica'],
  ['cab', 'Dor de cabeça'],
  ['inc', 'Inchaço'],
  ['sei', 'Seios sensíveis'],
  ['acn', 'Acne'],
  ['can', 'Cansaço'],
  ['cos', 'Dor nas costas'],
  ['enj', 'Enjoo'],
  ['doc', 'Vontade de doce'],
  ['ins', 'Insônia'],
];
export const HUMORES_CICLO: [string, string][] = [
  ['ale', 'Alegria'],
  ['cal', 'Calma'],
  ['ene', 'Energia'],
  ['sen', 'Sensibilidade'],
  ['irr', 'Irritação'],
  ['tri', 'Tristeza'],
  ['ans', 'Ansiedade'],
];
export const MUCOS: [string, string][] = [
  ['sec', 'Seco'],
  ['peg', 'Pegajoso'],
  ['cre', 'Cremoso'],
  ['aqu', 'Aquoso'],
  ['cla', 'Clara de ovo'],
];
export const CONTRACEPTIVOS: Record<string, [string, string, string]> = {
  pill: ['Pílula', 'Tomar a pílula', 'Tomei a pílula'],
  patch: ['Adesivo', 'Trocar o adesivo', 'Troquei o adesivo'],
  ring: ['Anel', 'Colocar o anel', 'Coloquei o anel'],
  shot: ['Injeção', 'Tomar a injeção', 'Tomei a injeção'],
};
export const AVISO_CICLO = 'A previsão é uma estimativa e não é método para evitar gravidez.';

export const cfgCiclo = (g: Habito) => cfgDe(g, CICLO);
export const meusDias = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu);
export const diaDoCiclo = (g: Habito, c: Ctx, d: string): Entrada | null => meusDias(g, c).find(e => e.on_day === d) || null;
const comFluxo = (g: Habito, c: Ctx) =>
  [
    ...new Set(
      meusDias(g, c)
        .filter(e => num(e.amount) > 0)
        .map(e => e.on_day),
    ),
  ].sort();
export const nomeDoSintoma = (k: string) => (k.startsWith('*') ? k.slice(1) : (SINTOMAS.find(x => x[0] === k) || [, k])[1]);
export const listaDeSintomas = (g: Habito) => [...SINTOMAS, ...(cfgCiclo(g).sym || []).map(n => ['*' + n, n] as [string, string])];

/* anticoncepcional do dia: o que fazer (ou null). pílula todo dia (p = pausa de 7 a cada 21), adesivo troca a cada 7 (3 semanas e 1 sem),
   anel 21 dias com ele e 7 sem, injeção a cada e dias (30 ou 90), contando de f (o 1º dia da cartela, do adesivo, do anel ou a última injeção) */
export function contraceptivoDoDia(cf: { bc: Contraceptivo | null }, dia: string) {
  const b = cf.bc;
  if (!b || !CONTRACEPTIVOS[b.t]) return null;
  const i = b.f ? diasEntre(b.f, dia) : 0;
  if (i < 0) return null;
  const m = i % 28;
  if (b.t === 'pill') return b.p && b.f && m >= 21 ? null : CONTRACEPTIVOS.pill[1];
  if (!b.f) return null;
  if (b.t === 'patch') return m < 21 && m % 7 === 0 ? CONTRACEPTIVOS.patch[1] : m === 21 ? 'Tirar o adesivo' : null;
  if (b.t === 'ring') return m === 0 ? CONTRACEPTIVOS.ring[1] : m === 21 ? 'Tirar o anel' : null;
  return i % (num(b.e) || 30) === 0 ? CONTRACEPTIVOS.shot[1] : null;
}

export type InfoCiclo = {
  starts: string[];
  runs: number[];
  gaps: number[];
  len: number;
  dur: number;
  last: string | null;
  next: string | null;
  day: number;
  late: number;
  today: boolean;
  irregular: boolean;
  ov: string | null;
  fert: [string, string] | null;
  pms: [string, string] | null;
  phase: string;
  inRun: boolean;
  set: Set<string>;
};
export function infoCiclo(g: Habito, c: Ctx): InfoCiclo {
  const cf = cfgCiclo(g),
    ds = comFluxo(g, c),
    set = new Set(ds),
    t0 = c.hoje;
  const starts = ds.filter(d => !set.has(somarDias(d, -1)) && !set.has(somarDias(d, -2))); // um dia sem marcar no meio não começa outro ciclo
  const allGaps = starts.slice(1).map((d, i) => diasEntre(starts[i], d)),
    gaps = allGaps.filter(n => n >= 18 && n <= 50).slice(-6);
  const runOf = (s: string) => {
    let n = 0,
      d = s;
    while (set.has(d) || set.has(somarDias(d, 1))) {
      if (set.has(d)) n = diasEntre(s, d) + 1;
      d = somarDias(d, 1);
    }
    return n;
  };
  const runs = starts.map(runOf),
    runsOk = runs.filter(n => n > 0 && n <= 12).slice(-6);
  const len = gaps.length >= 1 && starts.length >= 2 ? Math.round(gaps.reduce((a, x) => a + x, 0) / gaps.length) : num(cf.len) || 28;
  const dur = runsOk.length ? Math.round(runsOk.reduce((a, x) => a + x, 0) / runsOk.length) : num(cf.dur) || 5;
  const last = starts.at(-1) || null,
    next = last ? somarDias(last, len) : null;
  const late = next && next < t0 && !set.has(t0) ? diasEntre(next, t0) : 0,
    day = last ? diasEntre(last, t0) + 1 : 0;
  const recent = allGaps.slice(-6),
    irregular = recent.length >= 3 && (Math.max(...recent) - Math.min(...recent) >= 8 || recent.some(n => n < 21 || n > 35));
  const ov = next ? somarDias(next, -14) : null,
    fert: [string, string] | null = ov ? [somarDias(ov, -5), somarDias(ov, 1)] : null,
    pms: [string, string] | null = next ? [somarDias(next, -5), somarDias(next, -1)] : null;
  const inRun = !!last && (set.has(t0) || (day <= (runs.at(-1) || 0) && day > 0));
  const phase = !last
    ? ''
    : inRun
      ? 'Menstruação'
      : late
        ? `Atrasada ${late} dia${late === 1 ? '' : 's'}`
        : t0 === ov
          ? 'Ovulação (estimada)'
          : fert && t0 >= fert[0] && t0 <= fert[1]
            ? 'Janela fértil (estimada)'
            : fert && t0 < fert[0]
              ? 'Fase folicular'
              : pms && t0 >= pms[0]
                ? 'TPM provável'
                : 'Fase lútea';
  return { starts, runs, gaps: allGaps, len, dur, last, next, day, late, today: set.has(t0), irregular, ov, fert, pms, phase, inRun, set };
}
/* menstruação em andamento: começou há pouco, ontem teve fluxo, hoje ainda não, e a pessoa não disse que terminou */
export const menstruacaoAberta = (g: Habito, c: Ctx, I = infoCiclo(g, c)) =>
  !!I.last && !I.today && I.day >= 2 && I.day <= 10 && I.set.has(somarDias(c.hoje, -1)) && cfgCiclo(g).ended !== I.last;
/* o que o Hoje pede (só quando há ação): anticoncepcional do dia; a menstruação continua?; deve vir hoje ou atrasou até 7 dias */
export function pedidoDoCiclo(g: Habito, c: Ctx): { k: 'bc' | 'flow'; t: string } | null {
  const cf = cfgCiclo(g),
    e = diaDoCiclo(g, c, c.hoje),
    bc = contraceptivoDoDia(cf, c.hoje);
  if (bc && !e?.info?.bc) return { k: 'bc', t: `${bc}${cf.bc?.t === 'pill' && cf.bc.h ? ` · ${cf.bc.h}` : ''}` };
  const I = infoCiclo(g, c);
  if (menstruacaoAberta(g, c, I)) return { k: 'flow', t: 'Ainda menstruada hoje?' };
  if (I.next && !I.today && I.next <= c.hoje && I.late <= 7 && !I.inRun)
    return { k: 'flow', t: I.late ? `Atrasou ${I.late} dia${I.late === 1 ? '' : 's'}. Começou?` : 'Deve vir hoje. Começou?' };
  return null;
}
/* tira do info o que está vazio; sem nada, null (o registro sem fluxo e sem nada anotado se apaga) */
export const limparInfo = (info: Record<string, any> | null | undefined) => {
  const o: Record<string, any> = {};
  Object.entries(info || {}).forEach(([k, v]) => {
    if (v === '' || v == null || v === false || (Array.isArray(v) && !v.length)) return;
    o[k] = v;
  });
  return Object.keys(o).length ? o : null;
};
/* ciclos completos (início, duração do ciclo, dias de menstruação, sintomas mais comuns), do mais novo ao mais velho */
export function historicoCiclo(g: Habito, c: Ctx, I = infoCiclo(g, c)) {
  const es = meusDias(g, c);
  return I.starts
    .map((s, i) => {
      const end = I.starts[i + 1] || null,
        sy: Record<string, number> = {};
      es.filter(e => e.on_day >= s && (!end || e.on_day < end)).forEach(e => ((e.info?.s as string[]) || []).forEach(k => (sy[k] = (sy[k] || 0) + 1)));
      return {
        s,
        len: end ? diasEntre(s, end) : null,
        run: I.runs[i],
        sym: Object.entries(sy)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(x => x[0]),
      };
    })
    .reverse();
}

KIT.cycle = {
  prog: (g, c) => {
    const I = infoCiclo(g, c),
      left = I.next ? diasEntre(c.hoje, I.next) : null,
      A = pedidoDoCiclo(g, c);
    return {
      cur: I.day,
      alvo: I.len,
      pct: I.day ? Math.min(1, I.day / I.len) : 0,
      val: I.day ? `Dia ${I.day}` : '—',
      de: I.day ? `~${I.len} dias` : '',
      log: meusDias(g, c).map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      periodo: false,
      falta: A
        ? A.t
        : I.today
          ? 'menstruada hoje'
          : I.late
            ? `atrasou ${I.late} dia${I.late === 1 ? '' : 's'}`
            : left == null
              ? 'marque o 1º dia para prever'
              : left === 0
                ? 'deve vir hoje'
                : `próxima em ~${left} dia${left === 1 ? '' : 's'}`,
    };
  },
  hoje: (g, c) => !!pedidoDoCiclo(g, c),
};
