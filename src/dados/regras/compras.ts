/* Compras, sem tela e sem rede (testado em __tests__/compras.test.ts). As mesmas regras do PWA (js/shop.js e js/precos.js):
   a seção do mercado pelo nome (a escolha da casa vale mais que o dicionário), a previsão pelo último preço pago,
   a verba por ida, semana, quinzena ou mês, e o mesmo item que não entra duas vezes. */
import { brl } from '@/lib/datas';
import { chaveProduto } from './anotar';

export type ItemLista = { id: string; title: string; quantity: string | null; checked: boolean; checked_at?: string | null; price?: number | null; brand?: string | null; added_by?: string | null; created_at?: string };
export type Frequente = { id: string; title: string; quantity: string | null; uses: number };
export type Compra = { id: string; purchased_on: string; store: string | null; total: number; item_count: number; priced_count: number; created_by: string | null; created_at?: string };
export type ItemCompra = { id: string; purchase_id: string; title: string; quantity: string | null; price: number | null; brand?: string | null };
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
