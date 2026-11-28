/* Dieta (js/dieta.js, kind 'diet'): a pessoa monta o que come por dia em cada refeição e o Homya multiplica pelo período, acha o preço
   nas compras da casa, soma o gasto real e marca as refeições feitas (um registro por dia, info.m = ids das refeições).
   cfg = { per (w, f, m), bud (verba do período), wd (dias), ppl (pessoas), warn, show, meals: [{ id, n, at, foods: [Alimento] }] }.
   Os valores dos alimentos são aproximados (tabela TACO): servem para estimar a compra e sugerir troca, não para contar calorias. */
import { brl, deYmd, somarDias } from '@/lib/datas';
import { chaveProduto, dobrar } from '../anotar';
import { comEmbalagens, DIM_NOME, juntarQtd, lerMedida, type Dim, type ItemPreco } from '../medidas';
import { fmt, hm, inicio, lerNumero, nasceu, num, proximo, type Ctx, type Entrada, type Habito } from './base';
import { daBase } from './alimentos';
import { alvoKcal } from './corpo';
import { KIT } from './progresso';

export type Alimento = {
  id: string;
  n: string;
  q: number | string;
  u: 'g' | 'un' | 'ml';
  cz?: boolean;
  p?: number | string;
  pp?: number | string;
  pk?: string;
  kc?: number | string;
  prod?: string;
  /* a medida caseira como a pessoa disse ("2 conchas"): m = a medida, mq = quantas; q guarda o peso (g ou ml) */
  m?: string;
  mq?: number | string;
};
export type Refeicao = { id: string; n: string; at: string; foods: Alimento[] };
export type PeriodoDieta = 'w' | 'f' | 'm';
export const DIETA = { per: 'w' as PeriodoDieta, bud: null as number | null, wd: [0, 1, 2, 3, 4, 5, 6], ppl: 1, warn: true, show: null as string | null, meals: [] as Refeicao[] };
export const PERIODOS_DIETA: Record<PeriodoDieta, [string, number, string, string]> = {
  w: ['Semana', 7, 'na semana', 'por semana'],
  f: ['Quinzena', 15, 'na quinzena', 'por quinzena'],
  m: ['Mês', 30, 'no mês', 'por mês'],
};
export const OPCOES_PERIODO_DIETA: [PeriodoDieta, string][] = [
  ['w', 'Semana'],
  ['f', 'Quinzena'],
  ['m', 'Mês'],
];
/* o que a dieta mostra em Hábitos (o anel e a linha), à escolha da pessoa */
export const MOSTRAR_DIETA: Record<string, string> = { ref: 'Refeições de hoje', kcal: 'Kcal de hoje', sem: 'Refeições da semana', gasto: 'Gasto com a dieta' };
export const REFEICOES_INICIAIS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar'];
const POR_DIA: Record<string, [Dim, number]> = { g: ['m', 0.001], un: ['u', 1], ml: ['v', 0.001] }; // por dia → medida das compras (kg, un, L)
export const BASE_DIETA: Record<string, string> = { m: 'kg', v: 'L', u: 'un' };
/* [nome, grupo, pronto → cru, nutriente principal por 100 g cru, (por unidade)]. Grupo: p proteína, l leguminosa, d leite e derivados, c carboidrato */
const ALIMENTOS: [RegExp, string, number, number, number?][] = [
  [/arroz/, 'c', 0.4, 78],
  [/macarr|espaguete|lasanha/, 'c', 0.45, 75],
  [/cuscuz|flocao/, 'c', 0.35, 78],
  [/batata.?doce/, 'c', 1, 28],
  [/batata|mandioquinha/, 'c', 1, 15],
  [/mandioca|aipim|macaxeira/, 'c', 1, 32],
  [/aveia/, 'c', 1, 67],
  [/\bpao\b/, 'c', 1, 56, 28],
  [/tapioca/, 'c', 1, 54],
  [/feijao/, 'l', 0.4, 20],
  [/lentilha/, 'l', 0.4, 23],
  [/grao.?de.?bico/, 'l', 0.45, 21],
  [/carne moida/, 'p', 1.33, 19],
  [/frango|sobrecoxa/, 'p', 1.33, 21.5],
  [/porco|lombo|pernil|suino/, 'p', 1.33, 21],
  [/sardinha/, 'p', 1, 24],
  [/atum/, 'p', 1, 26],
  [/tilapia|peixe|merluza|salmao|pescada/, 'p', 1.25, 20],
  [/carne|patinho|acem|alcatra|coxao|musculo|contra.?file|bife/, 'p', 1.33, 21],
  [/\bovos?\b/, 'p', 1, 12.5, 6.3],
  [/iogurte/, 'd', 1, 4],
  [/leite/, 'd', 1, 3.2],
  [/queijo/, 'd', 1, 23],
];
const TROCAS: Record<string, [string, Alimento['u']][]> = {
  p: [
    ['Ovo', 'un'],
    ['Frango', 'g'],
    ['Carne moída', 'g'],
    ['Sardinha', 'g'],
    ['Atum', 'g'],
    ['Tilápia', 'g'],
    ['Lombo de porco', 'g'],
  ],
  c: [
    ['Arroz', 'g'],
    ['Macarrão', 'g'],
    ['Batata', 'g'],
    ['Batata-doce', 'g'],
    ['Mandioca', 'g'],
    ['Cuscuz', 'g'],
    ['Aveia', 'g'],
  ],
  l: [
    ['Feijão', 'g'],
    ['Lentilha', 'g'],
    ['Grão-de-bico', 'g'],
  ],
  d: [
    ['Leite', 'ml'],
    ['Iogurte', 'g'],
    ['Queijo', 'g'],
  ],
};
/* o alimento em unidades: o peso de uma (g), quantas vêm no pacote e o nome da unidade; o leite em "un" é a caixa de 1 L */
type Un = { w?: number; pk?: number; nm?: [string, string]; l?: number };
const UNIDADES: [RegExp, Un][] = [
  [/pao (de )?forma|pao integral|pao (de )?sanduiche|pao (de )?leite/, { w: 25, pk: 20, nm: ['fatia', 'fatias'] }],
  [/bisnaguinha/, { w: 20, pk: 20 }],
  [/torrada/, { w: 8, pk: 24 }],
  [/\bpao\b/, { w: 50 }],
  [/\bovos?\b/, { w: 50, pk: 30 }],
  [/banana/, { w: 100 }],
  [/\bmacas?\b/, { w: 150 }],
  [/laranja/, { w: 180 }],
  [/tangerina|mexerica|bergamota/, { w: 120 }],
  [/\bperas?\b/, { w: 160 }],
  [/\bkiwi/, { w: 80 }],
  [/^leite(?! (condensado|em po|de coco|de amendoas))/, { l: 1 }],
];
/* kcal por 100 g (ou 100 ml) do que se compra: cru quando se cozinha; o mais específico vem antes */
const KCAL: [RegExp, number][] = [
  [/cafe|cha\b|agua/, 0],
  [/leite condensado/, 321],
  [/leite (de )?(soja|aveia|amendoa)/, 40],
  [/desnatado/, 35],
  [/pasta de amendoim|manteiga de amendoim/, 600],
  [/amendoim/, 544],
  [/castanha|nozes|amendoa/, 650],
  [/manteiga|margarina/, 700],
  [/azeite|oleo/, 810],
  [/acucar/, 387],
  [/\bmel\b/, 309],
  [/requeijao/, 257],
  [/presunto/, 94],
  [/peito de peru/, 110],
  [/whey/, 400],
  [/granola/, 420],
  [/chocolate/, 540],
  [/pao (de )?forma|pao integral|pao (de )?sanduiche|pao (de )?leite/, 253],
  [/bisnaguinha/, 310],
  [/torrada/, 400],
  [/\bpao\b/, 300],
  [/arroz/, 358],
  [/macarr|espaguete|lasanha/, 371],
  [/cuscuz|flocao/, 360],
  [/batata.?doce/, 118],
  [/batata|mandioquinha/, 64],
  [/mandioca|aipim|macaxeira/, 151],
  [/aveia/, 394],
  [/tapioca/, 240],
  [/feijao/, 329],
  [/lentilha/, 339],
  [/grao.?de.?bico/, 355],
  [/carne moida/, 212],
  [/sobrecoxa|coxa/, 215],
  [/frango/, 119],
  [/porco|lombo|pernil|suino/, 176],
  [/sardinha/, 124],
  [/atum/, 130],
  [/tilapia|peixe|merluza|salmao|pescada/, 100],
  [/carne|patinho|acem|alcatra|coxao|musculo|contra.?file|bife/, 170],
  [/\bovos?\b/, 143],
  [/iogurte/, 51],
  [/leite/, 61],
  [/queijo/, 300],
  [/banana/, 98],
  [/\bmacas?\b/, 56],
  [/laranja|tangerina|mexerica|bergamota/, 37],
  [/\bperas?\b/, 53],
  [/kiwi/, 51],
  [/mamao/, 40],
  [/melancia|melao/, 30],
  [/abacate/, 96],
  [/manga/, 64],
  [/uva/, 53],
  [/morango/, 30],
  [/suco/, 45],
  [/refrigerante/, 40],
  [/alface|salada|rucula|couve|espinafre/, 15],
  [/tomate|pepino|abobrinha|brocolis|legume/, 25],
  [/cenoura|beterraba|abobora|chuchu/, 35],
];
/* sugestões no "Adicionar alimento", pela refeição */
const SUGESTOES: [RegExp, string[]][] = [
  [/cafe|manha|desjejum/, ['Pão de forma', 'Pão francês', 'Ovo', 'Café', 'Leite', 'Banana', 'Queijo', 'Aveia', 'Iogurte', 'Tapioca']],
  [/lanche|tarde|ceia/, ['Banana', 'Maçã', 'Iogurte', 'Pão de forma', 'Queijo', 'Aveia', 'Ovo', 'Castanha']],
  [/./, ['Arroz', 'Feijão', 'Frango', 'Carne moída', 'Ovo', 'Batata', 'Macarrão', 'Salada', 'Legumes', 'Tilápia']],
];
/* verbas comuns por período, em fichas */
export const VERBAS_DIETA: Record<PeriodoDieta, number[]> = { w: [100, 150, 200, 300], f: [200, 300, 400, 600], m: [400, 600, 800, 1200] };

