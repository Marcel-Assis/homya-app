/* O Anotar também registra nos hábitos (Gus, 25/10: "comi uma coxinha" entra como fora do plano), sem tela e sem rede
   (testado em __tests__/anotar-habitos.test.ts). Lê uma parte do texto e diz em qual dos seus hábitos ativos ela entra e o quê:
   - Dieta: "comi uma coxinha", "almocei 200 g de arroz", "lanchei barra de proteína 180 kcal" → fora do plano, com as kcal da base.
   - Água: "bebi 500 ml", "tomei 2 copos de água", "1,5 L de água" → soma no dia (sem número, um copo).
   - Corrida: "corri 5 km em 30 min" → a corrida de hoje, com o ritmo.
   - Leitura: "li 20 páginas", "li até a página 120" → no livro de agora.
   - Sono: "dormi 7h", "dormi das 23h às 7h" → a noite de hoje.
   - Estudo: "estudei 40 min de matemática" → na matéria do nome (ou na da vez).
   - Do seu jeito (hábito, contar, peso e medidas): pelo nome do hábito, como "meditei" no "Meditar" ou "peso 80,5" no "Peso".
   Valor em reais ("comi coxinha 8 reais") fica para o gasto. Sem hábito que case, devolve null e a parte segue para os outros tipos. */
import { dobrar } from '../anotar';
import { buscarAlimentos, daBase, nutrientes, type ItemBase } from './alimentos';
import { aguaDoDia, AGUA, ml } from './agua';
import { cfgDe, duracao, fmt, lerNumero, num, type Ctx, type Habito } from './base';
import { km, ritmo } from './corrida';
import type { Extra } from './dieta';
import { ESTUDO, daVez, hm } from './estudo';
import { livroAtual, paginas } from './leitura';
import { meusAtivos } from './progresso';
import { horasDeSono } from './sono';

export type AcaoHabito =
  | { k: 'fora'; xs: Extra[] }
  | { k: 'agua'; ml: number }
  | { k: 'corrida'; km: number; min: number }
  | { k: 'paginas'; n: number; pg: number | null; livro: string | null }
  | { k: 'sono'; h: number; bed: string | null; wake: string | null }
  | { k: 'estudo'; min: number; sid: string | null }
  | { k: 'numero'; n: number }
  | { k: 'marcar'; n: number };
/* o que a parte vira no hábito: titulo e detalhe para "O que eu entendi"; falta: a frase que diz como escrever (não grava) */
export type LeituraHabito = { goal: string; nome: string; titulo: string; detalhe: string; ja: boolean; falta: string | null; acao: AcaoHabito };

const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const N = '(\\d+(?:[.,]\\d+)?)';
const POR_EXTENSO: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, meio: 0.5, meia: 0.5 };
const numero = (s: string | undefined) => (s == null ? NaN : (POR_EXTENSO[s] ?? num(lerNumero(s))));
/* "1h30", "1 hora e meia", "45 min", "1,5 h" → minutos (0: não achou) */
export function lerMinutos(f: string) {
  let m = f.match(new RegExp(`${N}\\s*h(?:oras?|rs?)?(?:\\s*(?:e\\s*)?(\\d{1,2})\\s*(?:min(?:utos)?)?|\\s*e\\s*meia)?(?![a-z])`));
  if (m) return Math.round(numero(m[1]) * 60 + (m[2] ? +m[2] : /e\s*meia/.test(m[0]) ? 30 : 0));
  m = f.match(/(\d{1,3}):(\d{2})(?!\d)/);
  if (m) return +m[1] + +m[2] / 60;
  m = f.match(/(\d+)\s*(?:min(?:utos)?|m)(?![a-z])/);
  return m ? +m[1] : 0;
}
const relogio = (h: string, m?: string) => `${String(+h % 24).padStart(2, '0')}:${m ?? '00'}`;

