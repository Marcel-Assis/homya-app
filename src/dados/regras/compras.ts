/* Compras, sem tela e sem rede (testado em __tests__/compras.test.ts). As mesmas regras do PWA (js/shop.js e js/precos.js):
   a seção do mercado pelo nome (a escolha da casa vale mais que o dicionário), a previsão pelo último preço pago,
   a verba por ida, semana, quinzena ou mês, e o mesmo item que não entra duas vezes. */
import { brl } from '@/lib/datas';
import { chaveProduto } from './anotar';

export type ItemLista = { id: string; title: string; quantity: string | null; checked: boolean; checked_at?: string | null; price?: number | null; brand?: string | null; added_by?: string | null; created_at?: string };
export type Frequente = { id: string; title: string; quantity: string | null; uses: number };
export type Compra = { id: string; purchased_on: string; store: string | null; total: number; item_count: number; priced_count: number; created_by: string | null; created_at?: string };
export type ItemCompra = { id: string; purchase_id: string; title: string; quantity: string | null; price: number | null; brand?: string | null; ean?: string | null };
/* outras listas (shop_others): Farmácia, Livros… sem carrinho nem verba; o comprado com repetir volta sozinho (add_repeat_others) */
export type OutroItem = {
  id: string; list: string; title: string; price: number | null; link: string | null; done: boolean; done_at: string | null; created_by: string | null;
  created_at?: string; repeat_days: number | null; repeat_until: string | null; private: boolean; room?: string | null;
};
export type Verba = { valor: number | null; periodo: string | null; extra?: number | null; extraDesde?: string | null };

/* as seções do mercado, na ordem do corredor (AISLES do PWA) */
export const SECOES: { id: string; nome: string; emoji: string; termos: string[] }[] = [
  ['horti', 'Hortifrúti', '🥬', 'fruta, legume, verdura, banana, maçã, laranja, limão, mamão, melão, melancia, abacaxi, uva, morango, manga, pera, abacate, goiaba, maracujá, kiwi, ameixa, tangerina, mexerica, caqui, coco, tomate, cebola, alho, batata, batata doce, cenoura, beterraba, abóbora, abobrinha, chuchu, pepino, pimentão, berinjela, quiabo, jiló, mandioca, aipim, inhame, alface, rúcula, agrião, couve, repolho, brócolis, couve-flor, espinafre, salsinha, cebolinha, coentro, cheiro verde, hortelã, manjericão, gengibre, milho verde'],
  ['padaria', 'Padaria', '🥖', 'pão, pão francês, pão de forma, bisnaguinha, torrada, bolo, rosca, croissant, sonho, broa'],
  ['carnes', 'Carnes e peixes', '🥩', 'carne, carne moída, frango, peito de frango, coxa, sobrecoxa, asa, filé, peixe, tilápia, salmão, merluza, camarão, bacalhau, linguiça, calabresa, salsicha, bacon, costela, picanha, alcatra, patinho, acém, músculo, contrafilé, maminha, fraldinha, cupim, lombo, pernil, bisteca, carne seca, charque, fígado'],
  ['frios', 'Frios e laticínios', '🧀', 'leite, leite em pó, iogurte, queijo, queijo ralado, mussarela, muçarela, parmesão, requeijão, manteiga, margarina, nata, coalhada, presunto, mortadela, salame, peito de peru, blanquet, ovo, ovo de codorna'],
  ['mercearia', 'Mercearia', '🥫', 'arroz, feijão, macarrão, massa, espaguete, farinha, farinha de trigo, farinha de mandioca, farofa, fubá, tapioca, polvilho, aveia, granola, cereal, açúcar, adoçante, sal, óleo, azeite, vinagre, café, chá, achocolatado, chocolate, leite condensado, creme de leite, doce de leite, molho, molho de tomate, extrato de tomate, catchup, ketchup, maionese, mostarda, tempero, caldo, pimenta, orégano, canela, fermento, gelatina, pudim, biscoito, bolacha, cream cracker, pipoca, amendoim, castanha, atum, sardinha, milho, ervilha, seleta, palmito, azeitona, miojo, sopa, lentilha, grão de bico, batata palha, geleia, mel'],
  ['bebidas', 'Bebidas', '🥤', 'água, água de coco, refrigerante, coca-cola, guaraná, suco, cerveja, vinho, espumante, energético, isotônico, chá gelado'],
  ['congelados', 'Congelados', '🧊', 'sorvete, pizza, lasanha, nuggets, empanado, pão de queijo, batata congelada, polpa, açaí, hambúrguer, gelo'],
  ['limpeza', 'Limpeza', '🧽', 'detergente, sabão, sabão em pó, sabão líquido, amaciante, alvejante, água sanitária, cloro, desinfetante, multiuso, limpa vidro, lustra móveis, esponja, palha de aço, pano, saco de lixo, papel toalha, guardanapo, papel alumínio, filme pvc, vassoura, rodo, álcool, inseticida, tira manchas'],
  ['higiene', 'Higiene', '🧴', 'papel higiênico, sabonete, shampoo, xampu, condicionador, creme dental, pasta de dente, escova de dente, fio dental, enxaguante, desodorante, absorvente, fralda, lenço umedecido, algodão, cotonete, aparelho de barbear, barbeador, protetor solar, hidratante'],
  ['pet', 'Pet', '🐾', 'ração, areia de gato, petisco'],
  ['outros', 'Outros', '📦', ''],
].map(([id, nome, emoji, t]) => ({ id, nome, emoji, termos: t ? t.split(',').map(chaveProduto) : [] }));
const OUTROS = SECOES.length - 1;

