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
import { livroAtual, livros, naEstante, paginas } from './leitura';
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
/* o que a pessoa muda na própria linha quando a leitura falha (Gus, 25/10): o hábito (quando há dois do mesmo tipo), o livro, a
   matéria e os números (quanto e kcal, ml, km e tempo, páginas, horas, vezes) */
export type Ajuste = { goal?: string; livro?: string; sid?: string; q?: number; k?: number; ml?: number; km?: number; min?: number; n?: number; h?: number };
export type CampoAjuste = { k: 'q' | 'k' | 'ml' | 'km' | 'min' | 'n' | 'h'; rotulo: string; valor: number; decimal: boolean };
export type EscolhaAjuste = { k: 'goal' | 'livro' | 'sid'; rotulo: string; valor: string; opcoes: [string, string][] };
/* o que a parte vira no hábito: titulo e detalhe para "O que eu entendi"; falta: a frase que diz como escrever (não grava);
   campos e escolhas: o que dá para mudar tocando na linha */
export type LeituraHabito = {
  goal: string;
  nome: string;
  titulo: string;
  detalhe: string;
  ja: boolean;
  falta: string | null;
  acao: AcaoHabito;
  campos: CampoAjuste[];
  escolhas: EscolhaAjuste[];
};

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
const r2 = (n: number) => Math.round(n * 100) / 100;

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
function fora(resto: string): AcaoHabito {
  const { nome, q, u, kcal } = lerComida(resto),
    b = achar(nome),
    medida = b?.u ?? u ?? 'un';
  /* a quantidade na medida do alimento: "2 coxinhas" são 2 un; "200 g" de pão francês são 4 un (50 g cada); sem número, a porção */
  let qn = q > 0 ? q : b ? (medida === 'un' ? 1 : b.q) : 1;
  if (b && q > 0) {
    if (b.u === 'un' && u === 'g' && b.w) qn = Math.round((q / b.w) * 10) / 10;
    else if (b.u !== 'un' && (u === null || u === 'un')) qn = b.q * q;
  }
  const m = b ? nutrientes(b, qn) : { k: 0, p: 0, c: 0, g: 0 };
  const x: Extra = { id: Math.random().toString(36).slice(2, 7), n: maiuscula(b ? b.n : nome).slice(0, 30), q: qn, u: medida, k: kcal > 0 ? kcal : m.k, p: m.p, c: m.c, g: m.g };
  return { k: 'fora', xs: [x] };
}

/* ---------- água ---------- */
function agua(g: Habito, f: string): AcaoHabito | null {
  const copo = num(g.cfg?.cup) || AGUA.cup;
  const m = f.match(new RegExp(`${N}\\s*(ml|l|litros?|copos?|garrafas?)(?![a-z])`));
  let v = 0;
  if (m) v = /^l/.test(m[2]) ? numero(m[1]) * 1000 : /^copo/.test(m[2]) ? numero(m[1]) * copo : /^garrafa/.test(m[2]) ? numero(m[1]) * 500 : numero(m[1]);
  else {
    const e = f.match(/(um|uma|dois|duas|tres|quatro|cinco|meio|meia)\s+(copos?|garrafas?|litros?)/);
    if (e) v = numero(e[1]) * (/^copo/.test(e[2]) ? copo : /^garrafa/.test(e[2]) ? 500 : 1000);
    else if (/(?:^|\s)(?:bebi|tomei)\s/.test(f) || /^agua$/.test(f)) v = copo;
  }
  return v > 0 ? { k: 'agua', ml: Math.round(v) } : null;
}