/* ---------- dieta: o que comeu fora do plano ---------- */
const COMI = /^(?:eu\s+)?(?:comi|almocei|jantei|lanchei|belisquei|tomei\s+caf[eé]\s+com)\s+(.+)$/;
const ARTIGO = /^(?:um|uma|uns|umas|o|a|os|as|meu|minha)\s+/;
function lerComida(resto: string) {
  let t = resto.replace(/\s*(\d+)\s*kcal\b/, '').trim();
  const kcal = +(resto.match(/(\d+)\s*kcal\b/)?.[1] ?? 0);
  let q = NaN,
    u: 'g' | 'ml' | 'un' | null = null;
  const m = t.match(new RegExp(`^(${N.slice(1, -1)}|um|uma|dois|duas|tres|quatro|cinco|meio|meia)\\s*(g|gramas?|ml|fatias?|unidades?|un)?\\s+(?:de\\s+)?(.+)$`));
  if (m) {
    q = numero(m[1]);
    u = m[2] ? (/^g/.test(m[2]) ? 'g' : m[2] === 'ml' ? 'ml' : 'un') : null;
    t = m[3];
  }
  t = t.replace(ARTIGO, '').trim();
  return { nome: t, q, u, kcal };
}
/* o alimento da base pelo nome escrito: igual, no singular ("coxinhas") ou o primeiro que começa assim */
function achar(nome: string): ItemBase | null {
  const sing = dobrar(nome)
    .split(' ')
    .map(w => (w.length < 4 ? w : w.replace(/[ao]es$/, 'ao').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/s$/, '')))
    .join(' ');
  return daBase(nome) ?? daBase(sing) ?? buscarAlimentos(nome, 1).find(x => dobrar(x.n).startsWith(dobrar(sing))) ?? null;
}
function fora(g: Habito, resto: string, bruto: string): LeituraHabito {
  const { nome, q, u, kcal } = lerComida(resto),
    b = achar(nome),
    medida = b?.u ?? u ?? 'un';
  /* a quantidade na medida do alimento: "2 coxinhas" são 2 un; "200 g" de pão francês são 4 un (50 g cada); sem número, a porção */
  let qn = q > 0 ? q : b ? (medida === 'un' ? 1 : b.q) : 1;
  if (b && q > 0) {
    if (b.u === 'un' && u === 'g' && b.w) qn = Math.round((q / b.w) * 10) / 10;
    else if (b.u !== 'un' && (u === null || u === 'un')) qn = b.q * q;
  }
  const m = b ? nutrientes(b, qn) : { k: 0, p: 0, c: 0, g: 0 },
    k = kcal > 0 ? kcal : m.k,
    n = maiuscula(b ? b.n : nome).slice(0, 30);
  const x: Extra = { id: Math.random().toString(36).slice(2, 7), n, q: qn, u: medida, k, p: m.p, c: m.c, g: m.g };
  const falta = !nome
    ? 'Escreva o que comeu, como "comi uma coxinha".'
    : k > 0 && k <= 5000
      ? null
      : k > 5000
        ? 'Confira as kcal, de 1 a 5.000.'
        : `O Homya não conhece "${nome}": escreva as kcal, como "${dobrar(bruto).trim()} 200 kcal".`;
  return { goal: g.id, nome: g.title, titulo: n, detalhe: k > 0 ? `${fmt(k)} kcal fora do plano` : 'fora do plano · kcal a anotar', ja: false, falta, acao: { k: 'fora', xs: [x] } };
}

/* ---------- água ---------- */
function agua(g: Habito, c: Ctx, f: string): LeituraHabito | null {
  const copo = num(g.cfg?.cup) || AGUA.cup;
  const m = f.match(new RegExp(`${N}\\s*(ml|l|litros?|copos?|garrafas?)(?![a-z])`));
  let v = 0;
  if (m) v = /^l/.test(m[2]) ? numero(m[1]) * 1000 : /^copo/.test(m[2]) ? numero(m[1]) * copo : /^garrafa/.test(m[2]) ? numero(m[1]) * 500 : numero(m[1]);
  else {
    const e = f.match(/(um|uma|dois|duas|tres|quatro|cinco|meio|meia)\s+(copos?|garrafas?|litros?)/);
    if (e) v = numero(e[1]) * (/^copo/.test(e[2]) ? copo : /^garrafa/.test(e[2]) ? 500 : 1000);
    else if (/(?:^|\s)(?:bebi|tomei)\s/.test(f) || /^agua$/.test(f)) v = copo;
  }
  if (!(v > 0)) return null;
  const novo = aguaDoDia(g, c, c.hoje) + v;
  return {
    goal: g.id,
    nome: g.title,
    titulo: `${ml(v)} de água`,
    detalhe: `fica ${ml(novo)} hoje${num(g.target) ? ` de ${ml(num(g.target))}` : ''}`,
    ja: false,
    falta: v > 10000 ? 'Confira a quantidade: até 10 L de uma vez.' : null,
    acao: { k: 'agua', ml: Math.round(v) },
  };
}