/* a seção de um produto: a que a casa escolheu (shop_aisles), senão a palavra mais longa do dicionário que bate */
export function secaoDe(titulo: string, escolhas: Record<string, string> = {}) {
  const k = chaveProduto(titulo), e = escolhas[k];
  if (e) {
    const i = SECOES.findIndex(s => s.id === e);
    if (i >= 0) return i;
  }
  let melhor = -1, ml = 0, algum = -1, al = 0;
  SECOES.forEach((s, i) =>
    s.termos.forEach(t => {
      if (k === t || k.startsWith(t + ' ')) {
        if (t.length > ml) [melhor, ml] = [i, t.length];
      } else if ((' ' + k + ' ').includes(' ' + t + ' ') && t.length > al) [algum, al] = [i, t.length];
    }),
  );
  return melhor >= 0 ? melhor : algum >= 0 ? algum : OUTROS;
}

/* o desenho do item: o do produto quando o Homya conhece (🍌 banana), senão o do corredor */
const EMOJIS: [string, string][] = (
  [['🍌', 'banana'], ['🍎', 'maçã'], ['🍊', 'laranja, tangerina, mexerica'], ['🍋', 'limão'], ['🍉', 'melancia'], ['🍍', 'abacaxi'], ['🍇', 'uva'], ['🍓', 'morango'],
   ['🥭', 'manga'], ['🍐', 'pera'], ['🥑', 'abacate'], ['🥥', 'coco'], ['🍅', 'tomate, molho de tomate, extrato de tomate'], ['🧅', 'cebola'], ['🧄', 'alho'],
   ['🥔', 'batata'], ['🥕', 'cenoura'], ['🥦', 'brócolis'], ['🥒', 'pepino, abobrinha'], ['🌽', 'milho, milho verde'], ['🌶️', 'pimenta, pimentão'], ['🍞', 'pão, pão de forma, torrada, bisnaguinha'],
   ['🥖', 'pão francês'], ['🥐', 'croissant'], ['🍰', 'bolo'], ['🍗', 'frango, peito de frango, coxa, sobrecoxa, asa'], ['🐟', 'peixe, tilápia, salmão, merluza, atum, sardinha, bacalhau'],
   ['🦐', 'camarão'], ['🥓', 'bacon'], ['🌭', 'salsicha, linguiça, calabresa'], ['🥛', 'leite, leite em pó'], ['🧀', 'queijo, queijo ralado, mussarela, muçarela, parmesão'],
   ['🧈', 'manteiga, margarina'], ['🥚', 'ovo, ovo de codorna'], ['🍚', 'arroz'], ['🫘', 'feijão, lentilha, grão de bico'], ['🍝', 'macarrão, massa, espaguete, miojo'],
   ['☕', 'café'], ['🍵', 'chá'], ['🍫', 'chocolate, achocolatado'], ['🍪', 'biscoito, bolacha, cream cracker'], ['🍯', 'mel'], ['🧂', 'sal'], ['🫒', 'azeite, azeitona'],
   ['🍿', 'pipoca'], ['🥜', 'amendoim'], ['💧', 'água'], ['🥤', 'refrigerante, coca-cola, guaraná'], ['🧃', 'suco'], ['🍺', 'cerveja'], ['🍷', 'vinho'],
   ['🍦', 'sorvete'], ['🍕', 'pizza'], ['🧊', 'gelo'], ['🧻', 'papel higiênico, papel toalha, guardanapo'], ['🧼', 'sabonete, sabão, sabão em pó, sabão líquido'],
   ['🪥', 'escova de dente, creme dental, pasta de dente'], ['🗑️', 'saco de lixo'], ['🧽', 'esponja'], ['🧷', 'fralda'], ['🦴', 'petisco']] as [string, string][]
).flatMap(([e, ts]) => ts.split(',').map(x => [chaveProduto(x), e] as [string, string]));
export function emojiDe(titulo: string, escolhas: Record<string, string> = {}) {
  const k = chaveProduto(titulo);
  let melhor = '', ml = 0;
  EMOJIS.forEach(([t, e]) => {
    if ((k === t || k.startsWith(t + ' ')) && t.length > ml) [melhor, ml] = [e, t.length];
  });
  return melhor || SECOES[secaoDe(titulo, escolhas)].emoji;
}