const norm = (s: string) => dobrar(String(s || '')).trim();
const centavos = (n: number) => Math.round(n * 100) / 100;
const qtd = (v: unknown) => num(lerNumero(v));
export const unidadeDe = (n: string): Un => UNIDADES.find(r => r[0].test(norm(n)))?.[1] || {};
export const nomeDaUnidade = (fd: Pick<Alimento, 'n' | 'u'>, q: number) => {
  const nm = fd.u === 'un' && unidadeDe(fd.n).nm;
  return nm ? nm[q === 1 ? 0 : 1] : fd.u || 'g';
};
/* ---------- medidas caseiras (DIET_MED do PWA, Gus 21/10): colher, xícara, copo, concha, escumadeira, fatia, pedaço e scoop.
   A compra, as kcal e o preço continuam pelo peso; a medida só mostra como a pessoa disse. Pesos das tabelas de medidas caseiras
   (Pinheiro, TACO): o geral da medida e o do alimento quando muda muito (a concha de feijão, a escumadeira de arroz) */
export const MEDIDAS: Record<string, [string, string, number]> = {
  cs: ['colher de sopa', 'colheres de sopa', 15],
  cc: ['colher de chá', 'colheres de chá', 5],
  xic: ['xícara', 'xícaras', 240],
  copo: ['copo', 'copos', 200],
  concha: ['concha', 'conchas', 100],
  esc: ['escumadeira', 'escumadeiras', 90],
  fatia: ['fatia', 'fatias', 25],
  ped: ['pedaço', 'pedaços', 100],
  scoop: ['scoop', 'scoops', 30],
};
export const OPCOES_MEDIDA = Object.entries(MEDIDAS).map(([k, v]) => [k, v[0]] as [string, string]);
// [nome, medida que o Homya sugere, { medida: peso }]
const MEDIDA_ALIMENTO: [RegExp, string, Record<string, number>][] = [
  [/^arroz/, 'esc', { cs: 25, esc: 90 }],
  [/^feij|lentilha|grao de bico/, 'concha', { concha: 90, cs: 20 }],
  [/macarrao|espaguete|massa/, 'esc', { esc: 110, cs: 25 }],
  [/carne moida|frango desfiado|desfiad/, 'cs', { cs: 25 }],
  [/^frango|peito de frango|file|bife|carne|tilapia|peixe|salmao/, 'ped', { ped: 100 }],
  [/aveia|granola|farelo/, 'cs', { cs: 15, xic: 90 }],
  [/acucar|adocante/, 'cc', { cs: 12, cc: 4, xic: 160 }],
  [/farinha|farofa|tapioca|fuba/, 'cs', { cs: 15, xic: 120 }],
  [/chia|linhaca|gergelim/, 'cs', { cs: 10 }],
  [/pasta de amendoim|requeijao|cream cheese/, 'cs', { cs: 20 }],
  [/manteiga|margarina/, 'cc', { cs: 10, cc: 4 }],
  [/azeite|oleo/, 'cs', { cs: 8, cc: 3 }],
  [/^mel\b|geleia|doce de leite/, 'cs', { cs: 20 }],
  [/whey|proteina|albumina/, 'scoop', { scoop: 30 }],
  [/queijo|mussarela|mucarela|prato/, 'fatia', { fatia: 20, cs: 10 }],
  [/presunto|peito de peru|mortadela|salame/, 'fatia', { fatia: 15 }],
  [/bolo|torta/, 'fatia', { fatia: 60 }],
  [/pizza/, 'fatia', { fatia: 110 }],
  [/melancia|melao/, 'fatia', { fatia: 200 }],
  [/mamao|abacaxi/, 'fatia', { fatia: 100 }],
  [/leite|suco|cafe|cha\b|iogurte|vitamina|bebida/, 'copo', { copo: 200, xic: 240, cs: 15 }],
  [/salada|alface|folhas/, 'xic', { xic: 30 }],
  [/legume|brocolis|cenoura/, 'cs', { cs: 25, xic: 100 }],
];
const medidaDoAlimento = (n: string) => MEDIDA_ALIMENTO.find(r => r[0].test(norm(n))) || null;
/* o peso de uma medida deste alimento (g ou ml), a medida que o Homya sugere e se ela se mede em ml (o copo de leite) ou g */
export const pesoDaMedida = (n: string, m: string) => medidaDoAlimento(n)?.[2][m] ?? MEDIDAS[m]?.[2] ?? 0;
export const medidaSugerida = (n: string) => medidaDoAlimento(n)?.[1] || 'cs';
export const unidadeDaMedida = (n: string): 'g' | 'ml' => (/leite|suco|cafe com leite|bebida|vitamina/.test(norm(n)) ? 'ml' : 'g');
export const nomeDaMedida = (m: string, q: number) => (MEDIDAS[m] ? MEDIDAS[m][q === 1 ? 0 : 1] : '');
export const qtdTexto = (fd: Alimento) =>
  fd.m && MEDIDAS[fd.m] && qtd(fd.mq) > 0
    ? `${fmt(qtd(fd.mq))} ${nomeDaMedida(fd.m, qtd(fd.mq))}`
    : (qtd(fd.q) > 0 ? `${fmt(qtd(fd.q))} ${nomeDaUnidade(fd, qtd(fd.q))}` : 'Quanto?');