/* ---------- leitura, corrida, sono e estudo ---------- */
function leitura(g: Habito, f: string): LeituraHabito | null {
  const b = livroAtual(g),
    pg = f.match(/(?:ate\s+a\s+)?pagina\s+(\d+)/),
    n = f.match(/(\d+)\s*(?:paginas|pags?|pgs?)(?![a-z])/);
  if (!pg && !n) return null;
  const ate = pg && b && !n ? +pg[1] : null,
    lidas = ate != null ? ate - (b!.at || 0) : n ? +n[1] : 0;
  const falta =
    b?.n && ate != null && ate > b.n
      ? `O livro tem ${fmt(b.n)} páginas: escreva uma página até essa.`
      : !(lidas > 0 && lidas <= 2000)
        ? ate != null
          ? `Escreva uma página depois da ${fmt(b!.at || 0)}.`
          : 'Escreva quantas páginas leu, como "li 20 páginas".'
        : null;
  return {
    goal: g.id,
    nome: g.title,
    titulo: paginas(Math.max(0, lidas)),
    detalhe: b ? `em ${b.t}${ate != null ? ` · até a página ${fmt(ate)}` : ''}` : 'leitura de hoje',
    ja: false,
    falta,
    acao: { k: 'paginas', n: lidas, pg: ate, livro: b?.id ?? null },
  };
}
function corrida(g: Habito, f: string): LeituraHabito | null {
  const m = f.match(new RegExp(`${N}\\s*(?:km|quilometros?)(?![a-z])`));
  if (!m) return null;
  const d = numero(m[1]),
    t = f.slice((m.index ?? 0) + m[0].length),
    min = Math.round(lerMinutos(t) * 100) / 100;
  return {
    goal: g.id,
    nome: g.title,
    titulo: `${km(d)} de corrida`,
    detalhe: min ? `${hm(min)} · ${ritmo(min, d).replace(' por km', '/km')}` : 'hoje, sem o tempo',
    ja: false,
    falta: !(d > 0 && d < 300) ? 'Escreva a distância em km, como "corri 5 km".' : min && !(min >= 1 && min < 1440) ? 'Escreva o tempo como "em 32 min".' : null,
    acao: { k: 'corrida', km: d, min },
  };
}
function sono(g: Habito, c: Ctx, f: string): LeituraHabito | null {
  const p = f.match(/(?:das?\s+)?(\d{1,2})(?:[:h](\d{2})?)?\s*(?:h(?:oras?)?)?\s*(?:as|ate)\s+(\d{1,2})(?:[:h](\d{2})?)?/);
  let bed: string | null = null,
    wake: string | null = null,
    h = 0;
  if (p) {
    bed = relogio(p[1], p[2]);
    wake = relogio(p[3], p[4]);
    h = horasDeSono(bed, wake);
  } else {
    const r = f.match(/(\d{1,2}):(\d{2})(?!\d)/); // "dormi 7:30" são horas, não minutos
    h = Math.round(((r ? +r[1] * 60 + +r[2] : lerMinutos(f)) / 60) * 12) / 12;
  }
  if (!(h > 0)) return null;
  const ja = c.entradas.some(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === c.hoje);
  return {
    goal: g.id,
    nome: g.title,
    titulo: `Noite de ${duracao(h)}`,
    detalhe: ja ? 'a noite de hoje já está anotada' : bed ? `${bed} até ${wake}` : 'a noite de hoje',
    ja,
    falta: !(h >= 1 && h <= 16) ? 'Confira: a noite precisa ter de 1 a 16 horas.' : null,
    acao: { k: 'sono', h, bed, wake },
  };
}
function estudo(g: Habito, c: Ctx, f: string): LeituraHabito | null {
  const min = Math.round(lerMinutos(f));
  if (!min) return null;
  const x = cfgDe(g, ESTUDO),
    m = x.subj.find(s => s.n && new RegExp(`(?:^|\\s)${dobrar(s.n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`).test(f)) ?? daVez(g, c, x);
  return {
    goal: g.id,
    nome: g.title,
    titulo: `${hm(min)} de estudo`,
    detalhe: m ? `em ${m.n}` : 'estudo de hoje',
    ja: false,
    falta: !(min >= 1 && min <= 600) ? 'Escreva quantos minutos, de 1 a 600.' : null,
    acao: { k: 'estudo', min, sid: m?.id ?? null },
  };
}