/* a lista separada por seção, na ordem do corredor (só as seções que têm item) */
export function porSecao<T extends { title: string }>(itens: T[], escolhas: Record<string, string> = {}) {
  const g = new Map<number, T[]>();
  itens.forEach(i => {
    const s = secaoDe(i.title, escolhas);
    g.set(s, [...(g.get(s) ?? []), i]);
  });
  return [...g].sort((a, b) => a[0] - b[0]).map(([s, xs]) => ({ secao: SECOES[s], itens: xs }));
}

/* o último preço pago de cada produto (as compras vêm da mais nova para a mais velha) */
export function ultimosPrecos(itens: ItemCompra[], compras: Compra[]) {
  const quando = new Map(compras.map(c => [c.id, c.purchased_on]));
  const out = new Map<string, { preco: number; dia: string; qtd: string | null }>();
  [...itens]
    .filter(i => i.price != null && quando.has(i.purchase_id))
    .sort((a, b) => quando.get(b.purchase_id)!.localeCompare(quando.get(a.purchase_id)!))
    .forEach(i => {
      const k = chaveProduto(i.title);
      if (!out.has(k)) out.set(k, { preco: Number(i.price), dia: quando.get(i.purchase_id)!, qtd: i.quantity });
    });
  return out;
}

/* previsão do que falta comprar: soma o último preço de cada item que tem preço conhecido */
export function previsao(lista: ItemLista[], precos: ReturnType<typeof ultimosPrecos>) {
  let total = 0, n = 0;
  lista.forEach(i => {
    const p = precos.get(chaveProduto(i.title));
    if (p) {
      total += p.preco;
      n++;
    }
  });
  return { total: Math.round(total * 100) / 100, conhecidos: n, de: lista.length };
}

