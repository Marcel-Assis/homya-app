/* Medidas das compras (js/precos.js e js/shop.js do PWA), sem tela: "5 kg", "500 g", "12 × 350 ml" viram { dim, amt } para comparar
   preços na mesma medida. dim: m = massa (kg), v = volume (L), u = unidades, p = pacotes, c = caixas. A dieta usa para achar o preço. */
import { chaveProduto, dobrar } from './anotar';

export type Dim = 'm' | 'v' | 'u' | 'p' | 'c';
const UNID: Record<string, [string, Dim, number]> = {
  kg: ['kg', 'm', 1],
  kilo: ['kg', 'm', 1],
  kilos: ['kg', 'm', 1],
  quilo: ['kg', 'm', 1],
  quilos: ['kg', 'm', 1],
  g: ['g', 'm', 0.001],
  gr: ['g', 'm', 0.001],
  grama: ['g', 'm', 0.001],
  gramas: ['g', 'm', 0.001],
  l: ['L', 'v', 1],
  lt: ['L', 'v', 1],
  litro: ['L', 'v', 1],
  litros: ['L', 'v', 1],
  ml: ['ml', 'v', 0.001],
  un: ['un', 'u', 1],
  und: ['un', 'u', 1],
  unid: ['un', 'u', 1],
  unidade: ['un', 'u', 1],
  unidades: ['un', 'u', 1],
  '': ['un', 'u', 1],
  lata: ['un', 'u', 1],
  latas: ['un', 'u', 1],
  garrafa: ['un', 'u', 1],
  garrafas: ['un', 'u', 1],
  rolo: ['un', 'u', 1],
  rolos: ['un', 'u', 1],
  dz: ['dz', 'u', 12],
  duzia: ['dz', 'u', 12],
  duzias: ['dz', 'u', 12],
  pct: ['pct', 'p', 1],
  pcts: ['pct', 'p', 1],
  pc: ['pct', 'p', 1],
  pacote: ['pct', 'p', 1],
  pacotes: ['pct', 'p', 1],
  cx: ['un', 'c', 1],
  caixa: ['un', 'c', 1],
  caixas: ['un', 'c', 1],
};
export const DIM_NOME: Record<Dim, string> = { m: 'kg', v: 'L', u: 'un', p: 'pct', c: 'cx' };

/* "500 g" → { dim: 'm', amt: 0.5 }; "2 x 1 L" → { dim: 'v', amt: 2 }; null quando não é medida */
export function lerMedida(q: string | null | undefined): { dim: Dim; amt: number } | null {
  let s = dobrar(String(q || ''))
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return null;
  s = s.replace(/\b(\d{1,3})\.(\d{3})(?!\d)(?=\s?(g|gr|grama|gramas|ml|un|und)\b)/g, '$1$2').replace(',', '.'); // "1.000 g" é mil gramas
  let m = s.match(/^(\d+(?:\.\d+)?) ?x ?(\d+(?:\.\d+)?) ?([a-z]*)\.?$/),
    mult = 1,
    n: number,
    unit: string;
  if (m) {
    mult = +m[1];
    n = +m[2];
    unit = m[3];
  } else {
    m = s.match(/^(\d+(?:\.\d+)?) ?([a-z]*)\.?$/);
    if (!m) return null;
    n = +m[1];
    unit = m[2];
  }
  const e = UNID[unit];
  if (!e) return null;
  const amt = n * mult * e[2];
  return amt > 0 ? { dim: e[1], amt } : null;
}

/* um item comprado pronto para comparar: a chave do produto, a medida e o preço por kg, L ou un */
export type ItemPreco = { key: string; dim: Dim | null; amt: number | null; up: number | null; price: number | null; quantity: string | null; date: string; title: string };
export function paraComparar(i: { title: string; quantity: string | null; price: number | null }, date: string): ItemPreco {
  const key = chaveProduto(i.title),
    q = lerMedida(i.quantity),
    price = i.price == null ? null : Number(i.price);
  return { key, dim: q?.dim ?? null, amt: q?.amt ?? null, up: q && price != null ? price / q.amt : null, price, quantity: i.quantity, date, title: i.title };
}

/* quantidades com embalagens: "3 × 1 kg" vira "3 kg"; embalagem fechada (g, ml, L) fica "2 × 700 g" */
const EMBALAGEM = ['g', 'ml', 'L'];
const UNIDADES_LISTA = ['un', 'kg', 'g', 'L', 'ml', 'pct'];
const numQ = (s: string) => parseFloat(String(s || '').replace(',', '.')) || 0;
export const fmtQ = (v: number) => String(Math.round(v * 1000) / 1000).replace('.', ',');
function separarEmbalagens(q: string) {
  const m = String(q || '')
    .trim()
    .match(/^(\d+)\s*[x×]\s*(.+)$/i);
  return m && +m[1] > 0 ? { packs: +m[1], base: m[2].trim() } : { packs: 1, base: String(q || '').trim() };
}
function separarQtd(q: string) {
  q = separarEmbalagens(q).base;
  const m = String(q || '')
    .trim()
    .match(/^([\d.,]+)\s*([a-zA-Z]+)?$/);
  if (!m) return { qty: q || '', unit: '' };
  const u = UNIDADES_LISTA.find(x => x.toLowerCase() === (m[2] || '').toLowerCase()) || '';
  return u || !m[2] ? { qty: m[1], unit: u } : { qty: q, unit: '' };
}
export const comEmbalagens = (n: number, base: string) => (n > 1 ? `${n} × ${base}` : base);
export function juntarQtd(q: string) {
  const sp = separarEmbalagens(q);
  if (sp.packs <= 1) return sp.base;
  const b = separarQtd(sp.base),
    n = numQ(b.qty);
  if (EMBALAGEM.includes(b.unit) && n) return comEmbalagens(sp.packs, sp.base);
  return b.unit && n ? `${fmtQ(n * sp.packs)} ${b.unit}` : /[^\d.,\s]/.test(b.qty) ? q : `${sp.packs} un`;
}