/* ---------- do seu jeito: pelo nome do hábito ---------- */
/* cada palavra do nome (de 3 letras ou mais) começa uma palavra do texto, pelas 5 primeiras letras: "Meditar" casa "meditei" */
const casaNome = (titulo: string, f: string) => {
  const ws = dobrar(titulo)
      .replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3 && !/^(?:por|dia|vez|vezes|das|dos|com|sem|para)$/.test(w)),
    ts = f.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/);
  return ws.length > 0 && ws.every(w => ts.some(t => t.startsWith(w.slice(0, 5))));
};
function doSeuJeito(g: Habito, c: Ctx, f: string): LeituraHabito | null {
  if (!casaNome(g.title, f)) return null;
  const v = f.match(/(?:^|\s)(\d+(?:[.,]\d+)?)(?=\s|$|[a-z])/),
    n = v ? num(lerNumero(v[1])) : 0;
  if (g.kind === 'number') {
    if (!v) return null;
    return { goal: g.id, nome: g.title, titulo: `${fmt(n)}${g.unit ? ` ${g.unit}` : ''}`, detalhe: `em ${g.title}`, ja: false, falta: null, acao: { k: 'numero', n } };
  }
  const feito = g.kind === 'habit' && c.entradas.some(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === c.hoje);
  const vezes = g.kind === 'count' && n > 0 ? Math.round(n) : 1;
  return {
    goal: g.id,
    nome: g.title,
    titulo: g.title,
    detalhe: feito ? 'já marcado hoje' : g.kind === 'count' ? `+${vezes} hoje` : 'marcar hoje',
    ja: feito,
    falta: vezes > 1000 ? 'Confira o número: até 1.000 de uma vez.' : null,
    acao: { k: 'marcar', n: vezes },
  };
}

/* a parte num dos seus hábitos ativos, ou null */
export function lerHabito(bruto: string, c: Ctx): LeituraHabito | null {
  const f = dobrar(bruto).replace(/\s+/g, ' ').trim();
  if (!f || /r\$|\d\s*reais(?![a-z])/.test(f)) return null;
  const H = meusAtivos(c),
    de = (k: string) => H.find(g => g.kind === k);
  const dieta = de('diet'),
    comi = f.match(COMI);
  if (comi && dieta && !/(?:^|\s)agua(?![a-z])/.test(f)) return fora(dieta, comi[1], bruto);
  const ag = de('water');
  if (ag && /(?:^|\s)(?:agua|bebi)(?![a-z])/.test(f)) {
    const r = agua(ag, c, f);
    if (r) return r;
  }
  const run = de('run');
  if (run && /^(?:eu\s+)?(?:corri|corrida|correr)(?![a-z])/.test(f)) {
    const r = corrida(run, f);
    if (r) return r;
  }
  const read = de('read');
  if (read && /^(?:eu\s+)?(?:li|lido|leitura|ler)(?![a-z])/.test(f)) {
    const r = leitura(read, f);
    if (r) return r;
  }
  const sleep = de('sleep');
  if (sleep && /^(?:eu\s+)?(?:dormi|sono)(?![a-z])/.test(f)) {
    const r = sono(sleep, c, f);
    if (r) return r;
  }
  const est = de('study');
  if (est && /^(?:eu\s+)?(?:estudei|estudo|estudar)(?![a-z])/.test(f)) {
    const r = estudo(est, c, f);
    if (r) return r;
  }
  for (const g of H.filter(x => x.kind === 'habit' || x.kind === 'count' || x.kind === 'number')) {
    const r = doSeuJeito(g, c, f);
    if (r) return r;
  }
  return null;
}

/* várias partes no mesmo hábito viram uma gravação só ("comi coxinha e pão de queijo", "bebi 500 ml, bebi 300 ml"): os fora do
   plano, a água, a corrida, as páginas, o estudo e o contar somam; o peso e a noite ficam com a última; o marcar, uma vez */
export function juntarLeituras(ls: LeituraHabito[]): LeituraHabito[] {
  const out: LeituraHabito[] = [];
  for (const l of ls) {
    if (l.falta || l.ja) continue;
    const i = out.findIndex(o => o.goal === l.goal && o.acao.k === l.acao.k && (l.acao.k !== 'estudo' || (o.acao as { sid: string | null }).sid === l.acao.sid));
    if (i < 0) {
      out.push(l);
      continue;
    }
    const a = out[i].acao,
      b = l.acao;
    const acao: AcaoHabito =
      a.k === 'fora' && b.k === 'fora'
        ? { k: 'fora', xs: [...a.xs, ...b.xs] }
        : a.k === 'agua' && b.k === 'agua'
          ? { k: 'agua', ml: a.ml + b.ml }
          : a.k === 'corrida' && b.k === 'corrida'
            ? { k: 'corrida', km: Math.round((a.km + b.km) * 100) / 100, min: Math.round((a.min + b.min) * 100) / 100 }
            : a.k === 'paginas' && b.k === 'paginas'
              ? { k: 'paginas', n: a.n + b.n, pg: b.pg ?? (a.pg != null ? a.pg + b.n : null), livro: a.livro }
              : a.k === 'estudo' && b.k === 'estudo'
                ? { k: 'estudo', min: a.min + b.min, sid: a.sid }
                : a.k === 'marcar' && b.k === 'marcar'
                  ? { k: 'marcar', n: a.n + b.n } // no hábito de marcar, o n não conta: marca uma vez
                  : b;
    out[i] = { ...out[i], acao };
  }
  return out;
}