/* o carrinho: o total do que tem preço */
export const totalCarrinho = (lista: ItemLista[]) => Math.round(lista.filter(i => i.checked && i.price != null).reduce((s, i) => s + Number(i.price), 0) * 100) / 100;

/* a verba: por ida (padrão), semana (seg a dom), quinzena (1–15 e 16–fim) ou mês. Num período, as compras já feitas nele contam */
const NOMES: Record<string, string> = { trip: 'nesta ida', week: 'até domingo', month: 'até o fim do mês' };
export function periodo(per: string | null, hoje: string): [string, string] | null {
  const d = new Date(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1, +hoje.slice(8, 10));
  const s = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (per === 'week') {
    const a = new Date(d);
    a.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const b = new Date(a);
    b.setDate(a.getDate() + 7);
    return [s(a), s(b)];
  }
  const m1 = hoje.slice(0, 8) + '01', prox = s(new Date(d.getFullYear(), d.getMonth() + 1, 1));
  if (per === 'fortnight') return +hoje.slice(8, 10) <= 15 ? [m1, hoje.slice(0, 8) + '16'] : [hoje.slice(0, 8) + '16', prox];
  if (per === 'month') return [m1, prox];
  return null;
}
export function sobraDaVerba(v: Verba, carrinho: number, compras: Compra[], hoje: string) {
  if (!v.valor) return null;
  const r = periodo(v.periodo, hoje);
  const gasto = r ? compras.filter(c => c.purchased_on >= r[0] && c.purchased_on < r[1]).reduce((s, c) => s + Number(c.total || 0), 0) : 0;
  const extra = r && v.extra && String(v.extraDesde ?? '').slice(0, 10) === r[0] ? Number(v.extra) : 0;
  const verba = Number(v.valor) + extra, usado = Math.round((gasto + carrinho) * 100) / 100;
  const ate = v.periodo === 'fortnight' ? (+hoje.slice(8, 10) <= 15 ? 'até dia 15' : 'até o fim do mês') : (NOMES[v.periodo ?? 'trip'] ?? 'nesta ida');
  return { verba, usado, sobra: Math.round((verba - usado) * 100) / 100, ate };
}

/* "Sobram R$ 120,00 da verba até domingo" ou "Passou R$ 30,00 da verba" (na capa de Compras e no mercado) */
export function fraseVerba(v: ReturnType<typeof sobraDaVerba>) {
  if (!v) return null;
  return v.sobra >= 0 ? `Sobram ${brl(v.sobra)} da verba ${v.ate}` : `Passou ${brl(-v.sobra)} da verba ${v.ate}`;
}

/* o item que já está na lista (sem diferença de acento e plural: "feijao" acha "Feijão", "Ovos" acha "Ovo") */
export const jaNaLista = (titulo: string, lista: ItemLista[]) => lista.find(i => !i.checked && chaveProduto(i.title) === chaveProduto(titulo)) ?? null;
/* o nome do frequente vale ("ovo" com "Ovos" nos frequentes entra como "Ovos") */
export const nomeDoFrequente = (titulo: string, fs: Frequente[]) => fs.find(f => chaveProduto(f.title) === chaveProduto(titulo))?.title ?? titulo;

/* costuma acabar: os frequentes que não estão na lista, dos mais usados */
export const costumaAcabar = (fs: Frequente[], lista: ItemLista[], n = 6) =>
  fs.filter(f => !lista.some(i => !i.checked && chaveProduto(i.title) === chaveProduto(f.title))).sort((a, b) => b.uses - a.uses).slice(0, n);

/* "R$ 12,50" ou "12,5" escrito pela pessoa: null quando não é número */
export function lerValor(s: string) {
  const t = String(s).replace(/r\$\s*/i, '').trim();
  if (!t) return null;
  const v = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : NaN;
}