/* ---------- leitura, corrida, sono e estudo ---------- */
function leitura(g: Habito, f: string): AcaoHabito | null {
  const b = livroAtual(g),
    pg = f.match(/(?:ate\s+a\s+)?pagina\s+(\d+)/),
    n = f.match(/(\d+)\s*(?:paginas|pags?|pgs?)(?![a-z])/);
  if (!pg && !n) return null;
  const ate = pg && b && !n ? +pg[1] : null;
  return { k: 'paginas', n: ate != null ? ate - (b!.at || 0) : n ? +n[1] : 0, pg: ate, livro: b?.id ?? null };
}
function corrida(f: string): AcaoHabito | null {
  const m = f.match(new RegExp(`${N}\\s*(?:km|quilometros?)(?![a-z])`));
  if (!m) return null;
  return { k: 'corrida', km: numero(m[1]), min: r2(lerMinutos(f.slice((m.index ?? 0) + m[0].length))) };
}
function sono(f: string): AcaoHabito | null {
  const p = f.match(/(?:das?\s+)?(\d{1,2})(?:[:h](\d{2})?)?\s*(?:h(?:oras?)?)?\s*(?:as|ate)\s+(\d{1,2})(?:[:h](\d{2})?)?/);
  if (p) {
    const bed = relogio(p[1], p[2]),
      wake = relogio(p[3], p[4]);
    return { k: 'sono', h: horasDeSono(bed, wake), bed, wake };
  }
  const r = f.match(/(\d{1,2}):(\d{2})(?!\d)/), // "dormi 7:30" são horas, não minutos
    h = Math.round(((r ? +r[1] * 60 + +r[2] : lerMinutos(f)) / 60) * 12) / 12;
  return h > 0 ? { k: 'sono', h, bed: null, wake: null } : null;
}
function estudo(g: Habito, c: Ctx, f: string): AcaoHabito | null {
  const min = Math.round(lerMinutos(f));
  if (!min) return null;
  const x = cfgDe(g, ESTUDO),
    m = x.subj.find(s => s.n && new RegExp(`(?:^|\\s)${dobrar(s.n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`).test(f)) ?? daVez(g, c, x);
  return { k: 'estudo', min, sid: m?.id ?? null };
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
const DO_SEU_JEITO = ['habit', 'count', 'number'];
function doSeuJeito(g: Habito, f: string): AcaoHabito | null {
  const v = f.match(/(?:^|\s)(\d+(?:[.,]\d+)?)(?=\s|$|[a-z])/),
    n = v ? num(lerNumero(v[1])) : 0;
  if (g.kind === 'number') return v ? { k: 'numero', n } : null;
  return { k: 'marcar', n: g.kind === 'count' && n > 0 ? Math.round(n) : 1 };
}

/* ---------- o ajuste na linha ---------- */
function ajustar(a: AcaoHabito, aj: Ajuste): AcaoHabito {
  const tem = (v: number | undefined): v is number => v != null && Number.isFinite(v);
  if (a.k === 'fora') {
    const x = a.xs[0],
      b = achar(x.n),
      q = tem(aj.q) ? aj.q : x.q;
    const m = tem(aj.q) && b ? nutrientes(b, q) : { k: x.k, p: x.p, c: x.c, g: x.g };
    return { k: 'fora', xs: [{ ...x, q, ...m, k: tem(aj.k) ? Math.round(aj.k) : m.k }] };
  }
  if (a.k === 'agua') return tem(aj.ml) ? { k: 'agua', ml: Math.round(aj.ml) } : a;
  if (a.k === 'corrida') return { k: 'corrida', km: tem(aj.km) ? aj.km : a.km, min: tem(aj.min) ? aj.min : a.min };
  if (a.k === 'paginas') {
    const outro = aj.livro != null && aj.livro !== a.livro;
    return tem(aj.n) || outro ? { k: 'paginas', n: tem(aj.n) ? Math.round(aj.n) : a.n, pg: null, livro: aj.livro ?? a.livro } : a;
  }
  if (a.k === 'sono') return tem(aj.h) ? { k: 'sono', h: aj.h, bed: null, wake: null } : a;
  if (a.k === 'estudo') return { k: 'estudo', min: tem(aj.min) ? Math.round(aj.min) : a.min, sid: aj.sid ?? a.sid };
  return tem(aj.n) ? { ...a, n: a.k === 'marcar' ? Math.round(aj.n) : aj.n } : a;
}

/* ---------- o que aparece na linha ---------- */
function descrever(g: Habito, c: Ctx, a: AcaoHabito, mesmos: Habito[]): LeituraHabito {
  const base = { goal: g.id, nome: g.title, acao: a, ja: false };
  const qual: EscolhaAjuste[] = mesmos.length > 1 ? [{ k: 'goal', rotulo: 'Em qual hábito', valor: g.id, opcoes: mesmos.map(h => [h.id, h.title] as [string, string]) }] : [];
  if (a.k === 'fora') {
    const x = a.xs[0];
    return {
      ...base,
      titulo: x.n || 'Fora do plano',
      detalhe: x.k > 0 ? `${fmt(x.k)} kcal fora do plano` : 'fora do plano · kcal a anotar',
      falta: !x.n
        ? 'Escreva o que comeu, como "comi uma coxinha".'
        : !(x.q > 0)
          ? 'Escreva quanto comeu.'
          : x.k > 5000
            ? 'Confira as kcal, de 1 a 5.000.'
            : x.k > 0
              ? null
              : `O Homya não conhece "${x.n}": toque na linha e escreva as kcal.`,
      campos: [
        { k: 'q', rotulo: `Quanto (${x.u === 'un' ? 'unidades' : x.u})`, valor: x.q, decimal: true },
        { k: 'k', rotulo: 'Calorias', valor: x.k, decimal: false },
      ],
      escolhas: qual,
    };
  }
  if (a.k === 'agua') {
    const novo = aguaDoDia(g, c, c.hoje) + a.ml;
    return {
      ...base,
      titulo: `${ml(a.ml)} de água`,
      detalhe: `fica ${ml(novo)} hoje${num(g.target) ? ` de ${ml(num(g.target))}` : ''}`,
      falta: !(a.ml > 0 && a.ml <= 10000) ? 'Confira a quantidade: de 1 ml a 10 L de uma vez.' : null,
      campos: [{ k: 'ml', rotulo: 'Quanto (ml)', valor: a.ml, decimal: false }],
      escolhas: qual,
    };
  }
  if (a.k === 'corrida')
    return {
      ...base,
      titulo: `${km(a.km)} de corrida`,
      detalhe: a.min && a.km > 0 ? `${hm(a.min)} · ${ritmo(a.min, a.km).replace(' por km', '/km')}` : 'hoje, sem o tempo',
      falta: !(a.km > 0 && a.km < 300) ? 'Escreva a distância em km, como "corri 5 km".' : a.min && !(a.min >= 1 && a.min < 1440) ? 'Escreva o tempo como "em 32 min".' : null,
      campos: [
        { k: 'km', rotulo: 'Distância (km)', valor: a.km, decimal: true },
        { k: 'min', rotulo: 'Tempo (min)', valor: a.min, decimal: true },
      ],
      escolhas: qual,
    };
  if (a.k === 'paginas') {
    const b = a.livro ? livros(g).find(x => x.id === a.livro) : null,
      lendo = naEstante(g, 'lendo');
    return {
      ...base,
      titulo: paginas(Math.max(0, a.n)),
      detalhe: b ? `em ${b.t}${a.pg != null ? ` · até a página ${fmt(a.pg)}` : ''}` : 'leitura de hoje',
      falta:
        b?.n && a.pg != null && a.pg > b.n
          ? `O livro tem ${fmt(b.n)} páginas: escreva uma página até essa.`
          : !(a.n > 0 && a.n <= 2000)
            ? a.pg != null && b
              ? `Escreva uma página depois da ${fmt(b.at || 0)}.`
              : 'Escreva quantas páginas leu, como "li 20 páginas".'
            : null,
      campos: [{ k: 'n', rotulo: 'Páginas', valor: a.n, decimal: false }],
      escolhas: [...qual, ...(lendo.length > 1 ? [{ k: 'livro' as const, rotulo: 'Livro', valor: a.livro ?? '', opcoes: lendo.map(x => [x.id, x.t] as [string, string]) }] : [])],
    };
  }
  if (a.k === 'sono') {
    const ja = c.entradas.some(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === c.hoje);
    return {
      ...base,
      ja,
      titulo: `Noite de ${duracao(a.h)}`,
      detalhe: ja ? 'a noite de hoje já está anotada' : a.bed ? `${a.bed} até ${a.wake}` : 'a noite de hoje',
      falta: !(a.h >= 1 && a.h <= 16) ? 'Confira: a noite precisa ter de 1 a 16 horas.' : null,
      campos: ja ? [] : [{ k: 'h', rotulo: 'Horas', valor: a.h, decimal: true }],
      escolhas: qual,
    };
  }
  if (a.k === 'estudo') {
    const S = cfgDe(g, ESTUDO).subj,
      m = S.find(s => s.id === a.sid);
    return {
      ...base,
      titulo: `${hm(a.min)} de estudo`,
      detalhe: m ? `em ${m.n}` : 'estudo de hoje',
      falta: !(a.min >= 1 && a.min <= 600) ? 'Escreva quantos minutos, de 1 a 600.' : null,
      campos: [{ k: 'min', rotulo: 'Minutos', valor: a.min, decimal: false }],
      escolhas: [...qual, ...(S.length > 1 ? [{ k: 'sid' as const, rotulo: 'Matéria', valor: a.sid ?? '', opcoes: S.map(s => [s.id, s.n] as [string, string]) }] : [])],
    };
  }
  if (a.k === 'numero')
    return {
      ...base,
      titulo: `${fmt(a.n)}${g.unit ? ` ${g.unit}` : ''}`,
      detalhe: `em ${g.title}`,
      falta: null,
      campos: [{ k: 'n', rotulo: g.unit ? `Quanto (${g.unit})` : 'Quanto', valor: a.n, decimal: true }],
      escolhas: qual,
    };
  const feito = g.kind === 'habit' && c.entradas.some(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === c.hoje);
  return {
    ...base,
    ja: feito,
    titulo: g.title,
    detalhe: feito ? 'já marcado hoje' : g.kind === 'count' ? `+${a.n} hoje` : 'marcar hoje',
    falta: !(a.n >= 1 && a.n <= 1000) ? 'Confira o número: de 1 a 1.000 de uma vez.' : null,
    campos: g.kind === 'count' ? [{ k: 'n', rotulo: 'Vezes', valor: a.n, decimal: false }] : [],
    escolhas: qual,
  };
}

/* a parte num dos seus hábitos ativos, ou null; aj: o que a pessoa mudou na linha (o hábito escolhido vale entre os do mesmo tipo) */
export function lerHabito(bruto: string, c: Ctx, aj: Ajuste = {}): LeituraHabito | null {
  const f = dobrar(bruto).replace(/\s+/g, ' ').trim();
  if (!f || /r\$|\d\s*reais(?![a-z])/.test(f)) return null;
  const H = meusAtivos(c);
  const pronto = (k: string, a: (g: Habito) => AcaoHabito | null): LeituraHabito | null => {
    const mesmos = H.filter(g => g.kind === k),
      g = mesmos.find(x => x.id === aj.goal) ?? mesmos[0];
    const acao = g ? a(g) : null;
    return g && acao ? descrever(g, c, ajustar(acao, aj), mesmos) : null;
  };
  const comi = f.match(COMI);
  const r =
    (comi && !/(?:^|\s)agua(?![a-z])/.test(f) ? pronto('diet', () => fora(comi[1])) : null) ??
    (/(?:^|\s)(?:agua|bebi)(?![a-z])/.test(f) ? pronto('water', g => agua(g, f)) : null) ??
    (/^(?:eu\s+)?(?:corri|corrida|correr)(?![a-z])/.test(f) ? pronto('run', () => corrida(f)) : null) ??
    (/^(?:eu\s+)?(?:li|lido|leitura|ler)(?![a-z])/.test(f) ? pronto('read', g => leitura(g, f)) : null) ??
    (/^(?:eu\s+)?(?:dormi|sono)(?![a-z])/.test(f) ? pronto('sleep', () => sono(f)) : null) ??
    (/^(?:eu\s+)?(?:estudei|estudo|estudar)(?![a-z])/.test(f) ? pronto('study', g => estudo(g, c, f)) : null);
  if (r) return r;
  /* do seu jeito: pelo nome; escolhido na linha, vale o escolhido (entre os do seu jeito do mesmo tipo) */
  const seus = H.filter(x => DO_SEU_JEITO.includes(x.kind));
  const casou = seus.find(g => casaNome(g.title, f));
  if (!casou) return null;
  const mesmos = seus.filter(x => x.kind === casou.kind),
    g = mesmos.find(x => x.id === aj.goal) ?? casou,
    acao = doSeuJeito(g, f);
  return acao ? descrever(g, c, ajustar(acao, aj), mesmos) : null;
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