export const infoDoAlimento = (n: string) => {
  const x = ALIMENTOS.find(r => r[0].test(norm(n)));
  return x ? { grp: x[1], f: x[2], nut: x[3], nutU: x[4] } : null;
};
/* o que vem no pacote, como no rótulo ("20 un", "500 g", "1 kg"), na medida da dieta: unidades, ou kg/L */
export function pacoteDoRotulo(fd: Alimento) {
  const t = String(fd.pk ?? '').trim();
  if (!t) return null;
  const dim = POR_DIA[fd.u || 'g']?.[0],
    q = lerMedida(t),
    w = unidadeDe(fd.n).w;
  if (!q) return null;
  if (/^[\d.,\s]+$/.test(t)) return dim === 'u' ? q.amt : q.amt / 1000; // "500" no café é 500 g; "20" no pão é 20 fatias
  if (dim === 'u') return q.dim === 'u' ? q.amt : q.dim === 'm' && w ? (q.amt * 1000) / w : null;
  return q.dim === dim ? q.amt : null;
}
/* quanto do alimento vem em 1 da medida da compra (kg, L, un, pacote ou caixa), na medida da dieta; null = não dá para comparar */
export function fator(fd: Alimento, r: { dim: Dim | null; amt: number | null } | null | undefined) {
  const dim = POR_DIA[fd.u || 'g']?.[0],
    x = unidadeDe(fd.n),
    pk = pacoteDoRotulo(fd),
    pack = r?.dim === 'p' || r?.dim === 'c';
  if (!dim || !r?.dim) return null;
  if (dim === 'u') {
    const per = pk || x.pk;
    if (pack) return per || null;
    if (r.dim === 'u') return per && num(r.amt) <= 3 ? per : 1; // "1 un" de pão de forma é o pacote; "12 un" são 12
    return r.dim === 'm' && x.w ? 1000 / x.w : null;
  }
  if (r.dim === dim) return 1;
  if (pack || r.dim === 'u') return pk || (dim === 'm' && r.dim === 'u' && x.w ? x.w / 1000 : dim === 'v' && r.dim === 'u' && x.l ? x.l : null);
  return null;
}
export const kcal100 = (n: string) => KCAL.find(r => r[0].test(norm(n)))?.[1] ?? null;
/* quanto se compra por dia (kg, L ou un): o peso pronto vira o cru (arroz pronto pesa ~2,5 vezes o cru) */
export function cru(fd: Pick<Alimento, 'n' | 'u' | 'q' | 'cz'>) {
  const u = POR_DIA[fd.u];
  if (!u) return 0;
  const q = num(fd.q) * u[1],
    i = fd.u === 'un' ? null : infoDoAlimento(fd.n);
  return i && fd.cz !== false ? q * i.f : q;
}
/* kcal por dia de um alimento: o que a pessoa escreveu (por 100 g ou ml, ou por unidade) ou a tabela; null quando não se sabe */
export function kcal(fd: Alimento) {
  const q = qtd(fd.q),
    own = qtd(fd.kc);
  if (!(q > 0)) return 0;
  /* da base de alimentos (o que se come pronto): pelo peso como se come, sem passar pelo cru da compra */
  const b = own > 0 ? null : daBase(fd.n);
  if (b) return fd.u === 'un' ? (b.u === 'un' && b.w ? (q * b.w * b.k) / 100 : null) : (q / 100) * b.k;
  if (fd.u === 'un') {
    if (own > 0) return q * own;
    const w = unidadeDe(fd.n).w,
      k = kcal100(fd.n);
    return w && k != null ? ((q * w) / 100) * k : null;
  }
  if (own > 0) return (q / 100) * own;
  const k = kcal100(fd.n);
  return k == null ? null : ((cru({ ...fd, q }) * 1000) / 100) * k;
}
export const somaKcal = (meals: Refeicao[]) =>
  meals
    .flatMap(m => m.foods || [])
    .reduce(
      (a, fd) => {
        const k = kcal(fd);
        return k == null ? { ...a, miss: a.miss + 1 } : { ...a, k: a.k + k };
      },
      { k: 0, miss: 0 },
    );
export const kcalTexto = (s: { k: number; miss: number }, sem = true) => {
  const r = Math.round(s.k / 10) * 10;
  return `cerca de ${r >= 1000 ? r.toLocaleString('pt-BR') : r} kcal${sem && s.miss ? ` (sem ${s.miss === 1 ? '1 alimento' : `${s.miss} alimentos`} que o Homya não conhece)` : ''}`;
};
export type CfgDieta = typeof DIETA;
export function cfgDieta(g: Pick<Habito, 'cfg'>): CfgDieta {
  const c = { ...DIETA, ...(g.cfg || {}) } as CfgDieta;
  return {
    ...c,
    wd: Array.isArray(c.wd) && c.wd.length ? c.wd : DIETA.wd,
    meals: Array.isArray(c.meals) ? c.meals : [],
    ppl: Math.max(1, Math.round(num(c.ppl)) || 1),
    per: PERIODOS_DIETA[c.per] ? c.per : 'w',
  };
}
export const diaDeDieta = (c: CfgDieta, dia: string) => c.wd.includes(deYmd(dia).getDay());
export const diasNoPeriodo = (c: CfgDieta, per: PeriodoDieta) => ((PERIODOS_DIETA[per][1] * c.wd.length) / 7) * c.ppl; // dias de dieta × pessoas