/* ---------- a medida e o preço (splitQty, priceLabel e sheetTotal em js/shop.js do PWA) ----------
   A quantidade fica num texto só ("5 kg", "2 × 700 g"), igual ao do PWA. O preço digitado é o da etiqueta: de cada, do pacote,
   do kg ou do litro; em g, ml e L quase sempre é o da embalagem ("Tenho o preço do litro" troca). O total = preço × quantidade. */
export const UNIDADES = ['un', 'kg', 'g', 'L', 'ml', 'pct'] as const;
export type Unidade = (typeof UNIDADES)[number] | '';
export type Medida = { qtd: string; unidade: Unidade; embalagens: number };
const numQ = (s: string) => parseFloat(String(s || '').replace(',', '.')) || 0;
export const fmtQtd = (v: number) => String(Math.round(v * 1000) / 1000).replace('.', ',');
const EMBALAGEM = ['g', 'ml', 'L']; // "2 × 700 g" são duas embalagens de 700 g; em un, kg e pct vira uma quantidade só

/* o texto salvo → os campos; o que não é número com unidade ("1 maço") fica como está, sem unidade */
export function lerMedida(q: string | null | undefined): Medida {
  const t = String(q || '').trim();
  const pk = t.match(/^(\d+)\s*[x×]\s*(.+)$/i);
  const base = pk && +pk[1] > 0 ? pk[2].trim() : t;
  const n = pk && +pk[1] > 0 ? +pk[1] : 1;
  const m = base.match(/^([\d.,]+)\s*([a-zA-Z]+)?$/);
  if (!m) return { qtd: t, unidade: '', embalagens: 1 };
  const u = (UNIDADES.find(x => x.toLowerCase() === (m[2] || '').toLowerCase()) ?? '') as Unidade;
  if (m[2] && !u) return { qtd: t, unidade: '', embalagens: 1 };
  if (n > 1 && !EMBALAGEM.includes(u)) return { qtd: u ? fmtQtd(numQ(m[1]) * n) : String(n), unidade: u || 'un', embalagens: 1 };
  return { qtd: m[1], unidade: u, embalagens: n };
}
/* os campos → o texto salvo; sem nada, null */
export function textoDaMedida(m: Medida) {
  const n = String(m.qtd || '').trim().replace('.', ',');
  if (!n && !m.unidade) return null;
  const base = m.unidade ? `${n || '1'} ${m.unidade}` : n;
  return m.embalagens > 1 && EMBALAGEM.includes(m.unidade) ? `${m.embalagens} × ${base}` : base;
}
/* o − e o + da quantidade: meio kg ou meio litro, 100 g ou ml, uma unidade */
export const passoDa = (u: Unidade) => (u === 'kg' || u === 'L' ? 0.5 : u === 'g' || u === 'ml' ? 100 : 1);
export function somarQtd(m: Medida, sinal: 1 | -1): Medida {
  const p = passoDa(m.unidade), v = Math.max(0, Math.round((numQ(m.qtd) + sinal * p) * 1000) / 1000);
  return { ...m, qtd: v ? fmtQtd(v) : '', unidade: m.unidade || 'un' };
}
export const soTotalPadrao = (u: Unidade) => u === 'g' || u === 'ml' || u === 'L';
/* quantos kg, litros ou unidades: g e ml contam em kg e litro, porque a etiqueta diz "do kg" e "do litro" */
const quanto = (m: Medida) => {
  const v = numQ(m.qtd) || 1;
  return m.unidade === 'g' || m.unidade === 'ml' ? v / 1000 : v;
};
export function rotuloDoPreco(m: Medida, soTotal: boolean) {
  if (soTotal) return m.unidade && m.unidade !== 'un' && m.unidade !== 'pct' && numQ(m.qtd) ? `Preço d${numQ(m.qtd) === 1 ? 'e' : 'os'} ${fmtQtd(numQ(m.qtd))} ${m.unidade}` : 'Preço total';
  return m.unidade === 'kg' || m.unidade === 'g' ? 'Preço do kg' : m.unidade === 'L' || m.unidade === 'ml' ? 'Preço do litro' : m.unidade === 'pct' ? 'Preço de cada pacote' : 'Preço de cada';
}
/* o link que troca: "Tenho só o total" ou "Tenho o preço do kg" */
export const trocaDoPreco = (m: Medida, soTotal: boolean) => (soTotal ? `Tenho o ${rotuloDoPreco(m, false).toLowerCase()}` : 'Tenho só o total');
/* o total que vai para o carrinho (e para o Histórico) */
export function totalDoItem(preco: number | null, m: Medida, soTotal: boolean) {
  if (preco == null || Number.isNaN(preco)) return preco;
  const pk = m.embalagens > 1 ? m.embalagens : 1;
  return Math.round((soTotal ? preco * pk : preco * quanto(m) * pk) * 100) / 100;
}
/* a conta à vista embaixo do preço ("2 kg × R$ 5,38/kg"), só quando multiplica algo */
export function contaDoItem(preco: number | null, m: Medida, soTotal: boolean) {
  if (preco == null || Number.isNaN(preco)) return null;
  const pk = m.embalagens > 1 ? m.embalagens : 1, q = textoDaMedida({ ...m, embalagens: 1 });
  if (soTotal ? pk === 1 : !q || (quanto(m) === 1 && pk === 1)) return null;
  const suf = soTotal ? '' : ({ kg: '/kg', g: '/kg', L: '/L', ml: '/L', pct: '/pct' } as Record<string, string>)[m.unidade] ?? '';
  return { conta: soTotal ? `${pk} × ${fmtBrl(preco)}` : `${pk > 1 ? `${pk} × ` : ''}${q} × ${fmtBrl(preco)}${suf}`, total: totalDoItem(preco, m, soTotal)! };
}
const fmtBrl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
/* o preço da última vez na mesma medida do campo: do kg ou do litro quando a última quantidade diz o peso, senão o que foi pago */
export function ultimoNaMedida(ultimo: { preco: number; qtd: string | null } | undefined, m: Medida, soTotal: boolean) {
  if (!ultimo) return null;
  const u = lerMedida(ultimo.qtd);
  if (soTotal || !u.unidade || !numQ(u.qtd)) return { valor: ultimo.preco, suf: '' };
  const kgOuL = (x: Unidade) => (x === 'kg' || x === 'g' ? 'kg' : x === 'L' || x === 'ml' ? 'L' : x);
  if (kgOuL(u.unidade) !== kgOuL(m.unidade || 'un')) return { valor: ultimo.preco, suf: '' };
  const pk = u.embalagens > 1 ? u.embalagens : 1, v = Math.round((ultimo.preco / (quanto(u) * pk)) * 100) / 100;
  return { valor: v, suf: { kg: '/kg', L: '/L', pct: '/pct' }[kgOuL(u.unidade) as string] ?? '' };
}

/* ---------- Outras listas (shop-outras.js do PWA) ---------- */
export const listasOutras = (os: OutroItem[]) => [...new Set(os.map(o => o.list))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
/* a lista escrita pela pessoa vale com o nome que a casa já usa ("farmacia" entra em "Farmácia") */
export const nomeDaLista = (nome: string, os: OutroItem[]) => {
  const n = nome.replace(/\s+/g, ' ').trim().slice(0, 24);
  return listasOutras(os).find(l => chaveProduto(l) === chaveProduto(n)) ?? n;
};
/* repetir: o comprado volta sozinho N dias depois (o banco faz, todo dia de manhã); depois de "até", não volta mais */
export const nomeRepetir = (n: number) => (n === 7 ? 'toda semana' : n === 30 ? 'todo mês' : `a cada ${n} dias`);
export function voltaEm(o: OutroItem) {
  if (!o.done || !o.done_at || !(Number(o.repeat_days) > 0)) return null;
  const d = new Date(o.done_at);
  d.setDate(d.getDate() + Number(o.repeat_days));
  const b = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return o.repeat_until && b > o.repeat_until ? null : b;
}
/* quanto deve dar a lista: o preço anotado no item; sem ele, o da última vez que a casa comprou (nesta lista ou no mercado) */
export function previsaoOutra(os: OutroItem[], lista: string, precos: ReturnType<typeof ultimosPrecos>) {
  const ult = (t: string) => {
    const k = chaveProduto(t);
    const r = os.filter(x => x.done && x.price != null && chaveProduto(x.title) === k).sort((a, b) => String(b.done_at ?? '').localeCompare(String(a.done_at ?? '')))[0];
    return r ? Number(r.price) : (precos.get(k)?.preco ?? null);
  };
  const est = os.filter(o => o.list === lista && !o.done).map(o => (o.price != null ? Number(o.price) : ult(o.title)));
  return { total: Math.round(est.reduce<number>((s, v) => s + (v ?? 0), 0) * 100) / 100, conhecidos: est.filter(v => v != null).length, de: est.length };
}

/* ---------- Preços: o que a casa já comprou, e quanto pagou em cada vez ---------- */
export type Vez = { dia: string; loja: string | null; qtd: string | null; preco: number; marca: string | null };
export type Produto = { chave: string; titulo: string; vezes: Vez[]; menor: number; media: number };
/* os produtos com preço, do comprado por último para o mais antigo; a busca acha pelo começo de qualquer palavra, sem acento */
export function produtos(itens: ItemCompra[], compras: Compra[], busca = ''): Produto[] {
  const ida = new Map(compras.map(c => [c.id, c]));
  const q = chaveProduto(busca);
  const g = new Map<string, { titulo: string; vezes: Vez[] }>();
  itens
    .filter(i => i.price != null && ida.has(i.purchase_id))
    .sort((a, b) => ida.get(b.purchase_id)!.purchased_on.localeCompare(ida.get(a.purchase_id)!.purchased_on))
    .forEach(i => {
      const k = chaveProduto(i.title);
      if (q && !(' ' + k).includes(' ' + q)) return;
      const c = ida.get(i.purchase_id)!;
      if (!g.has(k)) g.set(k, { titulo: i.title, vezes: [] });
      g.get(k)!.vezes.push({ dia: c.purchased_on, loja: c.store, qtd: i.quantity, preco: Number(i.price), marca: i.brand ?? null });
    });
  return [...g].map(([chave, { titulo, vezes }]) => ({
    chave, titulo, vezes,
    menor: Math.min(...vezes.map(x => x.preco)),
    media: Math.round((vezes.reduce((s, x) => s + x.preco, 0) / vezes.length) * 100) / 100,
  }));
}

/* ---------- Código de barras (shop-mercado.js do PWA) ---------- */
/* o código com o dígito verificador certo; o UPC de 12 números vira o EAN de 13 (como sai na nota) */
export function eanNorm(c: string | null | undefined) {
  let s = String(c ?? '').replace(/\D/g, '');
  if (s.length === 12) s = '0' + s;
  if (!/^(\d{8}|\d{13}|\d{14})$/.test(s)) return null;
  const d = [...s].map(Number), chk = d.pop()!;
  const soma = d.reverse().reduce((t, x, i) => t + x * (i % 2 ? 1 : 3), 0);
  return (10 - (soma % 10)) % 10 === chk ? s : null;
}
/* o nome que a casa já deu ao código (lido antes, ou que veio numa nota) */
export const nomeDoEan = (c: string, eans: Record<string, string>, itens: ItemCompra[]) => eans[c] ?? itens.find(i => i.ean === c)?.title ?? null;
/* o nome que veio das notas de outras casas: "LEITE INTEGRAL 1L UN" → "Leite integral 1l" */
export const nomeDaNota = (n: string) => {
  const t = String(n).replace(/\s+/g, ' ').trim().replace(/\s+(kg|un|und|unid|pc|pct)$/i, '').toLowerCase();
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 80);
};