/* ---------- preço: o da pessoa, ou o da última compra do mesmo produto, em qualquer medida que se converta ---------- */
const chaveDe = (fd: Pick<Alimento, 'n' | 'prod'>) => fd.prod || chaveProduto(fd.n);
export const comprasDoAlimento = (fd: Alimento, precos: ItemPreco[]) => {
  const k = chaveDe(fd);
  return k ? precos.filter(r => r.key === k && r.up != null && fator(fd, r)) : [];
};
/* comprado pelo nome, mas numa medida que não se converte (o café em "un"): a medida das compras, para pedir quanto vem em cada uma */
export const medidaDiferente = (fd: Alimento, precos: ItemPreco[]) => {
  const k = chaveDe(fd),
    r = k && precos.find(x => x.key === k && x.dim);
  return r ? (r.quantity ? String(r.quantity).replace(/^[\d.,\s×x]+/, '') : DIM_NOME[r.dim!]) || DIM_NOME[r.dim!] : null;
};
type Ultima = ItemPreco & { fx: number };
const pacoteNaMedida = (fd: Alimento, last: Ultima | null) =>
  pacoteDoRotulo(fd) || (num(last?.amt) > 0 && last!.fx ? num(last!.amt) * last!.fx : null) || (fd.u === 'un' ? unidadeDe(fd.n).pk || null : null);
export type Preco = { up: number; src: 'you' | 'hist'; last: Ultima | null; pu: number | null };
/* o preço na medida da dieta (por kg, L ou unidade): o preço do pacote que a pessoa escreveu (pp), o antigo (p), ou o da última compra */
export function precoDoAlimento(fd: Alimento, precos: ItemPreco[]): Preco | null {
  const L = comprasDoAlimento(fd, precos).slice(0, 6),
    last: Ultima | null = L[0] ? { ...L[0], fx: fator(fd, L[0])! } : null,
    pp = qtd(fd.pp),
    pu = pacoteNaMedida(fd, last);
  if (pp > 0 && pu) return { up: pp / pu, src: 'you', last, pu };
  if (qtd(fd.p) > 0) return { up: qtd(fd.p), src: 'you', last, pu };
  if (!last) return null;
  return { up: num(last.up) / last.fx, src: 'hist', last, pu };
}
/* vendido a granel, no peso: fruta, legume, verdura, carne, frango, peixe e o pão francês. Comprado em kg, não vira "2 de 1 kg" */
const GRANEL =
  /\bpao\b(?! (de )?(forma|integral|sanduiche|leite|queijo))|banana|\bmacas?\b|laranja|tangerina|mexerica|bergamota|\bperas?\b|kiwi|mamao|melancia|melao|abacate|manga|uva|tomate|pepino|abobrinha|brocolis|legume|cenoura|beterraba|abobora|chuchu|batata|mandioca|aipim|macaxeira|alface|rucula|couve|espinafre|carne|patinho|acem|alcatra|coxao|musculo|contra.?file|bife|frango|sobrecoxa|coxa|porco|lombo|pernil|suino|tilapia|peixe|merluza|salmao|pescada/;
export const aGranel = (n: string) => GRANEL.test(norm(n));
/* 0,995 kg já é "1 kg", não "1000 g" */
export const quantoTexto = (dim: Dim, amt: number, n: string) =>
  dim === 'u'
    ? (k => `${k} ${nomeDaUnidade({ n, u: 'un' }, k)}`)(Math.ceil(amt - 1e-9))
    : amt < 0.995
      ? `${Math.max(10, Math.round(amt * 100) * 10)} ${dim === 'm' ? 'g' : 'ml'}`
      : `${fmt(Math.round(amt * 100) / 100)} ${BASE_DIETA[dim]}`;
/* pacote fechado: comprado em pacote ou caixa, ou em "1 un" que é o pacote; sem compra, o pacote escrito pela pessoa */
const fechado = (fd: Alimento, last: Ultima | null) =>
  last ? last.dim === 'p' || last.dim === 'c' || (last.dim === 'u' && last.fx !== 1) : !!(pacoteDoRotulo(fd) || (fd.u === 'un' && unidadeDe(fd.n).pk));
/* quantos do que se compra: "2 pacotes de 20 fatias", ou "3 de 1 kg"; qty é o que vai para a lista de Compras */
function pacotes(fd: Alimento, last: Ultima | null, n: number, sealed: boolean, pu: number) {
  const cx = last?.dim === 'c',
    pk = pacoteDoRotulo(fd),
    q = (pk ? String(fd.pk).trim() : '') || last?.quantity || '';
  if (sealed)
    return {
      n,
      q,
      t: `${n} ${cx ? (n === 1 ? 'caixa' : 'caixas') : n === 1 ? 'pacote' : 'pacotes'}${pu ? ` de ${quantoTexto(POR_DIA[fd.u || 'g'][0], pu, fd.n)}` : ''}`,
      qty: `${n} ${cx ? 'cx' : 'pct'}`,
    };
  return { n, q, t: `${n} de ${q}`, qty: juntarQtd(comEmbalagens(n, q)) };
}
export type ItemDaDieta = {
  key: string;
  n: string;
  dim: Dim;
  amt: number;
  fd: Alimento;
  pr: Preco | null;
  cost: number | null;
  pack: (ReturnType<typeof pacotes> & { v: number }) | null;
};
/* a lista do período: cada alimento uma vez (o frango do almoço e o do jantar somam), do que custa mais para o que custa menos */
export function listaDaDieta(c: CfgDieta, per: PeriodoDieta, precos: ItemPreco[]): ItemDaDieta[] {
  const k = diasNoPeriodo(c, per),
    by = new Map<string, { key: string; n: string; dim: Dim; amt: number; fd: Alimento }>();
  c.meals.forEach(m =>
    (m.foods || []).forEach(fd => {
      const dim = POR_DIA[fd.u]?.[0];
      if (!dim || !(num(fd.q) > 0)) return;
      const key = chaveProduto(fd.n) + '|' + dim,
        x = by.get(key) || { key, n: fd.n, dim, amt: 0, fd };
      x.amt += cru(fd) * k;
      by.set(key, x);
    }),
  );
  return [...by.values()]
    .map(x => {
      const pr = precoDoAlimento(x.fd, precos),
        last = pr?.last,
        cost = pr ? centavos(x.amt * pr.up) : null;
      /* comprado no peso (kg, g, L) e vendido a granel: compra-se o que a dieta pede, sem pacote. O pão francês da dieta em
         unidades vira o peso ("cerca de 350 g"); a batata-doce em kg já diz quanto, sem "compra 2 de 1 kg" */
      if (last && (last.dim === 'm' || last.dim === 'v') && !pacoteDoRotulo(x.fd) && aGranel(x.n)) {
        if (x.dim === last.dim) return { ...x, pr, cost, pack: null };
        const w = x.dim === 'u' ? unidadeDe(x.n).w : null;
        if (w) {
          const q = quantoTexto(last.dim, Math.ceil((x.amt * w) / 50 - 1e-9) * 0.05, x.n);
          return { ...x, pr, cost, pack: { n: 1, q, t: `cerca de ${q}`, qty: q, v: cost ?? 0 } };
        }
      }
      /* comprado em unidades (o leite em "12 un", 1 L cada): a conta é por unidade, "2 un de 1 L", não "1 de 12 un" */
      const solta = last?.dim === 'u' && x.dim !== 'u' && !pacoteDoRotulo(x.fd) && last.fx > 0,
        pu = solta ? last!.fx : pr?.pu,
        sealed = !solta && !!pu && fechado(x.fd, last ?? null);
      const n = pu ? Math.max(1, Math.ceil(x.amt / pu - 1e-9)) : 0;
      return {
        ...x,
        pr,
        cost,
        pack: solta
          ? { n, q: quantoTexto(x.dim, pu!, x.n), t: `${n} un de ${quantoTexto(x.dim, pu!, x.n)}`, qty: `${n} un`, v: centavos(n * pu! * pr!.up) }
          : pu && (sealed || Math.abs(pu - x.amt) > pu * 0.05)
            ? { ...pacotes(x.fd, last ?? null, n, sealed, pu), v: centavos(n * pu * pr!.up) }
            : null,
      };
    })
    .sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1) || a.n.localeCompare(b.n));
}
/* a verba vale no período dela; nos outros, a parte proporcional */
export const verbaNoPeriodo = (c: CfgDieta, per: PeriodoDieta) => (num(c.bud) > 0 ? centavos((num(c.bud) * PERIODOS_DIETA[per][1]) / PERIODOS_DIETA[c.per][1]) : null);
export function somaDaDieta(c: CfgDieta, per: PeriodoDieta, precos: ItemPreco[]) {
  const L = listaDaDieta(c, per, precos),
    tot = centavos(L.reduce((s, x) => s + (x.cost || 0), 0));
  return { L, tot, none: L.filter(x => x.cost == null).length, bud: verbaNoPeriodo(c, per) };
}

/* ---------- refeições feitas: um registro por dia ---------- */
export const registroDoDia = (g: Habito, c: Ctx, dia = c.hoje): Entrada | null => c.entradas.find(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia) || null;
export const feitas = (g: Habito, c: Ctx, dia = c.hoje): string[] => registroDoDia(g, c, dia)?.info?.m || [];
/* o que comeu fora do plano (a barra de proteína, o whey): no mesmo registro do dia, em info.x, com as kcal e os macros já
   contados na hora (o registro cabe em 1 KB: até 10 por dia) */
export type Extra = { id: string; n: string; q: number; u: 'g' | 'ml' | 'un'; k: number; p: number; c: number; g: number };
export const EXTRAS_MAX = 10;
export const extras = (g: Habito, c: Ctx, dia = c.hoje): Extra[] => {
  const x = registroDoDia(g, c, dia)?.info?.x;
  return Array.isArray(x) ? x : [];
};
export const kcalExtras = (L: Extra[]) => L.reduce((s, x) => s + num(x.k), 0);
/* o info do dia com as refeições e os extras: sem nenhum dos dois, null (o registro some) */
export const infoDoDia = (m: string[], x: Extra[]) => (m.length || x.length ? { ...(m.length ? { m } : {}), ...(x.length ? { x } : {}) } : null);
/* a próxima refeição do dia (timed = false: só as sem horário) */
export const proximaRefeicao = (g: Habito, c: Ctx, dia = c.hoje, timed = true) => {
  const cf = cfgDieta(g),
    d = feitas(g, c, dia);
  return diaDeDieta(cf, dia) ? cf.meals.find(m => !d.includes(m.id) && (timed || !m.at)) || null : null;
};
const hmTexto = (s: string) => {
  const m = hm(s);
  return m == null ? '' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
export { hmTexto as horaDaRefeicao };
export const alimentosTexto = (m: Refeicao) => (m.foods || []).map(x => x.n).join(', ');

/* ---------- gasto real: o que a dieta usou do que a casa comprou ---------- */
const chavesDaDieta = (c: CfgDieta) => [
  ...new Map(
    c.meals
      .flatMap(m => (m.foods || []).map(x => [chaveDe(x), x] as [string, Alimento]))
      .filter(([k, x]) => k && POR_DIA[x.u || 'g'])
      .map(x => [x[0] + '|' + x[1].u, x] as [string, [string, Alimento]]),
  ).values(),
];
/* de cada compra do alimento, só a parte que a dieta come no período (por dia × dias × pessoas), pelo preço daquela compra;
   a dieta nova só conta as compras desde o dia em que nasceu */
export function gastoReal(c: CfgDieta, a: string, b: string, born: string | null, precos: (ItemPreco & { date: string })[]) {
  if (born && born > a) a = born;
  if (a >= b) return 0;
  let days = 0;
  for (let d = a; d < b; d = somarDias(d, 1)) if (diaDeDieta(c, d)) days++;
  const keys = chavesDaDieta(c),
    need = new Map<string, number>();
  c.meals.forEach(m =>
    (m.foods || []).forEach(fd => {
      const k = chaveDe(fd) + '|' + (fd.u || 'g');
      need.set(k, (need.get(k) || 0) + cru(fd) * days * c.ppl);
    }),
  );
  let tot = 0;
  precos
    .filter(r => r.date >= a && r.date < b && r.price != null)
    .sort((x, y) => String(x.date).localeCompare(String(y.date)))
    .forEach(r => {
      const hit = keys.find(([k, fd]) => String(r.key || '') === k && fator(fd, r));
      if (!hit) return;
      const k = hit[0] + '|' + (hit[1].u || 'g'),
        left = need.get(k) || 0,
        got = num(r.amt) * fator(hit[1], r)!;
      if (!(left > 0) || !(got > 0)) return;
      const take = Math.min(left, got);
      tot += (num(r.price) * take) / got;
      need.set(k, left - take);
    });
  return centavos(tot);
}
/* o período de agora: semana (segunda a domingo), quinzena (1–15 e 16–fim) ou mês */
export function periodoDaDieta(per: PeriodoDieta, t: string): [string, string] {
  if (per === 'w') {
    const a = inicio('week', t);
    return [a, proximo('week', a)];
  }
  const m0 = t.slice(0, 8) + '01',
    m1 = proximo('month', m0);
  return per === 'm' ? [m0, m1] : +t.slice(8, 10) <= 15 ? [m0, t.slice(0, 8) + '16'] : [t.slice(0, 8) + '16', m1];
}

/* ---------- pôr na lista de Compras: o que já está no carrinho também já estava; o que Em casa marca como "Tem" não volta ---------- */
export type PlanoLista = { add: { title: string; quantity: string }[]; up: { id: string; title: string; de: string | null; para: string }[]; had: string[]; tem: string[] };
export function planoDaLista(
  c: CfgDieta,
  per: PeriodoDieta,
  precos: ItemPreco[],
  lista: { id: string; title: string; quantity: string | null; checked: boolean }[],
  temEmCasa: Set<string>,
): PlanoLista {
  const L = listaDaDieta(c, per, precos),
    have = new Map(lista.filter(i => !i.checked).map(i => [chaveProduto(i.title), i])),
    cart = new Set(lista.filter(i => i.checked).map(i => chaveProduto(i.title)));
  const P: PlanoLista = { add: [], up: [], had: [], tem: [] };
  L.forEach(x => {
    const qty = x.pack ? x.pack.qty : quantoTexto(x.dim, x.amt, x.n),
      k = chaveProduto(x.n),
      it = have.get(k);
    if (!it && cart.has(k)) return void P.had.push(x.n);
    if (!it && temEmCasa.has(k)) return void P.tem.push(x.n);
    if (it) {
      const q = lerMedida(it.quantity),
        q2 = lerMedida(qty);
      if (q && q2 && q.dim === q2.dim && q.amt < q2.amt - 1e-9) P.up.push({ id: it.id, title: it.title, de: it.quantity, para: qty });
      else P.had.push(x.n);
      return;
    }
    P.add.push({ title: x.n, quantity: qty });
  });
  return P;
}
/* Executa as duas partes do plano e anuncia apenas alterações efetivamente iniciadas.
   O desfazer inverte a ordem das operações. A fila ainda confirma a gravação no servidor. */
export function aplicarPlanoLista(
  previsto: PlanoLista,
  acoes: {
    adicionar: (x: PlanoLista['add'][number]) => (() => void) | undefined;
    atualizar: (x: PlanoLista['up'][number]) => (() => void) | undefined;
  },
) {
  const plano: PlanoLista = { ...previsto, add: [], up: [] };
  const voltas: (() => void)[] = [];
  let falhas = 0;
  for (const item of previsto.add) {
    const voltar = acoes.adicionar(item);
    if (voltar) {
      plano.add.push(item);
      voltas.push(voltar);
    } else falhas++;
  }
  for (const item of previsto.up) {
    const voltar = acoes.atualizar(item);
    if (voltar) {
      plano.up.push(item);
      voltas.push(voltar);
    } else falhas++;
  }
  return { plano, falhas, desfazer: voltas.length ? () => [...voltas].reverse().forEach(v => v()) : undefined };
}
export function avisoDoPlano(P: PlanoLista) {
  if (!P.add.length && !P.up.length)
    return P.had.length ? 'Os alimentos da dieta já estão na lista' : P.tem.length ? 'Os alimentos da dieta já tem em casa' : 'Nada para pôr na lista';
  return [
    P.add.length ? `${P.add.length} alimento${P.add.length === 1 ? '' : 's'} na lista` : '',
    P.up.length === 1 ? `${P.up[0].title}: ${P.up[0].de} → ${P.up[0].para}` : P.up.length ? `${P.up.length} com a quantidade da dieta` : '',
    P.had.length ? (P.had.length === 1 ? `${P.had[0]} já estava` : `${P.had.length} já estavam`) : '',
    P.tem.length ? (P.tem.length === 1 ? `${P.tem[0]}: tem em casa` : `${P.tem.length} têm em casa`) : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/* ---------- trocar por um mais barato: o mesmo grupo, a mesma quantidade do nutriente principal, com preço das suas compras ---------- */
export const nutrientePorUnidade = (n: string) => {
  const i = infoDoAlimento(n),
    w = unidadeDe(n).w;
  return i ? (w ? (w / 100) * i.nut : i.nutU || null) : null;
};
export const grupoTexto = (g: string) => (g === 'c' ? 'carboidrato' : 'proteína');
export function trocas(fd: Alimento, precos: ItemPreco[], per: PeriodoDieta = 'w', ppl = 1) {
  const i = infoDoAlimento(fd.n),
    pr = precoDoAlimento(fd, precos);
  if (!i || !pr || !(num(fd.q) > 0)) return [];
  const raw = cru(fd),
    nut = fd.u === 'un' ? num(fd.q) * (nutrientePorUnidade(fd.n) || 0) : ((raw * 1000) / 100) * i.nut;
  if (!(nut > 0)) return [];
  const k = PERIODOS_DIETA[per][1] * ppl,
    cost = raw * pr.up * k,
    me = chaveProduto(fd.n);
  return TROCAS[i.grp]
    .filter(([n]) => chaveProduto(n) !== me && !me.includes(chaveProduto(n)))
    .map(([n, u]) => {
      const j = infoDoAlimento(n),
        alt: Alimento = { id: '', n, u, q: 0 },
        L = comprasDoAlimento(alt, precos).slice(0, 6);
      if (!j || !L.length || (u === 'un' && !nutrientePorUnidade(n))) return null;
      const up = L.reduce((s, r) => s + num(r.up) / fator(alt, r)!, 0) / L.length;
      const q = u === 'un' ? Math.ceil(nut / nutrientePorUnidade(n)!) : Math.max(10, Math.round(((nut / j.nut) * 100) / j.f / 10) * 10);
      const c2 = cru({ n, u, q, cz: u === 'un' ? undefined : true }) * up * k;
      return { n, u, q, save: centavos(cost - c2) };
    })
    .filter((x): x is { n: string; u: Alimento['u']; q: number; save: number } => !!x && x.save >= 1)
    .sort((a, b) => b.save - a.save)
    .slice(0, 3);
}
export const sugestoes = (m: Refeicao | null | undefined) => {
  const have = new Set((m?.foods || []).map(x => chaveProduto(x.n)));
  return SUGESTOES.find(r => r[0].test(norm(m?.n || '')))![1]
    .filter(n => !have.has(chaveProduto(n)))
    .slice(0, 8);
};

/* ---------- salvar: confere cada alimento e monta o cfg ---------- */
export type FormDieta = {
  meals: Refeicao[];
  per: PeriodoDieta;
  bud: string;
  wd: number[];
  ppl: string;
  warn: boolean;
  show: string | null;
  /* o alvo de kcal escrito e o corpo para calcular (energia.ts); vazios, a dieta segue sem alvo */
  kt?: string;
  kg?: string;
  cm?: string;
  age?: string;
  sex?: 'f' | 'm';
  obj?: 'perder' | 'manter' | 'ganhar';
};
export type ErroDieta = { campo: string; frase: string; refeicao?: number; alimento?: number };
export function montarDieta(
  f: FormDieta,
  cfg0: Record<string, any> | null,
): { erro: ErroDieta } | { row: { target: number; unit: string; period: 'week'; due: null; private: true; cfg: Record<string, any> } } {
  const L = f.meals || [];
  for (let i = 0; i < L.length; i++)
    for (let j = 0; j < (L[i].foods || []).length; j++) {
      const fd = L[i].foods[j],
        med = !!(fd.m && MEDIDAS[fd.m]),
        q = lerNumero(med ? fd.mq : fd.q),
        p = lerNumero(fd.p),
        pp = lerNumero(fd.pp),
        kc = lerNumero(fd.kc),
        pk = String(fd.pk ?? '').trim();
      if (!String(fd.n || '').trim()) continue;
      const onde = { refeicao: i, alimento: j };
      if (q == null || q <= 0 || q > (med ? 50 : 5000))
        return { erro: { ...onde, campo: 'q', frase: `Escreva quanto de ${String(fd.n).trim().toLowerCase()} por dia, como ${fd.u === 'un' || med ? '2' : '150'}.` } };
      if ((p != null && p < 0) || (pp != null && pp < 0)) return { erro: { ...onde, campo: 'p', frase: 'Confira o seu preço, como 21,90.' } };
      if (kc != null && (kc < 0 || kc > 2000)) return { erro: { ...onde, campo: 'kc', frase: 'Confira as kcal, como 250 (de 0 a 2000).' } };
      if (pk && !pacoteDoRotulo(fd))
        return { erro: { ...onde, campo: 'pk', frase: `Escreva como no rótulo, como “${fd.u === 'un' ? '20 un' : fd.u === 'ml' ? '1 L' : '500 g'}”.` } };
    }
  const novoId = () => Math.random().toString(36).slice(2, 8);
  const meals = L.map(m => ({
    id: m.id || novoId(),
    n:
      String(m.n || '')
        .trim()
        .slice(0, 30) || 'Refeição',
    at: /^\d{2}:\d{2}$/.test(m.at || '') ? m.at : '',
    foods: (m.foods || [])
      .filter(fd => String(fd.n || '').trim())
      .map(fd => {
        const n = String(fd.n).trim(),
          mq = fd.m && MEDIDAS[fd.m] ? num(lerNumero(fd.mq)) : 0,
          u = mq > 0 ? unidadeDaMedida(n) : POR_DIA[fd.u] ? fd.u : 'g',
          p = num(lerNumero(fd.p)),
          pp = num(lerNumero(fd.pp)),
          kc = num(lerNumero(fd.kc)),
          pk = String(fd.pk ?? '')
            .trim()
            .slice(0, 12);
        return {
          id: fd.id || novoId(),
          n: String(fd.n).trim().slice(0, 40),
          q: mq > 0 ? Math.round(mq * pesoDaMedida(n, fd.m!) * 10) / 10 : num(lerNumero(fd.q)),
          u,
          ...(mq > 0 ? { m: fd.m, mq } : {}),
          ...(u !== 'un' && infoDoAlimento(fd.n)?.f !== 1 && fd.cz === false ? { cz: false } : {}),
          ...(p > 0 ? { p } : {}),
          ...(pp > 0 ? { pp } : {}),
          ...(kc > 0 ? { kc: Math.min(2000, kc) } : {}),
          ...(pk && pacoteDoRotulo({ ...fd, u, pk }) ? { pk } : {}),
          ...(fd.prod ? { prod: String(fd.prod).slice(0, 60) } : {}),
        } as Alimento;
      })
      .slice(0, 15),
  }))
    .filter(m => m.foods.length)
    .slice(0, 8);
  if (!meals.length) return { erro: { campo: 'add', frase: 'Adicione pelo menos um alimento, como “Arroz”.' } };
  const wd = [...new Set((f.wd || []).map(Number))].filter(d => d >= 0 && d <= 6).sort();
  if (!wd.length) return { erro: { campo: 'wd', frase: 'Escolha pelo menos um dia da dieta.' } };
  const bud = lerNumero(f.bud);
  if (bud != null && bud < 0) return { erro: { campo: 'bud', frase: 'Escreva a verba em reais, como 400,00.' } };
  if (bud != null && bud > 0 && bud <= 5)
    return {
      erro: { campo: 'bud', frase: `Verba de ${brl(bud)}? O campo enche pela direita, como no app do banco: para ${brl(bud * 100)}, escreva ${String(Math.round(bud * 100))}00.` },
    };
  const kt = lerNumero(f.kt);
  if (kt != null && kt > 0 && (kt < 800 || kt > 6000)) return { erro: { campo: 'kt', frase: 'Escreva o alvo em kcal por dia, de 800 a 6.000, como 2000.' } };
  const kg = lerNumero(f.kg),
    cm = lerNumero(f.cm),
    age = lerNumero(f.age),
    algum = [kg, cm, age].some(v => v != null && v > 0);
  if (algum) {
    if (!(kg != null && kg >= 30 && kg <= 300)) return { erro: { campo: 'kg', frase: 'Escreva o seu peso em kg, como 70.' } };
    if (!(cm != null && cm >= 120 && cm <= 230)) return { erro: { campo: 'cm', frase: 'Escreva a altura em cm, como 170.' } };
    if (!(age != null && age >= 14 && age <= 100)) return { erro: { campo: 'age', frase: 'Escreva a idade em anos, de 14 a 100.' } };
  }
  const body = algum ? { kg, cm: Math.round(cm!), age: Math.round(age!), sex: f.sex === 'm' ? 'm' : 'f', obj: f.obj || 'manter' } : null;
  const per = PERIODOS_DIETA[f.per] ? f.per : 'w',
    ppl = Math.min(20, Math.max(1, Math.round(num(lerNumero(f.ppl))) || 1));
  return {
    row: {
      target: meals.length * wd.length,
      unit: 'refeições',
      period: 'week',
      due: null,
      /* peso, altura, idade e sexo (cfg.body) são dado de saúde: a dieta é sempre "Só eu", até numa casa com mais gente (IA-020) */
      private: true,
      cfg: {
        ...(cfg0 || {}),
        per,
        bud: bud != null && bud > 0 ? bud : null,
        wd,
        ppl,
        warn: !!f.warn,
        show: f.show && MOSTRAR_DIETA[f.show] && f.show !== 'ref' ? f.show : null,
        meals,
        ...(f.kt !== undefined ? { kt: kt != null && kt > 0 ? Math.round(kt) : null } : {}),
        ...(f.kg !== undefined ? { body } : {}),
      },
    },
  };
}

KIT.diet = {
  prog: (g, c) => {
    const cf = cfgDieta(g),
      T = cf.meals.length * cf.wd.length || 1,
      from = inicio('week', c.hoje),
      to = proximo('week', from),
      show = MOSTRAR_DIETA[cf.show || ''] ? cf.show! : 'ref';
    const feitasHoje = feitas(g, c),
      kc = somaKcal(cf.meals),
      eat = Math.round(somaKcal(cf.meals.filter(m => feitasHoje.includes(m.id))).k + kcalExtras(extras(g, c))),
      tot = Math.round(kc.k / 10) * 10,
      nf = (v: number) => v.toLocaleString('pt-BR');
    const cur = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= from && e.on_day < to).reduce((s, e) => s + (e.info?.m || []).length, 0),
      nx = proximaRefeicao(g, c);
    const on = diaDeDieta(cf, c.hoje),
      nh = on ? cf.meals.length : 0,
      dh = on ? cf.meals.filter(m => feitasHoje.includes(m.id)).length : 0;
    const base = { cur, alvo: T, pct: Math.min(1, cur / T), val: String(cur), de: `${T} refeiç${T === 1 ? 'ão' : 'ões'} na semana`, log: [], periodo: true };
    const off = { pct: 0, rotulo: 'livre', aria: 'hoje sem dieta' },
      next = nx ? `próxima: ${nx.n.toLowerCase()}${nx.at ? ` às ${hmTexto(nx.at)}` : ''}` : 'dia completo';
    if (show === 'sem')
      return {
        ...base,
        anel: { pct: Math.min(1, cur / T), rotulo: `${cur}/${T} sem`, aria: `${cur} de ${T} refeições na semana` },
        falta: `${cur} de ${T} refeiç${T === 1 ? 'ão' : 'ões'} na semana`,
      };
    if (show === 'gasto') {
      const R0 = (v: number) => brl(Math.round(v)).replace(/,00$/, ''),
        [a, b] = periodoDaDieta(cf.per, c.hoje),
        sp = gastoReal(cf, a, b, nasceu(g, c.hoje), c.precos || []),
        bud = num(cf.bud) > 0 ? num(cf.bud) : null,
        pw = PERIODOS_DIETA[cf.per][2];
      // gasto acima da verba não vira "feito": o anel para antes do fim
      return {
        ...base,
        anel: { pct: bud ? Math.min(0.99, sp / bud) : 0, rotulo: R0(sp), aria: `${brl(sp)} gastos ${pw}${bud ? ` de ${brl(bud)}` : ''}` },
        falta: bud ? `${R0(sp)} de ${R0(bud)} ${pw}` : `${R0(sp)} gastos ${pw}`,
      };
    }
    if (show === 'kcal' && kc.k > 0)
      return {
        ...base,
        anel: on ? { pct: Math.min(1, eat / kc.k), rotulo: `${nf(eat)} kcal`, aria: `${nf(eat)} de ${nf(tot)} kcal hoje` } : off,
        falta: !on ? 'hoje sem dieta' : eat >= kc.k - 5 ? 'dia completo' : `faltam ${nf(Math.round((kc.k - eat) / 10) * 10)} kcal hoje`,
      };
    // com alvo de kcal, as kcal ficam no cartão Kcal de hoje da janela: a linha diz as refeições de hoje, sem repetir o número
    const comAlvo = alvoKcal(g.cfg) != null;
    // padrão: o anel conta as refeições de hoje ("1/3") e a linha diz as kcal de hoje
    return {
      ...base,
      anel: on ? { pct: nh ? dh / nh : 0, rotulo: `${dh}/${nh}`, aria: `${dh} de ${nh} refeiç${nh === 1 ? 'ão' : 'ões'} hoje` } : off,
      falta: !on ? 'hoje sem dieta' : kc.k > 0 && !comAlvo ? `${nf(eat)} de ${nf(tot)} kcal hoje` : nh ? `${dh} de ${nh} refeiç${nh === 1 ? 'ão' : 'ões'} hoje` : next,
    };
  },
  hoje: (g, c) => !!proximaRefeicao(g, c, c.hoje, false), // só as sem horário: as com horário estão na linha do tempo
};

/* o diário da dieta (a Evolução da página): as kcal de cada dia com registro, das refeições marcadas e do que comeu fora do plano */
export const kcalDoDia = (g: Habito, c: Ctx, dia: string) => {
  const m = feitas(g, c, dia);
  return Math.round(somaKcal(cfgDieta(g).meals.filter(r => m.includes(r.id))).k + kcalExtras(extras(g, c, dia)));
};
export function diarioDaDieta(g: Habito, c: Ctx, desde: string | null) {
  const dias = [...new Set(c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && (!desde || e.on_day >= desde)).map(e => e.on_day))].sort().reverse();
  return dias.map(dia => ({ dia, k: kcalDoDia(g, c, dia), ref: feitas(g, c, dia).length, fora: extras(g, c, dia).length }));
}

/* a Dieta que nasce de uma parte de meta (Gus, 31/10): as refeições de sempre, todos os dias, ainda sem alimentos. Marcar as
   refeições já conta os dias no plano; a página convida a montar o plano em Editar (planoVazio) */
export function dietaDaMeta(title: string) {
  const novoId = () => Math.random().toString(36).slice(2, 8);
  const meals = REFEICOES_INICIAIS.map(n => ({ id: novoId(), n, at: '', foods: [] as Alimento[] }));
  return {
    kind: 'diet',
    title: title.trim().slice(0, 60) || 'Dieta',
    emoji: null,
    private: true,
    contrib: 'me',
    contributors: [],
    due: null,
    start_value: null,
    target: meals.length * 7,
    unit: 'refeições',
    period: 'week',
    task_title: null,
    steps: null,
    cfg: { per: 'w', bud: null, wd: [0, 1, 2, 3, 4, 5, 6], ppl: 1, warn: true, show: null, meals },
  };
}
export const planoVazio = (g: { cfg: Record<string, any> | null }) => !cfgDieta(g).meals.some(m => m.foods.length);

/* a dieta nova em etapas (Gus, 31/10): [pergunta, frase], na ordem da janela */
export const PASSOS_DIETA: [string, string][] = [
  ['Quais refeições você faz?', 'O nome, a hora e o que entra em cada uma. Dá para mudar depois.'],
  ['Em que dias?', 'E quantas pessoas comem: a compra da dieta multiplica por elas.'],
  ['Quer um alvo de calorias?', 'Com o peso, a altura e a idade, o Homya calcula. Se não quiser agora, pule.'],
  ['Quanto vai para a compra?', 'O período da compra e a verba, se quiser um limite.'],
  ['O que o anel mostra?', 'O número que você vê em Pessoal e no Hoje. Depois é só começar.'],
];

/* em que etapa mora o erro (para voltar a ela): refeições e alimentos, dias, corpo e alvo, verba */
export function passoDoErro(e: ErroDieta) {
  if (e.refeicao != null || e.campo === 'add' || e.campo === 'meals') return 0;
  if (e.campo === 'wd' || e.campo === 'ppl') return 1;
  if (['kg', 'cm', 'age', 'kt'].includes(e.campo)) return 2;
  if (e.campo === 'bud') return 3;
  return 4;
}
