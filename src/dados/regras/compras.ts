/* Compras, sem tela e sem rede (testado em __tests__/compras.test.ts). As mesmas regras do PWA (js/shop.js e js/precos.js):
   a seção do mercado pelo nome (a escolha da casa vale mais que o dicionário), a previsão pelo último preço pago,
   a verba por ida, semana, quinzena ou mês, e o mesmo item que não entra duas vezes. */
import { brl, hojeStr } from '@/lib/datas';
import { chaveProduto, dobrar, lerQtd } from './anotar';

export type ItemLista = { id: string; title: string; quantity: string | null; checked: boolean; checked_at?: string | null; price?: number | null; brand?: string | null; added_by?: string | null; created_at?: string };
/* o frequente (shopping_templates) guarda também o repetir na lista e o que tem em casa (stock: 2 tem, 1 acabando, 0 acabou) */
export type Frequente = {
  id: string; title: string; quantity: string | null; uses: number;
  repeat_days?: number | null; repeat_next?: string | null; repeat_ask?: boolean | null; stock?: number | null; stock_at?: string | null;
};
export type Compra = { id: string; private?: boolean | null; pocket?: string | null; purchased_on: string; store: string | null; total: number; item_count: number; priced_count: number; created_by: string | null; created_at?: string; discount?: number | null; cnpj?: string | null };
export type ItemCompra = { id: string; purchase_id: string; title: string; quantity: string | null; price: number | null; brand?: string | null; ean?: string | null; code?: string | null; added_by?: string | null };
/* outras listas (shop_others): Farmácia, Livros… sem carrinho nem verba; o comprado com repetir volta sozinho (add_repeat_others) */
export type OutroItem = {
  id: string; list: string; title: string; price: number | null; link: string | null; done: boolean; done_at: string | null; created_by: string | null;
  created_at?: string; repeat_days: number | null; repeat_until: string | null; private: boolean; room?: string | null;
};
/* uma lista de Compras que existe mesmo vazia (shop_lists, v209): Farmácia da casa e a Pessoal de cada um nascem prontas */
export type ListaPronta = { id: string; name: string; private: boolean; created_by: string };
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
export function porSecao<T extends { title: string }>(itens: T[], escolhas: Record<string, string> = {}, seq?: number[]) {
  const g = new Map<number, T[]>();
  itens.forEach(i => {
    const s = secaoDe(i.title, escolhas);
    g.set(s, [...(g.get(s) ?? []), i]);
  });
  const r = posicaoDaSecao(seq);
  return [...g].sort((a, b) => r(a[0]) - r(b[0])).map(([s, xs]) => ({ secao: SECOES[s], itens: xs }));
}
/* a posição de uma seção na ordem do mercado (sem ordem, a do app) */
export const posicaoDaSecao = (seq?: number[]) => (i: number) => (seq ? seq.indexOf(i) : i);

/* o último preço pago de cada produto (as compras vêm da mais nova para a mais velha) */
export function ultimosPrecos(itens: ItemCompra[], compras: Compra[]) {
  const quando = new Map(compras.map(c => [c.id, c.purchased_on]));
  const out = new Map<string, { preco: number; dia: string; qtd: string | null }>();
  [...itens]
    .filter(i => i.price != null && quando.has(i.purchase_id) && deProduto(i))
    .sort((a, b) => quando.get(b.purchase_id)!.localeCompare(quando.get(a.purchase_id)!))
    .forEach(i => {
      const k = chaveProduto(i.title);
      if (!out.has(k)) out.set(k, { preco: Number(i.price), dia: quando.get(i.purchase_id)!, qtd: i.quantity });
    });
  return out;
}

/* o último preço levado para a quantidade de agora (IA-018): pagou R$ 10 em 1 kg e agora a lista pede 2 kg, a previsão é R$ 20.
   Só ajusta quando as duas medidas se comparam (kg com g, litro com ml, unidade com unidade, ou "2 un" contra nada);
   sem quantidade na lista, ou com medidas que não se comparam ("1 maço" contra "500 g"), fica o preço da última vez */
export function precoNaQtd(ultimo: { preco: number; qtd: string | null }, qtd: string | null | undefined) {
  if (!qtd || !String(qtd).trim()) return ultimo.preco;
  const comUn = (q: string | null) => (!q || !q.trim() ? '1 un' : /^\d+([.,]\d+)?$/.test(q.trim()) ? `${q.trim()} un` : q);
  const agora = porMedida(1, comUn(qtd)), antes = porMedida(ultimo.preco, comUn(ultimo.qtd));
  if (agora.ck.startsWith('q:') || agora.ck !== antes.ck) return ultimo.preco;
  return Math.round((antes.v / agora.v) * 100) / 100;
}

/* previsão do que falta comprar: soma o último preço de cada item que tem preço conhecido, na quantidade da lista */
export function previsao(lista: ItemLista[], precos: ReturnType<typeof ultimosPrecos>) {
  let total = 0, n = 0;
  lista.forEach(i => {
    const p = precos.get(chaveProduto(i.title));
    if (p) {
      total += precoNaQtd(p, i.quantity);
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
  return v.sobra >= 0 ? `Sobram ${brl(v.sobra)} do limite ${v.ate}` : `Passou ${brl(-v.sobra)} do limite ${v.ate}`;
}

/* o item que já está na lista (sem diferença de acento e plural: "feijao" acha "Feijão", "Ovos" acha "Ovo") */
export const jaNaLista = (titulo: string, lista: ItemLista[]) => lista.find(i => !i.checked && chaveProduto(i.title) === chaveProduto(titulo)) ?? null;
/* o nome do frequente vale ("ovo" com "Ovos" nos frequentes entra como "Ovos") */
export const nomeDoFrequente = (titulo: string, fs: Frequente[]) => fs.find(f => chaveProduto(f.title) === chaveProduto(titulo))?.title ?? titulo;

/* o frequente que só guarda o "Agora não" da sugestão de repetir (nunca foi anotado): não é produto da casa */
export const soResposta = (f: Frequente) => !f.uses && f.repeat_ask === false;
/* costuma acabar: os frequentes que não estão na lista nem no carrinho, dos mais usados */
export const costumaAcabar = (fs: Frequente[], lista: ItemLista[], n = 6) =>
  fs.filter(f => !soResposta(f) && !lista.some(i => chaveProduto(i.title) === chaveProduto(f.title))).sort((a, b) => b.uses - a.uses).slice(0, n);

/* "R$ 12,50" ou "12,5" escrito pela pessoa: null quando não é número. "4.000" e "1.250.000" são milhares (o ponto do jeito
   brasileiro), não 4 reais; "2.5" continua 2,5 */
export function lerValor(s: string) {
  const t = String(s).replace(/r\$\s*/i, '').trim();
  if (!t) return null;
  const v = Number(t.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t);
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
export const ehEmbalagem = (u: Unidade) => EMBALAGEM.includes(u);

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
/* quantos pacotes iguais: só onde a conta é clara (500 g, 2 L, unidade ou sem medida); kg e texto solto ("1 maço") ficam como estão */
export function contaPacotes(q: string | null): { base: Medida | null; n: number } | null {
  if (!q) return { base: null, n: 1 };
  const m = lerMedida(q);
  if (ehEmbalagem(m.unidade)) return { base: { ...m, embalagens: 1 }, n: m.embalagens };
  if (m.unidade === 'un' || m.unidade === 'pct') {
    const n = Math.round(parseFloat(m.qtd.replace(',', '.')) || 1);
    return n >= 1 ? { base: { qtd: '1', unidade: m.unidade, embalagens: 1 }, n } : null;
  }
  return null;
}
export const textoDosPacotes = (base: Medida | null, n: number, original: string | null) => {
  if (!base) return n > 1 ? `${n} un` : original;
  if (ehEmbalagem(base.unidade)) return textoDaMedida({ ...base, embalagens: n });
  return `${fmtQtd(n)} ${base.unidade}`;
};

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
/* as listas fora do mercado: as que têm item e as prontas, mesmo vazias (sem repetir "farmacia" e "Farmácia") */
export const listasOutras = (os: OutroItem[], prontas: readonly ListaPronta[] = []) => {
  const porChave = new Map<string, string>();
  for (const l of [...os.map(o => o.list), ...prontas.map(p => p.name)]) if (!porChave.has(chaveProduto(l))) porChave.set(chaveProduto(l), l);
  return [...porChave.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
};
/* as listas só suas (Quem vê: Só eu), que moram também no Eu (Minhas listas): o nome e quantos itens faltam comprar */
export const minhasListas = (os: OutroItem[], eu: string | null, prontas: readonly ListaPronta[] = []) =>
  listasOutras(
    os.filter(o => o.private && o.created_by === eu),
    prontas.filter(p => p.private && p.created_by === eu),
  ).map(l => ({ lista: l, falta: os.filter(o => o.list === l && !o.done).length }));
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
export type Vez = { dia: string; loja: string | null; qtd: string | null; preco: number; marca: string | null; visto?: boolean };
export type Produto = { chave: string; titulo: string; vezes: Vez[]; menor: number; media: number };
/* os produtos com preço, do comprado por último para o mais antigo; a busca acha pelo começo de qualquer palavra, sem acento */
export function produtos(itens: ItemCompra[], compras: Compra[], busca = ''): Produto[] {
  const ida = new Map(compras.map(c => [c.id, c]));
  const q = chaveProduto(busca);
  const g = new Map<string, { titulo: string; vezes: Vez[] }>();
  itens
    .filter(i => i.price != null && ida.has(i.purchase_id) && deProduto(i))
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
  const soma = [...d].reverse().reduce((t, x, i) => t + x * (i % 2 ? 1 : 3), 0);
  return (10 - (soma % 10)) % 10 === chk ? s : null;
}
/* o nome que a casa já deu ao código (lido antes, ou que veio numa nota) */
export const nomeDoEan = (c: string, eans: Record<string, string>, itens: ItemCompra[]) => eans[c] ?? itens.find(i => i.ean === c)?.title ?? null;
/* o nome que veio das notas de outras casas: "LEITE INTEGRAL 1L UN" → "Leite integral 1l" */
export const nomeDaNota = (n: string) => {
  const t = String(n).replace(/\s+/g, ' ').trim().replace(/\s+(kg|un|und|unid|pc|pct)$/i, '').toLowerCase();
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 80);
};

/* ---------- o preço no carrinho: abrir o que já foi gravado e comparar com a última vez (openPriceFor e priceDiffHtml do PWA) ---------- */
/* kg redondo de pacote fechado (arroz 5 kg) também vem pelo preço do pacote; carne, fruta e verdura se pesam na hora, pelo kg */
export function soTotalDe(titulo: string, m: Medida, escolhas: Record<string, string> = {}) {
  if (m.unidade !== 'kg') return soTotalPadrao(m.unidade);
  const a = numQ(m.qtd);
  return a > 1 && Number.isInteger(a) && !['carnes', 'horti'].includes(SECOES[secaoDe(titulo, escolhas)].id);
}
/* o total gravado → o que vai no campo do preço (o de uma embalagem, o do kg ou o total) */
export function precoNoCampo(total: number | null | undefined, m: Medida, soTotal: boolean) {
  if (total == null) return null;
  const pk = m.embalagens > 1 ? m.embalagens : 1;
  return Math.round((soTotal ? total / pk : total / (quanto(m) * pk)) * 100) / 100;
}
/* "8% mais caro que da última vez" ou "R$ 0,50 mais barato": na mesma medida do campo */
export function comparaUltimo(v: number | null, ult: { valor: number; suf: string } | null) {
  if (v == null || Number.isNaN(v) || !ult || !(ult.valor > 0)) return null;
  const d = Math.round((v - ult.valor) * 100) / 100;
  if (Math.abs(d) < 0.005) return { frase: 'Mesmo preço da última vez', tom: 'suave' as const };
  const pct = Math.round((Math.abs(d) / ult.valor) * 100);
  return { frase: `${pct >= 1 ? `${pct}%` : brl(Math.abs(d))} mais ${d > 0 ? 'caro' : 'barato'} que da última vez`, tom: d > 0 ? ('atrasado' as const) : ('feito' as const) };
}
/* as marcas que a casa já comprou do produto, da mais recente */
export function marcasDe(titulo: string, itens: ItemCompra[], compras: Compra[]) {
  const k = chaveProduto(titulo), dia = new Map(compras.map(c => [c.id, c.purchased_on]));
  const out: string[] = [];
  [...itens]
    .filter(i => i.brand && chaveProduto(i.title) === k)
    .sort((a, b) => String(dia.get(b.purchase_id) ?? '').localeCompare(String(dia.get(a.purchase_id) ?? '')))
    .forEach(i => {
      if (!out.some(x => x.toLowerCase() === i.brand!.toLowerCase())) out.push(i.brand!.trim());
    });
  return out.slice(0, 6);
}

/* ---------- Repetir na lista (repSuggest e saveRepeat do PWA): o frequente guarda o prazo e o banco devolve o item à lista ---------- */
const REP_BASE: [string, number][] = [['pasta de dente', 30], ['escova de dente', 90], ['fio dental', 45], ['sabonete', 20], ['shampoo', 45], ['xampu', 45], ['condicionador', 45], ['desodorante', 30], ['absorvente', 30], ['aparelho de barbear', 30]];
export const nomeRepetirLista = (n: number | null | undefined) => (n == null ? 'Não' : n === 0 ? 'Toda compra' : n === 1 ? 'Todo dia' : `A cada ${n} dias`);
const diasEntre = (a: string, b: string) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
const maisDias = (s: string, n: number) => {
  const d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + n));
  return d.toISOString().slice(0, 10);
};
/* os dias em que a casa comprou o produto, do mais antigo */
export function diasDeCompra(titulo: string, itens: ItemCompra[], compras: Compra[]) {
  const k = chaveProduto(titulo), ids = new Set(itens.filter(i => chaveProduto(i.title) === k).map(i => i.purchase_id));
  return [...new Set(compras.filter(c => ids.has(c.id)).map(c => c.purchased_on))].sort();
}
/* o prazo sugerido: o ritmo da casa (2 compras ou mais) ou o quanto dura para 1 pessoa, dividido pelos moradores */
export function sugestaoRepetir(dias: string[], titulo: string, moradores: number) {
  if (dias.length >= 2) {
    const gaps = dias.slice(1).map((d, i) => diasEntre(dias[i], d)).filter(x => x > 0);
    if (gaps.length) return { dias: Math.max(1, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)), de: 'ritmo' as const };
  }
  const b = REP_BASE.find(([n]) => chaveProduto(n) === chaveProduto(titulo));
  if (!b) return null;
  const n = Math.max(1, moradores);
  return { dias: Math.max(3, Math.round(b[1] / n)), de: 'tabela' as const, base: b[1], n };
}
/* quando volta para a lista: N dias depois da última compra; se já passou, entra agora (agora: true) e a próxima compra marca a seguinte */
export function voltaDaLista(dias: number | null, ultima: string | undefined, hoje: string) {
  if (dias == null || dias === 0 || !ultima) return { proxima: null, agora: false };
  const p = maisDias(ultima, dias);
  return p <= hoje ? { proxima: null, agora: true } : { proxima: p, agora: false };
}
export function fraseVolta(dias: number | null, ultima: string | undefined, hoje: string) {
  if (dias == null) return null;
  if (dias === 0) return 'Volta para a lista assim que a compra for finalizada.';
  if (!ultima) return `Volta para a lista ${dias} dias depois da próxima compra.`;
  const falta = diasEntre(hoje, maisDias(ultima, dias));
  return falta > 0 ? `Volta para a lista em ${falta} dia${falta === 1 ? '' : 's'} (${dias} dias depois da última compra).` : 'Volta para a lista agora; depois, a cada compra.';
}

/* ---------- Dia do mercado (nextMarketDay do PWA, igual a next_market_day no banco) ---------- */
export type DiaMercado = { dia: string | null; hora: string | null; repete: 'weekly' | 'monthly' | null; val: number | null };
const DIAS_SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const diaSem = (s: string) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay();
export function proximoMercado(rep: 'weekly' | 'monthly', val: number, de: string) {
  if (rep === 'weekly') return maisDias(de, (val - diaSem(de) + 7) % 7);
  const y = +de.slice(0, 4), m = +de.slice(5, 7) - 1, fim = (yy: number, mm: number) => new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  const d = (yy: number, mm: number) => new Date(Date.UTC(yy, mm, Math.min(val, fim(yy, mm)))).toISOString().slice(0, 10);
  const x = d(y, m);
  return x >= de ? x : d(m === 11 ? y + 1 : y, (m + 1) % 12);
}
export const nomeRepeteMercado = (rep: string | null, val: number | null) =>
  rep === 'weekly' && val != null ? `${val === 0 || val === 6 ? 'todo' : 'toda'} ${DIAS_SEM[val]}` : rep === 'monthly' && val ? `todo dia ${val}` : '';
/* a próxima ida: a marcada, ou (fixa e já passada) a seguinte a partir de hoje */
export function proximaIda(m: DiaMercado, hoje: string) {
  if (m.repete && m.val != null && (!m.dia || m.dia < hoje)) return proximoMercado(m.repete, m.val, hoje);
  return m.dia && m.dia >= hoje ? m.dia : null;
}
/* "Hoje, 18h", "Amanhã", "qua, 14/10" */
export function quandoMercado(dia: string, hora: string | null, hoje: string) {
  const n = diasEntre(hoje, dia);
  const d = n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `${DIAS_CURTOS[diaSem(dia)].toLowerCase()}, ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  return hora ? `${d}, ${hora.slice(0, 5).replace(/:00$/, 'h').replace(':', 'h')}` : d;
}

/* ---------- Verba (BUD_PER e o "só nesta ida" do PWA) ---------- */
export const PERIODOS_VERBA: [string, string, string][] = [['trip', 'Cada ida', 'por ida'], ['week', 'Semana', 'por semana'], ['fortnight', 'Quinzena', 'por quinzena'], ['month', 'Mês', 'por mês']];
export const SUGESTOES_VERBA: Record<string, number[]> = { trip: [150, 250, 400, 600, 800, 1000], week: [150, 250, 400, 600], fortnight: [300, 500, 800, 1200], month: [600, 1000, 1500, 2000, 3000] };
export const nomeVerba = (v: Verba) => (v.valor ? `${brl(Number(v.valor)).replace(/,00$/, '')} ${PERIODOS_VERBA.find(p => p[0] === (v.periodo || 'trip'))![2]}` : 'Sem limite');
/* o limite só desta ida (fica no aparelho, vale até finalizar ou o dia acabar): no lugar da verba da casa */
export const sobraDaIda = (limite: number, carrinho: number) => ({ verba: limite, usado: carrinho, sobra: Math.round((limite - carrinho) * 100) / 100, ate: 'nesta ida' });

/* ---------- Ordem do meu mercado (shop-mercado.js do PWA): households.aisle_orders = { "<mercado>": [seções], "": [de qualquer mercado] } ---------- */
export type Ordens = Record<string, string[]> | null;
export const chaveLoja = (s: string | null | undefined) => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 40);
/* os mercados das compras, o mais recente primeiro (até 6) */
export function lojasDasCompras(compras: Compra[]) {
  const m = new Map<string, string>();
  compras.forEach(c => {
    const k = c.store && chaveLoja(c.store);
    if (k && !m.has(k)) m.set(k, c.store!);
  });
  return [...m].slice(0, 6).map(([k, nome]) => ({ k, nome }));
}
/* a ordem que vale: a do mercado do Dia do mercado (com dois mercados ou mais), senão a de qualquer mercado, senão a do app */
export const chaveDoMercado = (loja: string | null, compras: Compra[]) => (loja && lojasDasCompras(compras).length > 1 ? chaveLoja(loja) : '');
export const ordemPropria = (o: Ordens, k: string) => (o?.[k]?.length ? o[k] : null);
export function sequenciaDasSecoes(o: Ordens, k: string) {
  const ord = ordemPropria(o, k) ?? ordemPropria(o, '') ?? [], at = new Map(ord.map((id, i) => [id, i]));
  return SECOES.map((s, i) => [i, at.has(s.id) ? at.get(s.id)! : 100 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
export const nomeDaOrdem = (o: Ordens, k: string) => (ordemPropria(o, k) ? (k ? 'do mercado' : 'da casa') : k && ordemPropria(o, '') ? 'da casa' : 'do app');
/* subir ou descer uma seção (o arrastar do PWA, em toques) */
export function moverSecao(seq: number[], i: number, d: -1 | 1) {
  const j = i + d;
  if (j < 0 || j >= seq.length) return seq;
  const n = seq.slice();
  [n[i], n[j]] = [n[j], n[i]];
  return n;
}

/* ---------- Enviar a lista (shopListText do PWA): por seção do mercado, para quem não tem o Homya ---------- */
/* convite: o código da casa; o rodapé leva o link que abre o convite (curadoria 01/11, aprovado pelo Gus: a lista que vai pelo
   WhatsApp é a porta para quem mora junto entrar). Sem código (morando sozinho), o link do site */
export function textoDaLista(lista: ItemLista[], escolhas: Record<string, string>, seq: number[] | undefined, casa: string | null, convite: string | null = null) {
  const falta = lista.filter(i => !i.checked);
  if (!falta.length) return '';
  const secs = porSecao(falta, escolhas, seq).map(g => `*${g.secao.nome}*\n${g.itens.map(i => `• ${i.title}${i.quantity ? ` (${i.quantity})` : ''}`).join('\n')}`);
  /* o convite só vai quando a pessoa escolhe chamar para morar na casa (DEC-M-226): ele abre a casa inteira, não só a lista */
  const link = convite ? `Entre na casa pelo convite para ver a lista e marcar o que comprou:\nhttps://homya.app/?convite=${encodeURIComponent(convite)}` : 'https://homya.app';
  return `Lista de compras${casa ? ` · ${casa}` : ''}\n\n${secs.join('\n\n')}\n\n_Enviada pelo Homya_\n${link}`;
}

/* ---------- Colar uma lista (shareLines do PWA): a do WhatsApp, a de outro app ou a que o Homya envia ----------
   Uma linha (ou um ";") por item, com a quantidade ("2 kg de batata", "Arroz (5 kg)"). Ficam de fora o título, as seções
   (*Frios*), o rodapé "Enviada pelo Homya", links e linhas que terminam em ":"; o que veio riscado (✅, [x]) volta com feito,
   para não entrar. O mesmo nome duas vezes entra uma vez só. Só vale como lista com 2 itens ou mais (quem chama confere). */
const FEITO = /^\s*(?:[-–—•·▪◦*]\s*)?(?:\[[xX]\]|☑|✅|✔️?)\s*/u;
export function linhasColadas(texto: string): { titulo: string; qtd: string | null; feito: boolean }[] {
  const out: { titulo: string; qtd: string | null; feito: boolean }[] = [], visto = new Set<string>();
  for (const bruto of String(texto || '').split(/\r?\n|;/)) {
    const s = bruto.trim();
    if (!s) continue;
    if (/^\*[^*\s][^*]*\*$/.test(s) || /^_[^_]+_$/.test(s) || /^🛒/u.test(s) || /^enviada pelo homya$/i.test(s) || /^lista de compras\b/i.test(s)) continue;
    const feito = FEITO.test(s);
    let t = s.replace(FEITO, '').replace(/[*_~`]/g, '').replace(/^[\s\-–—•·▪◦☐]+/u, '').replace(/^\[\s?\]\s*/, '').replace(/^\d+[.)]\s+/, '').trim();
    if (!t || /:$/.test(t) || /^https?:\/\//i.test(t) || t.length > 80) continue;
    let qtd: string | null = null;
    const par = t.match(/^(.+?)\s*\(([^()]+)\)$/); // "Arroz (5 kg)": como o Homya envia
    if (par) [t, qtd] = [par[1].trim(), par[2].trim()];
    const lido = lerQtd(t);
    const titulo = lido.titulo.slice(0, 80), k = chaveProduto(titulo);
    if (!titulo || visto.has(k)) continue;
    visto.add(k);
    out.push({ titulo, qtd: qtd ?? (lido.qtd || null), feito });
  }
  return out.slice(0, 60);
}

/* ---------- Onde sai mais barato (storeCompare do PWA): o último preço de cada produto em cada mercado, na mesma medida ---------- */
/* o valor comparável: por kg, por litro, por unidade, ou o preço da mesma quantidade escrita */
export function porMedida(preco: number, qtd: string | null) {
  const m = lerMedida(qtd), n = numQ(m.qtd);
  if (m.unidade && n) {
    const pk = m.embalagens > 1 ? m.embalagens : 1, u = m.unidade === 'g' ? 'kg' : m.unidade === 'ml' ? 'L' : m.unidade;
    return { ck: u, v: preco / (quanto(m) * pk), suf: { kg: '/kg', L: '/L', un: '/un', pct: '/pct' }[u] ?? '' };
  }
  return { ck: 'q:' + String(qtd ?? '').trim().toLowerCase(), v: preco, suf: '' };
}
type Vista = { loja: string; k: string; v: number; marca: string | null; dia: string };
/* o último de cada mercado; se uma marca foi comprada em dois mercados ou mais, compara essa marca */
function ultimoPorLoja<T extends Vista>(rows: T[]) {
  const qualquer = new Map<string, T>(), porMarca = new Map<string, Map<string, T>>();
  rows.forEach(r => {
    if (!qualquer.has(r.k)) qualquer.set(r.k, r);
    if (r.marca) {
      const b = r.marca.toLowerCase();
      if (!porMarca.has(b)) porMarca.set(b, new Map());
      if (!porMarca.get(b)!.has(r.k)) porMarca.get(b)!.set(r.k, r);
    }
  });
  let melhor: Map<string, T> | null = null;
  porMarca.forEach(m => {
    if (m.size >= 2 && (!melhor || m.size > melhor.size)) melhor = m;
  });
  if (melhor) (melhor as Map<string, T>).forEach((r, k) => qualquer.set(k, r));
  return qualquer;
}
export const MIN_PRODUTOS_LOJA = 3;
export function ondeMaisBarato(compras: Compra[], itens: ItemCompra[], hoje: string) {
  const desde = maisDias(hoje, -180), ida = new Map(compras.map(c => [c.id, c]));
  const st = new Map<string, { k: string; nome: string; idas: number; n: number; ganhou: number; dif: number }>();
  compras.forEach(c => {
    if (!c.store || c.purchased_on < desde) return;
    const k = chaveLoja(c.store);
    if (!st.has(k)) st.set(k, { k, nome: c.store, idas: 0, n: 0, ganhou: 0, dif: 0 });
    st.get(k)!.idas++;
  });
  const grupos = new Map<string, { titulo: string; rows: Vista[] }>();
  [...itens]
    .filter(i => i.price != null && deProduto(i) && ida.get(i.purchase_id)?.store && ida.get(i.purchase_id)!.purchased_on >= desde)
    .sort((a, b) => ida.get(b.purchase_id)!.purchased_on.localeCompare(ida.get(a.purchase_id)!.purchased_on))
    .forEach(i => {
      const c = ida.get(i.purchase_id)!, pm = porMedida(Number(i.price), i.quantity), g = chaveProduto(i.title) + '|' + pm.ck;
      if (!grupos.has(g)) grupos.set(g, { titulo: i.title, rows: [] });
      grupos.get(g)!.rows.push({ loja: c.store!, k: chaveLoja(c.store), v: pm.v, marca: i.brand ?? null, dia: c.purchased_on });
    });
  const nomes: string[] = [];
  grupos.forEach(({ titulo, rows }) => {
    const m = ultimoPorLoja(rows);
    if (m.size < 2) return;
    nomes.push(titulo);
    const min = Math.min(...[...m.values()].map(r => r.v));
    m.forEach((r, k) => {
      const o = st.get(k);
      if (!o || !min) return;
      o.n++;
      o.dif += r.v / min - 1;
      if (r.v - min < 0.005) o.ganhou++;
    });
  });
  const linhas = [...st.values()]
    .map(o => ({ ...o, pct: o.n ? (o.dif / o.n) * 100 : null }))
    .sort((a, b) => Number(a.pct == null) - Number(b.pct == null) || (a.pct ?? 0) - (b.pct ?? 0) || b.idas - a.idas);
  const melhor = nomes.length >= MIN_PRODUTOS_LOJA && linhas.length >= 2 && linhas[0].pct != null ? linhas[0] : null;
  return { linhas: linhas.slice(0, 5), produtos: nomes.length, nomes, melhor };
}
/* na página de um produto: o último preço dele em cada mercado, do mais barato */
export function precoPorLoja(vezes: Vez[]) {
  const rows = vezes.filter(v => v.loja).map(v => {
    const pm = porMedida(v.preco, v.qtd);
    return { loja: v.loja!, k: chaveLoja(v.loja) + '', v: pm.v, suf: pm.suf, ck: pm.ck, marca: v.marca, dia: v.dia, visto: !!v.visto };
  });
  const ck = rows[0]?.ck, mesma = rows.filter(r => r.ck === ck);
  const m = ultimoPorLoja(mesma);
  if (m.size < 2) return [];
  return [...m.values()].sort((a, b) => a.v - b.v).map(r => ({ ...r, suf: mesma[0].suf }));
}

/* ---------- Registrar compra (Gus 01/11): a compra que a pessoa já sabe quanto foi, sem o modo mercado ----------
   "Só o total" grava uma linha com este nome e o valor; o que saiu da lista entra junto, sem preço. Ela não é um
   produto: fica fora dos preços, da comparação entre mercados, do ritmo e do "repetir" */
export const TOTAL_DA_COMPRA = 'Total da compra';
export const ehTotal = (t: string) => chaveProduto(t) === chaveProduto(TOTAL_DA_COMPRA);
export const deProduto = <T extends { title: string }>(i: T) => !ehTotal(i.title);
/* o total de quem marcou item por item: o que tem preço */
export const somaDoRegistro = (its: { price: number | null }[]) => Math.round(its.reduce((s, i) => s + (i.price ?? 0), 0) * 100) / 100;
/* pôr preço num item de uma compra registrada pelo total: o total da compra continua o que a pessoa pagou, então a linha
   do total desconta a diferença (nunca abaixo de zero). Devolve o novo valor da linha do total, ou null quando não há */
export function totalQueSobra(itens: ItemCompra[], pid: string, itemId: string, preco: number | null) {
  const t = itens.find(i => i.purchase_id === pid && ehTotal(i.title));
  if (!t || t.id === itemId) return null;
  const antes = itens.find(i => i.id === itemId)?.price ?? 0;
  return Math.max(0, Math.round((Number(t.price ?? 0) - ((preco ?? 0) - Number(antes))) * 100) / 100);
}

/* ---------- Preço por mercado (Gus 01/11, como o "Store Prices" do AnyList, só com o que a casa já comprou) ---------- */
export type PrecoNaLoja = { preco: number; dia: string; qtd: string | null; visto?: boolean };
/* o preço visto num mercado sem ter comprado ali (store_prices, v168): uma linha por produto e mercado (pkey, skey) */
export type PrecoVisto = { pkey: string; skey: string; title: string; store: string; price: number; quantity: string | null; seen_on: string };
/* o último preço de cada produto em cada mercado: loja → produto → preço. O visto entra quando é do mesmo dia ou mais novo */
export function precosPorLoja(itens: ItemCompra[], compras: Compra[], vistos: PrecoVisto[] = []) {
  const ida = new Map(compras.map(c => [c.id, c]));
  const out = new Map<string, Map<string, PrecoNaLoja>>();
  [...itens]
    .filter(i => i.price != null && ida.get(i.purchase_id)?.store && deProduto(i))
    .sort((a, b) => ida.get(b.purchase_id)!.purchased_on.localeCompare(ida.get(a.purchase_id)!.purchased_on))
    .forEach(i => {
      const c = ida.get(i.purchase_id)!, k = chaveLoja(c.store), p = chaveProduto(i.title);
      if (!out.has(k)) out.set(k, new Map());
      if (!out.get(k)!.has(p)) out.get(k)!.set(p, { preco: Number(i.price), dia: c.purchased_on, qtd: i.quantity });
    });
  vistos.forEach(v => {
    if (!out.has(v.skey)) out.set(v.skey, new Map());
    const ja = out.get(v.skey)!.get(v.pkey);
    if (!ja || v.seen_on >= ja.dia) out.get(v.skey)!.set(v.pkey, { preco: Number(v.price), dia: v.seen_on, qtd: v.quantity, visto: true });
  });
  return out;
}
/* o nome de cada mercado: o das compras e o dos preços vistos */
export function nomesDasLojas(compras: Compra[], vistos: PrecoVisto[] = []) {
  const m = new Map<string, string>();
  compras.forEach(c => c.store && !m.has(chaveLoja(c.store)) && m.set(chaveLoja(c.store), c.store.trim()));
  vistos.forEach(v => !m.has(v.skey) && m.set(v.skey, v.store));
  return m;
}
/* um preço visto: as chaves que o banco guarda (o produto como na lista, o mercado sem acento) */
export const chavesDoVisto = (titulo: string, loja: string) => ({ pkey: chaveProduto(titulo).slice(0, 80), skey: chaveLoja(loja) });
/* os mercados que dá para comparar: com preço de 3 produtos ou mais, do mais frequente nos últimos 6 meses (até 4) */
export function lojasParaComparar(compras: Compra[], porLoja: ReturnType<typeof precosPorLoja>, hoje: string, vistos: PrecoVisto[] = []) {
  const desde = maisDias(hoje, -180), n = new Map<string, { k: string; nome: string; idas: number; ultima: string }>();
  const conta = (k: string, nome: string, dia: string, ida: number) => {
    if (!k || dia < desde || (porLoja.get(k)?.size ?? 0) < MIN_PRODUTOS_LOJA) return;
    const o = n.get(k) ?? { k, nome, idas: 0, ultima: dia };
    o.idas += ida;
    if (dia > o.ultima) o.ultima = dia;
    n.set(k, o);
  };
  compras.forEach(c => c.store && conta(chaveLoja(c.store), c.store.trim(), c.purchased_on, 1));
  /* o mercado só de preços vistos também entra (depois dos que a casa frequenta) */
  vistos.forEach(v => conta(v.skey, v.store, v.seen_on, 0));
  return [...n.values()].sort((a, b) => b.idas - a.idas || b.ultima.localeCompare(a.ultima)).slice(0, 4);
}
/* o mesmo produto em dois mercados só se compara na mesma medida (o litro, o kg, a unidade) */
function comparavel(a: PrecoNaLoja, b: PrecoNaLoja) {
  const x = porMedida(a.preco, a.qtd), y = porMedida(b.preco, b.qtd);
  return x.ck === y.ck ? [x.v, y.v] : null;
}
/* o item da lista num mercado: o preço de lá e, quando outro mercado (dos que se comparam) é mais barato, qual */
export function precoDoItemNaLoja(titulo: string, k: string, porLoja: ReturnType<typeof precosPorLoja>, lojas: { k: string; nome: string }[]) {
  const p = chaveProduto(titulo), aqui = porLoja.get(k)?.get(p) ?? null;
  let melhor: { nome: string; preco: number } | null = null;
  if (aqui)
    lojas.forEach(l => {
      const o = l.k !== k ? porLoja.get(l.k)?.get(p) : null, c = o && comparavel(o, aqui);
      if (c && c[0] < c[1] * 0.99 && (!melhor || o!.preco < melhor.preco)) melhor = { nome: l.nome, preco: o!.preco };
    });
  return { aqui, melhor: melhor as { nome: string; preco: number } | null };
}
/* a previsão num mercado: o preço de lá, e o da última vez em qualquer lugar para o que nunca foi comprado ali;
   "mais baratos aqui" conta os itens com preço ali e em outro mercado em que ali é o menor */
export function previsaoNaLoja(lista: ItemLista[], k: string, porLoja: ReturnType<typeof precosPorLoja>, geral: ReturnType<typeof ultimosPrecos>, lojas: { k: string }[]) {
  let total = 0, conhecidos = 0, aqui = 0, comparados = 0, baratos = 0;
  lista.forEach(i => {
    const p = chaveProduto(i.title), l = porLoja.get(k)?.get(p), g = geral.get(p);
    if (l || g) (total += (l ?? g)!.preco), conhecidos++;
    if (!l) return;
    aqui++;
    const outros = lojas.filter(x => x.k !== k).map(x => porLoja.get(x.k)?.get(p)).map(o => o && comparavel(o, l)).filter(Boolean) as number[][];
    if (!outros.length) return;
    comparados++;
    if (outros.every(([o, a]) => a <= o + 0.005)) baratos++;
  });
  return { total: Math.round(total * 100) / 100, conhecidos, de: lista.length, aqui, comparados, baratos };
}

/* ---------- Em casa (STOCK do PWA): 2 tem, 1 acabando, 0 acabou; a compra depois de marcado volta para "tem" ---------- */
export const NOMES_ESTOQUE: Record<number, string> = { 2: 'Tem', 1: 'Acabando', 0: 'Acabou' };
export function estoqueDoFrequente(f: Frequente, itens: ItemCompra[], compras: Compra[]) {
  if (f.stock == null || f.stock === 2) return 2;
  const k = chaveProduto(f.title), at = String(f.stock_at ?? '').slice(0, 10), dia = new Map(compras.map(c => [c.id, c.purchased_on]));
  return itens.some(i => chaveProduto(i.title) === k && String(dia.get(i.purchase_id) ?? '') > at) ? 2 : f.stock;
}
/* o que falta em casa vem primeiro; o que já está na lista conta como falta, mas vai depois */
export function emCasa(fs: Frequente[], lista: ItemLista[], itens: ItemCompra[], compras: Compra[]) {
  const na = new Set(lista.filter(i => !i.checked).map(i => chaveProduto(i.title)));
  return fs
    .filter(f => !soResposta(f))
    .map(f => ({ f, nivel: estoqueDoFrequente(f, itens, compras), naLista: na.has(chaveProduto(f.title)) }))
    .sort((a, b) => (a.naLista ? 2 : a.nivel) - (b.naLista ? 2 : b.nivel));
}

/* ---------- Nota fiscal pelo QR (nfceParse do PWA): a chave de 44 números, NFC-e (modelo 65) ---------- */
const UF_COD: Record<string, string> = { 11: 'RO', 12: 'AC', 13: 'AM', 14: 'RR', 15: 'PA', 16: 'AP', 17: 'TO', 21: 'MA', 22: 'PI', 23: 'CE', 24: 'RN', 25: 'PB', 26: 'PE', 27: 'AL', 28: 'SE', 29: 'BA', 31: 'MG', 32: 'ES', 33: 'RJ', 35: 'SP', 41: 'PR', 42: 'SC', 43: 'RS', 50: 'MS', 51: 'MT', 52: 'GO', 53: 'DF' };
export type LidaNota = { chave: string; uf: string; ano: number; mes: number; cnpj: string; num: number; dia: number | null; total: number | null; url: string | null };
export function lerNota(txt: string): LidaNota | null {
  const s = String(txt || '').trim();
  let url: URL | null = null;
  try {
    const u = new URL(s);
    if (/^https?:$/.test(u.protocol)) url = u;
  } catch {
    /* não é link: pode ser a chave */
  }
  const p = url ? (url.searchParams.get('p') || url.searchParams.get('chNFe') || url.search) : s;
  const chave = (String(p).match(/\d{44}/) || s.replace(/\s/g, '').match(/\d{44}/) || [])[0];
  if (!chave || chave.slice(20, 22) !== '65') return null; // 65 = NFC-e (nota do consumidor)
  const partes = String(p).split('|'), off = partes.length >= 7; // contingência: chave|2|amb|dia|valor|…
  const dia = off && /^\d{1,2}$/.test(partes[3]) ? +partes[3] : null, total = off ? parseFloat(String(partes[4]).replace(',', '.')) : NaN;
  const c = chave.slice(6, 20);
  return {
    chave, uf: UF_COD[chave.slice(0, 2)] || '', ano: 2000 + +chave.slice(2, 4), mes: +chave.slice(4, 6),
    cnpj: `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`, num: +chave.slice(25, 34),
    dia, total: Number.isFinite(total) && total > 0 ? total : null, url: url && /(^|\.)gov\.br$/i.test(url.hostname) ? url.href : null,
  };
}
export type ItemNota = { name: string; qty?: number | string; unit?: string; unit_price?: number | null; total: number | string; code?: string | null; ean?: string | null };
export type Nota = { items: ItemNota[]; store?: string | null; date?: string | null; discount?: number | string | null; paid?: number | string | null };
/* o mercado sem "LTDA", "S/A"…; a quantidade como no app ("1,035 kg", "12 un") */
export const lojaDaNota = (n: string | null | undefined) =>
  String(n || '').replace(/\b(ltda|s\/?\.?a\.?|eireli|epp|me)\b\.?/gi, '').replace(/[\s,.-]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()).slice(0, 40);
export const qtdDaNota = (i: ItemNota) => {
  const u = i.unit || 'un', q = Number(i.qty) || 1;
  return `${Math.round(q * 1000) / 1000} ${u}`.replace('.', ',').slice(0, 20);
};
export const pagoNaNota = (n: Nota) => (Number(n.paid) > 0 ? Number(n.paid) : Math.max(0, n.items.reduce((s, i) => s + Number(i.total), 0) - Number(n.discount || 0)));
/* o aviso quando a função nfce não traz os itens (NFCE_MOTIVO do PWA): o que houve e como seguir, numa frase. "barrado",
   "formato" e "fora" também avisam a equipe pelo painel (a função alerta); "rede" é sem internet no celular; sem motivo, a função
   nem respondeu. O texto colado (lerTextoDaNota) resolve quase todos. */
const MOTIVO_DA_NOTA: Record<string, string> = {
  barrado: 'O site da nota fiscal não deixou o Homya ler os itens agora.',
  formato: 'O site da nota fiscal mudou e o Homya ainda não lê esta nota. A equipe já foi avisada.',
  fora: 'O site da nota fiscal não respondeu agora.',
};
export function avisoDaNota(motivo: string | null) {
  if (motivo === 'rede') return 'Sem internet: leia a nota de novo quando a internet voltar.';
  if (motivo === 'bloqueado') return 'O site da nota fiscal não aceitou esta internet. Tente com outra (4G ou outro Wi-Fi), ou escreva o total para anotar a compra.';
  if (motivo && !MOTIVO_DA_NOTA[motivo]) return `O site da nota fiscal respondeu: ${String(motivo).replace(/[.\s]*$/, '.')}`;
  return `${MOTIVO_DA_NOTA[motivo ?? ''] ?? 'Não deu para ler os itens desta nota agora.'} Escreva o total para anotar a compra, ou tente de novo daqui a pouco.`;
}
/* plano B (nfceTexto do PWA): a pessoa abre a nota no navegador, copia o texto da página e cola. Leiaute comum (SP):
   "BANANA PRATA KG (Código: 2051 ) Qtde.:1,035 UN: KG Vl. Unit.: 5,99 Vl. Total 6,20"; Minas:
   "TOMATE (Código: 123) Qtde total de ítens: 0.8150 UN: KG Valor total R$: R$ 7,33". O nome é a última linha antes de "(Código". */
const numNota = (t: string) => { t = String(t || '').replace(/[.,]$/, ''); return t.includes(',') ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t); };
const gtinNota = (c: string | null) => {
  if (!c || !/^(\d{8}|\d{12,14})$/.test(c)) return null;
  const d = [...c].map(Number), ck = d.pop();
  return (10 - ([...d].reverse().reduce((t, x, i) => t + x * (i % 2 ? 1 : 3), 0) % 10)) % 10 === ck ? c : null;
};
export function lerTextoDaNota(txt: string): (Nota & { items: ItemNota[] }) | null {
  const s = String(txt || '').replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ').slice(0, 60000);
  const re = /\(\s*C[óo]digo\s*:?\s*(\d*)\s*\)\s*(?:Qtde\.?\s*:\s*([\d.,]+)\s*UN\s*:\s*([A-Za-z]+)\d*\s*Vl\.?\s*Unit\.?\s*:\s*([\d.,]+)\s*Vl\.?\s*Total\s*:?\s*([\d.,]+)|Qtde\s+total\s+de\s+[íi]tens\s*:\s*([\d.,]+)\s*UN\s*:\s*([A-Za-z]+)\s*Valor\s+total\s+R\$\s*:?\s*(?:R\$)?\s*([\d.,]+))/gi;
  const items: ItemNota[] = [];
  let at = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s)) && items.length < 300) {
    const antes = s.slice(at, m.index).split('\n').map(l => l.trim()).filter(Boolean), name = (antes.pop() || '').slice(-80).trim();
    at = re.lastIndex;
    const qty = numNota(m[2] || m[6]), total = numNota(m[5] || m[8]), up = m[4] ? numNota(m[4]) : NaN;
    if (!name || !Number.isFinite(total)) continue;
    items.push({ name, code: m[1] || null, ean: gtinNota(m[1] || null), qty: Number.isFinite(qty) && qty > 0 ? qty : 1, unit: String(m[3] || m[7] || 'un').toLowerCase(),
      total: Math.round(total * 100) / 100, unit_price: Number.isFinite(up) ? up : null });
  }
  if (!items.length) return null;
  const val = (l: string) => { const x = s.match(new RegExp(l + '\\s*R\\$\\s*:?\\s*([\\d.,]+)', 'i')); return x ? numNota(x[1]) : NaN; };
  const d = s.match(/Emiss[ãa]o[^0-9]{0,40}(\d{2})\/(\d{2})\/(\d{4})/i), discount = val('Descontos'), paid = val('Valor\\s+a\\s+pagar');
  return { store: null, date: d ? `${d[3]}-${d[2]}-${d[1]}` : null, items, discount: Number.isFinite(discount) && discount > 0 ? discount : 0, paid: Number.isFinite(paid) ? paid : null };
}
/* o nome que a casa já usa: o mesmo código de barras em qualquer mercado, ou o mesmo código do item no mesmo mercado (CNPJ) */
export function nomeConhecido(cnpj: string, itens: ItemCompra[], compras: Compra[]) {
  const pc = new Map(compras.map(c => [c.id, c.cnpj])), by = new Map<string, ItemCompra>();
  itens.forEach(i => {
    if (i.ean && !by.has('e' + i.ean)) by.set('e' + i.ean, i);
    const c = pc.get(i.purchase_id);
    if (i.code && c && !by.has(`c${c}|${i.code}`)) by.set(`c${c}|${i.code}`, i);
  });
  return (it: ItemNota) => by.get('e' + it.ean) || by.get(`c${cnpj}|${it.code}`) || null;
}
/* a mesma nota lida de novo não vira outra compra: o código sai da chave da nota e da casa (o mesmo que o PWA calcula) */
export function idDaNota(casa: string, chave: string) {
  const b = sha256(new TextEncoder().encode(`${casa}|nfce|${chave}`)).slice(0, 16);
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
/* SHA-256 sem dependência (o celular nem sempre tem crypto.subtle) */
function sha256(msg: Uint8Array) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const len = msg.length, n = Math.ceil((len + 9) / 64) * 64, b = new Uint8Array(n);
  b.set(msg);
  b[len] = 0x80;
  new DataView(b.buffer).setUint32(n - 4, len * 8);
  const w = new Uint32Array(64), r = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = new DataView(b.buffer).getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0;
      [h, g, f, e, d, c, bb, a] = [g, f, e, (d + t1) >>> 0, c, bb, a, (t1 + t2) >>> 0];
    }
    [a, bb, c, d, e, f, g, h].forEach((x, i) => (H[i] = (H[i] + x) >>> 0));
  }
  const out = new Uint8Array(32);
  H.forEach((x, i) => new DataView(out.buffer).setUint32(i * 4, x));
  return out;
}

/* ---------- Somar ao item da lista (sumQty do PWA, L5) ---------- */
/* anotar de novo o que já está na lista: mesma unidade soma; sem quantidade, mais 1 un (ou mais uma embalagem igual em kg e L);
   "2 × 500 g" ganha mais uma embalagem; unidades diferentes ou texto livre ("1 maço") não somam (null) */
const livre = (m: Medida) => !m.unidade && /[^\d.,\s]/.test(m.qtd);
export function somarQuantidade(atual: string | null | undefined, mais: string | null | undefined): string | null {
  const tem = !!String(atual ?? '').trim(), vem = !!String(mais ?? '').trim();
  const a = lerMedida(atual), b = lerMedida(mais);
  if (a.embalagens > 1 && (!vem || (b.unidade === a.unidade && numQ(b.qtd) === numQ(a.qtd) && b.embalagens === 1))) return textoDaMedida({ ...a, embalagens: a.embalagens + 1 });
  const ua = a.unidade || 'un', na = numQ(a.qtd) * a.embalagens || (tem ? 0 : 1);
  if (tem && (!na || livre(a))) return null;
  if (!vem) return `${fmtQtd(na + (ua === 'un' || ua === 'pct' ? 1 : na))} ${ua}`;
  const nb = numQ(b.qtd) * b.embalagens;
  if (!nb || livre(b) || (b.unidade || 'un') !== ua) return null;
  return `${fmtQtd(na + nb)} ${ua}`;
}

/* ---------- Sugestões ao digitar (shopMatch do PWA, N9) ---------- */
/* cada pedaço digitado começa uma palavra do nome, sem acento e em qualquer ordem: "pa hi" acha "Papel higiênico";
   os frequentes que não estão na lista, do mais comprado */
export function sugestoesAoDigitar(fs: Frequente[], lista: ItemLista[], q: string, n = 8) {
  const ps = dobrar(q).split(/\s+/).filter(Boolean);
  if (!ps.length) return [];
  const ja = new Set(lista.map(i => chaveProduto(i.title)));
  return fs
    .filter(f => !soResposta(f) && !ja.has(chaveProduto(f.title)) && (ws => ps.every(p => ws.some(w => w.startsWith(p))))(dobrar(f.title).split(/[\s/-]+/)))
    .sort((a, b) => b.uses - a.uses)
    .slice(0, n);
}

/* ---------- Pode estar acabando (restockList do PWA) ---------- */
/* pelo ritmo das compras: com 2 compras ou mais, o produto que passou de 85% do intervalo médio; os marcados "Acabando" em
   Em casa vêm antes. O que já está na lista (ou no carrinho) e o que já volta sozinho ficam de fora */
export type Acabando = { chave: string; titulo: string; quantidade: string | null; ha: number | null };
export function podeAcabar(fs: Frequente[], lista: ItemLista[], itens: ItemCompra[], compras: Compra[], hoje: string, n = 6): Acabando[] {
  const ida = new Map(compras.map(c => [c.id, c]));
  const g = new Map<string, { dias: Set<string>; ultimo: ItemCompra; dia: string }>();
  itens.forEach(i => {
    const c = ida.get(i.purchase_id);
    if (!c) return;
    const k = chaveProduto(i.title), x = g.get(k);
    if (!x) g.set(k, { dias: new Set([c.purchased_on]), ultimo: i, dia: c.purchased_on });
    else {
      x.dias.add(c.purchased_on);
      if (c.purchased_on > x.dia) Object.assign(x, { ultimo: i, dia: c.purchased_on });
    }
  });
  const naLista = new Set(lista.map(i => chaveProduto(i.title)));
  const freq = (k: string) => fs.find(f => chaveProduto(f.title) === k);
  const ritmo: (Acabando & { r: number })[] = [];
  g.forEach((v, k) => {
    if (naLista.has(k) || freq(k)?.repeat_days != null) return;
    const ds = [...v.dias].sort();
    const gaps = ds.slice(1).map((d, i) => diasEntre(ds[i], d)).filter(x => x > 0);
    if (!gaps.length) return;
    const media = gaps.reduce((a, b) => a + b, 0) / gaps.length, ha = diasEntre(ds[ds.length - 1], hoje);
    if (media >= 3 && ha >= media * 0.85) ritmo.push({ chave: k, titulo: freq(k)?.title ?? v.ultimo.title, quantidade: v.ultimo.quantity, ha, r: ha / media });
  });
  const vistos = new Set(ritmo.map(o => o.chave));
  const baixo = fs
    .filter(f => f.stock === 1 && !naLista.has(chaveProduto(f.title)) && !vistos.has(chaveProduto(f.title)))
    .map(f => ({ chave: chaveProduto(f.title), titulo: f.title, quantidade: f.quantity, ha: null }));
  return [...baixo, ...[...ritmo].sort((a, b) => b.r - a.r).map(({ r: _, ...x }) => x)].slice(0, n);
}

/* ---------- Sugestão de repetir (repeatCandidate do PWA) ---------- */
/* um produto comprado num ritmo regular (3 compras ou mais, de 3 a 120 dias, variação até 40%) que ainda não repete e que
   ninguém respondeu "Agora não" (repeat_ask false) */
export function candidatoRepetir(fs: Frequente[], lista: ItemLista[], itens: ItemCompra[], compras: Compra[]) {
  const ida = new Map(compras.map(c => [c.id, c]));
  const g = new Map<string, { titulo: string; dias: Set<string> }>();
  itens.forEach(i => {
    const c = ida.get(i.purchase_id);
    if (!c) return;
    const k = chaveProduto(i.title);
    if (!g.has(k)) g.set(k, { titulo: i.title, dias: new Set() });
    g.get(k)!.dias.add(c.purchased_on);
  });
  const naLista = new Set(lista.map(i => chaveProduto(i.title)));
  const out: { chave: string; titulo: string; dias: number; n: number; reg: number }[] = [];
  g.forEach((v, k) => {
    if (naLista.has(k)) return;
    const f = fs.find(x => chaveProduto(x.title) === k);
    if (f && (f.repeat_days != null || f.repeat_ask === false)) return;
    const ds = [...v.dias].sort();
    if (ds.length < 3) return;
    const gaps = ds.slice(1).map((d, i) => diasEntre(ds[i], d)).filter(x => x > 0);
    if (gaps.length < 2) return;
    const media = gaps.reduce((a, b) => a + b, 0) / gaps.length, dp = Math.sqrt(gaps.reduce((a, b) => a + (b - media) ** 2, 0) / gaps.length);
    if (media < 3 || media > 120 || dp / media > 0.4) return;
    out.push({ chave: k, titulo: f?.title ?? v.titulo, dias: Math.round(media), n: ds.length, reg: dp / media });
  });
  return [...out].sort((a, b) => b.n - a.n || a.reg - b.reg)[0] ?? null;
}

/* ---------- Resumo da compra (a janela da compra logo depois de finalizar, como no PWA) ---------- */
/* cada item com preço e medida contra a compra anterior do mesmo produto na mesma medida (por kg, litro ou unidade):
   quantos ficaram mais caros e mais baratos, quantos sem valor e quanto a casa economizou */
export function compararComAnterior(it: ItemCompra, itens: ItemCompra[], compras: Compra[]) {
  const ida = new Map(compras.map(c => [c.id, c])), d = ida.get(it.purchase_id)?.purchased_on;
  if (it.price == null || !d || !lerMedida(it.quantity).unidade) return null;
  const a = porMedida(Number(it.price), it.quantity), k = chaveProduto(it.title);
  const antes = itens
    .filter(x => x.id !== it.id && x.price != null && chaveProduto(x.title) === k && (ida.get(x.purchase_id)?.purchased_on ?? '9') < d && porMedida(Number(x.price), x.quantity).ck === a.ck)
    .sort((x, y) => ida.get(y.purchase_id)!.purchased_on.localeCompare(ida.get(x.purchase_id)!.purchased_on))[0];
  if (!antes) return null;
  const b = porMedida(Number(antes.price), antes.quantity);
  return { antes: b.v, agora: a.v, suf: a.suf, dif: Math.round((b.v - a.v) * (Number(it.price) / a.v) * 100) / 100 };
}
export function resumoDaCompra(ida: Compra, itens: ItemCompra[], compras: Compra[]) {
  const dela = itens.filter(i => i.purchase_id === ida.id);
  let caros = 0, baratos = 0, economia = 0;
  dela.forEach(i => {
    const c = compararComAnterior(i, itens, compras);
    if (!c || Math.abs(c.agora - c.antes) < 0.005) return;
    if (c.agora > c.antes) caros++;
    else baratos++;
    if (c.dif > 0) economia += c.dif;
  });
  return { caros, baratos, semValor: dela.filter(i => i.price == null).length, economia: Math.round(economia * 100) / 100, pontos: 10 + Math.min(10, ida.priced_count || 0) };
}

/* ---------- − e + na linha do carrinho (stepCartQty do PWA) ---------- */
/* em g, ml e L muda quantas embalagens ("2 × 2 L"); em un, kg e pct, um passo (1 un, 0,5 kg). O mínimo é 1 passo ou 1 embalagem.
   Com preço, o total acompanha a quantidade. Texto livre ("1 maço") não muda (null) */
export function passoNoCarrinho(q: string | null | undefined, preco: number | null | undefined, dir: 1 | -1) {
  const m = lerMedida(q || '1 un');
  if (livre(m)) return null;
  let nova: Medida, razao: number;
  if (EMBALAGEM.includes(m.unidade)) {
    const e = m.embalagens + dir;
    if (e < 1) return null;
    nova = { ...m, embalagens: e };
    razao = e / m.embalagens;
  } else {
    const u = m.unidade || 'un', a = numQ(m.qtd) || 1, v = Math.round((a + passoDa(u) * dir) * 1000) / 1000;
    if (v <= 0) return null;
    nova = { qtd: fmtQtd(v), unidade: u, embalagens: 1 };
    razao = v / a;
  }
  return { quantity: textoDaMedida(nova), price: preco == null ? null : Math.round(Number(preco) * razao * 100) / 100 };
}

/* ---------- Histórico: o mercado do mês (viewHistory do PWA) ---------- */
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const mesAntes = (k: string, n: number) => {
  const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1 - n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
/* o que saiu no mês, a comparação com o mês anterior até o mesmo dia e as barras dos últimos 4 meses; a média é só dos meses
   fechados com compra (o mês de agora, pela metade, puxaria para baixo) */
export function mercadoDoMes(compras: Compra[], hoje: string, meses = 4) {
  const dia = +hoje.slice(8, 10), k0 = hoje.slice(0, 7);
  const soma = (k: string, ate = 31) => compras.filter(c => c.purchased_on.startsWith(k) && +c.purchased_on.slice(8, 10) <= ate).reduce((s, c) => s + Number(c.total || 0), 0);
  const barras = Array.from({ length: meses }, (_, i) => mesAntes(k0, meses - 1 - i)).map(k => ({ k, rotulo: MES_CURTO[+k.slice(5, 7) - 1], nome: MES_LONGO[+k.slice(5, 7) - 1], v: Math.round(soma(k) * 100) / 100 }));
  const total = barras[meses - 1].v, ant = soma(barras[meses - 2].k, dia);
  const fechados = barras.slice(0, -1).filter(b => b.v > 0);
  return {
    nome: barras[meses - 1].nome,
    total,
    pct: ant > 0 ? Math.round(((total - ant) / ant) * 100) : null,
    antes: barras[meses - 2].nome,
    dia,
    barras,
    media: fechados.length ? fechados.reduce((s, b) => s + b.v, 0) / fechados.length : undefined,
  };
}

/* para onde foi o dinheiro nos últimos 30 dias (ou no mês): os 5 produtos (ou seções) que mais pesaram e o resto em Outros */
export function paraOndeFoi(itens: ItemCompra[], compras: Compra[], hoje: string, porSecaoDoMercado: boolean, escolhas: Record<string, string> = {}) {
  const desde = maisDias(hoje, -30), ida = new Map(compras.map(c => [c.id, c]));
  const g = new Map<string, { nome: string; v: number }>();
  itens.forEach(i => {
    const c = ida.get(i.purchase_id);
    if (i.price == null || !c || c.purchased_on < desde) return;
    const s = porSecaoDoMercado ? SECOES[secaoDe(i.title, escolhas)] : null;
    const k = s ? s.id : chaveProduto(i.title);
    if (!g.has(k)) g.set(k, { nome: s ? s.nome : i.title, v: 0 });
    g.get(k)!.v += Number(i.price);
  });
  const todos = [...g.values()].sort((a, b) => b.v - a.v), resto = todos.slice(5).reduce((s, x) => s + x.v, 0);
  const fatias = [...todos.slice(0, 5), ...(resto > 0 ? [{ nome: 'Outros', v: resto }] : [])].map(x => ({ ...x, v: Math.round(x.v * 100) / 100 }));
  return { fatias, total: Math.round(fatias.reduce((s, x) => s + x.v, 0) * 100) / 100 };
}

/* ---------- Preços: a medida, a série e a busca (priceDetail, priceFind e mergeSuggestions do PWA) ---------- */
/* as medidas em que o produto foi comprado, da mais recente: "Por kg", "Por litro", "Por unidade" ou a quantidade escrita */
export function medidasDe(p: Produto) {
  const vistos = new Map<string, string>();
  p.vezes.forEach(v => {
    const m = porMedida(v.preco, v.qtd);
    if (!vistos.has(m.ck)) vistos.set(m.ck, m.ck === 'kg' ? 'Por kg' : m.ck === 'L' ? 'Por litro' : m.ck === 'un' ? 'Por unidade' : m.ck === 'pct' ? 'Por pacote' : v.qtd || 'Sem quantidade');
  });
  return [...vistos].map(([ck, nome]) => ({ ck, nome }));
}
/* a série de uma medida, da mais antiga para a mais nova. Comprado sempre no mesmo tamanho (Café 500 g), o preço do pacote vem
   primeiro, como a pessoa pagou (packView do PWA); em 1 kg, 1 L e 1 un, ou com tamanhos diferentes, o preço por medida */
export function serieDe(p: Produto, ck: string) {
  const vs = p.vezes.filter(v => porMedida(v.preco, v.qtd).ck === ck).slice().reverse();
  const m0 = lerMedida(vs[0]?.qtd), q0 = textoDaMedida(m0);
  const pacote = !!m0.unidade && !!q0 && !['1 kg', '1 L', '1 un'].includes(q0) && vs.every(v => textoDaMedida(lerMedida(v.qtd)) === q0) && !ck.startsWith('q:');
  const pontos = vs.map(v => {
    const m = porMedida(v.preco, v.qtd);
    return { dia: v.dia, loja: v.loja, marca: v.marca, qtd: v.qtd, total: v.preco, v: pacote ? v.preco : m.v, porMedida: m.v, suf: m.suf };
  });
  const vals = pontos.map(x => x.v);
  return {
    pontos,
    pacote: pacote ? `${m0.unidade === 'L' || m0.unidade === 'ml' || m0.unidade === 'un' ? 'a embalagem' : 'o pacote'} de ${q0}` : null,
    suf: pacote ? '' : (pontos[0]?.suf ?? ''),
    ultimo: vals[vals.length - 1],
    anterior: vals.length > 1 ? vals[vals.length - 2] : null,
    primeiro: vals[0],
    menor: Math.min(...vals),
    maior: Math.max(...vals),
    media: vals.reduce((s, x) => s + x, 0) / (vals.length || 1),
  };
}
/* o último preço na mesma medida contra o anterior: 1 subiu, -1 baixou, 0 igual (ou sem anterior) */
export function direcaoDoPreco(p: Produto) {
  const a = porMedida(p.vezes[0].preco, p.vezes[0].qtd), b = p.vezes.slice(1).map(v => porMedida(v.preco, v.qtd)).find(m => m.ck === a.ck);
  return b ? Math.sign(Math.round((a.v - b.v) * 100)) : 0;
}

/* quanto o preço mudou desde a última vez (Gus 05/12/2026: o histórico de preços no Plus, à vista na tela de Compras): para cada
   produto comprado duas vezes ou mais na mesma medida, o último preço contra o anterior. Os que mudaram (1% ou mais), da compra
   mais recente para a mais antiga e, no mesmo dia, da maior mudança para a menor */
export type Variacao = { chave: string; titulo: string; agora: number; antes: number; suf: string; pct: number; dia: string; desde: string };
export function variacoesDePreco(ps: Produto[], n = 5): Variacao[] {
  const r: Variacao[] = [];
  for (const p of ps) {
    if (p.vezes.length < 2) continue;
    const a = porMedida(p.vezes[0].preco, p.vezes[0].qtd);
    const iB = p.vezes.findIndex((v, i) => i > 0 && porMedida(v.preco, v.qtd).ck === a.ck);
    if (iB < 0) continue;
    const b = porMedida(p.vezes[iB].preco, p.vezes[iB].qtd);
    if (!b.v) continue;
    const pct = Math.round(((a.v - b.v) / b.v) * 100);
    if (!pct) continue;
    /* comprado no mesmo tamanho (Café 500 g): o preço do pacote, como a pessoa pagou; senão, o preço por medida */
    const q = p.vezes[0].qtd?.trim();
    const mesmo = !!q && q === p.vezes[iB].qtd?.trim();
    r.push({
      chave: p.chave, titulo: p.titulo, agora: mesmo ? p.vezes[0].preco : a.v, antes: mesmo ? p.vezes[iB].preco : b.v,
      suf: mesmo ? ` · ${q}` : a.suf, pct, dia: p.vezes[0].dia, desde: p.vezes[iB].dia,
    });
  }
  r.sort((x, y) => y.dia.localeCompare(x.dia) || Math.abs(y.pct) - Math.abs(x.pct));
  return r.slice(0, n);
}
/* "+18%" e "−6%" (com o sinal de menos de verdade) */
export const textoDaVariacao = (pct: number) => (pct > 0 ? `+${pct}%` : `−${Math.abs(pct)}%`);

/* distância de edição com teto (editDist do PWA): passou do teto, devolve teto + 1 */
export function distancia(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let lo = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      lo = Math.min(lo, cur[j]);
    }
    if (lo > max) return max + 1;
    ant = cur;
  }
  return ant[b.length];
}
/* achar um produto comprado: palavras em qualquer ordem, sem acento e no plural, também pela marca e pelo mercado ("ninho" acha o
   Leite em pó da Ninho); sem nada, uma letra trocada ainda acha ("aroz" → Arroz). Sem busca, os mais comprados primeiro */
export function buscarProdutos(lista: Produto[], q: string) {
  const ws = chaveProduto(q).split(' ').filter(Boolean);
  const maisComprados = lista.slice().sort((a, b) => b.vezes.length - a.vezes.length || a.titulo.localeCompare(b.titulo, 'pt-BR'));
  if (!ws.length) return maisComprados;
  const toks = (p: Produto) => chaveProduto([p.titulo, ...p.vezes.flatMap(v => [v.marca, v.loja])].filter(Boolean).join(' ')).split(' ');
  const comPeso = maisComprados
    .map(p => {
      const ts = toks(p), nome = chaveProduto(p.titulo).split(' ');
      if (!ws.every(w => ts.some(t => t.startsWith(w)))) return null;
      return [ws.filter(w => nome.some(t => t.startsWith(w))).length, p] as const; // o que bate no nome vem antes do que bate na marca
    })
    .filter((x): x is readonly [number, Produto] => !!x)
    .sort((a, b) => b[0] - a[0])
    .map(x => x[1]);
  if (comPeso.length) return comPeso;
  const longas = ws.filter(w => w.length >= 4);
  if (!longas.length) return [];
  return maisComprados.filter(p => longas.every(w => toks(p).some(t => distancia(w, t.slice(0, w.length + 1), 1) <= 1)));
}
/* nomes que parecem o mesmo produto (letra trocada, junto ou separado): até 3 pares; o menos usado vira o mais usado ao juntar.
   "Leite 1 L" e "Leite 2 L" não; os pares em "nao" (a pessoa disse Não) ficam de fora */
export function nomesParecidos(itens: ItemCompra[], nao: string[] = []) {
  const g = new Map<string, { chave: string; titulo: string; n: number }>();
  itens.filter(deProduto).forEach(i => {
    const k = chaveProduto(i.title);
    if (!g.has(k)) g.set(k, { chave: k, titulo: i.title, n: 0 });
    g.get(k)!.n++;
  });
  const ks = [...g.values()], no = new Set(nao), out: { par: string; para: (typeof ks)[number]; de: (typeof ks)[number] }[] = [];
  for (let i = 0; i < ks.length; i++)
    for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j], L = Math.min(a.chave.length, b.chave.length);
      if (L < 5) continue;
      if (/\d/.test(a.chave + b.chave) && a.chave.replace(/\d/g, '') === b.chave.replace(/\d/g, '')) continue;
      const max = L >= 9 ? 2 : 1;
      if (distancia(a.chave, b.chave, max) > max) continue;
      const par = [a.chave, b.chave].sort().join('~');
      if (no.has(par)) continue;
      const [para, de] = a.n >= b.n ? [a, b] : [b, a];
      out.push({ par, para, de });
    }
  return out.slice(0, 3);
}

/* ---------- outras listas: cômodo e o gasto da compra (grupo C) ---------- */
type ComodoDaLista = { id: string; n: string; e?: string };
/* "espelho pro banheiro" e "cabide quarto" → o item e o cômodo; "mesa de cozinha" fica inteira, com o cômodo (othRoomGuess do PWA).
   Só o fim do texto conta, e o nome do cômodo com 3 letras ou mais */
export function comodoNoTexto(texto: string, comodos: ComodoDaLista[]): { titulo: string; comodo: string | null } {
  const t = texto.replace(/\s+/g, ' ').trim(), n = dobrar(t).toLowerCase();
  for (const r of comodos) {
    const w = dobrar(r.n).toLowerCase().trim().replace(/s$/, '');
    if (w.length < 3) continue;
    const m = n.match(new RegExp(`^(.+?)\\s+(?:(?:pro|pra|para o|para a|para|no|na|p/)\\s+|(de|do|da)\\s+)?${w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}s?$`));
    if (m) return { titulo: m[2] ? t : t.slice(0, m[1].length).trim(), comodo: r.id };
  }
  return { titulo: t, comodo: null };
}
/* a lista por cômodo, na ordem dos cômodos da casa; sem cômodo (ou de um cômodo apagado) vai no fim, em "Outros".
   Só separa quando algum item tem cômodo */
export function porComodo<T extends { room?: string | null }>(itens: T[], comodos: ComodoDaLista[]): { comodo: ComodoDaLista | null; itens: T[] }[] {
  if (!itens.some(o => o.room && comodos.some(r => r.id === o.room))) return [{ comodo: null, itens }];
  const g = comodos.map(r => ({ comodo: r as ComodoDaLista | null, itens: itens.filter(o => o.room === r.id) }));
  g.push({ comodo: null, itens: itens.filter(o => !o.room || !comodos.some(r => r.id === o.room)) });
  return g.filter(x => x.itens.length);
}
/* compra com preço numa outra lista vira um gasto do dia a dia (othGastoAdd do PWA): o tipo pelo nome da lista ou do item
   (Farmácia → Saúde), o mesmo "Quem vê" da lista. Não vira compra do mercado (a farmácia não é ida ao mercado) */
const valorDoGasto = (o: OutroItem) => Math.round(Number(o.price) * 100) / 100;
export function gastoDaCompra(o: OutroItem, dia: string, tipo: (t: string) => string) {
  const v = valorDoGasto(o);
  if (!(v > 0)) return null;
  return { title: o.title.slice(0, 40), amount: v, category: tipo(`${o.list} ${o.title}`), day: dia, private: !!o.private };
}
/* o gasto que a compra criou, para desmarcar: mesmo nome, valor e dia, de quem marcou (othGastoDel) */
export function gastoDaCompraFeita<G extends { id: string; user_id: string; title: string; amount: number; day: string }>(o: OutroItem, gastos: G[], eu: string, dia: string | null) {
  /* o mesmo arredondamento de gastoDaCompra, senão um preço de 3 casas não acha o gasto */
  const v = valorDoGasto(o);
  if (!dia || !(v > 0)) return null;
  return gastos.find(e => e.user_id === eu && e.title === o.title.slice(0, 40) && Number(e.amount) === v && e.day === dia) ?? null;
}
/* o que saiu numa outra lista, mês a mês (o acompanhamento da página da lista): o preço de cada item comprado, no dia em que
   foi marcado; as mesmas barras e média do mercado */
export function gastoDaLista(outros: OutroItem[], lista: string, hoje: string, meses = 4) {
  const idas = outros
    .filter(o => o.list === lista && o.done && o.done_at && Number(o.price) > 0)
    .map(o => ({ purchased_on: hojeStr(new Date(o.done_at as string)), total: Number(o.price) }) as Compra);
  return mercadoDoMes(idas, hoje, meses);
}
/* juntar nomes também na dieta (o alimento liga ao produto pela chave, fd.prod do PWA): os alimentos que apontavam para um dos
   nomes juntados passam a apontar para o nome que fica, para não perderem o preço. Devolve só as dietas que mudaram */
export function dietasJuntadas<H extends { id: string; kind: string; cfg?: unknown }>(habitos: H[], de: string[], para: string) {
  const ks = new Set(de.map(chaveProduto)), alvo = chaveProduto(para);
  return habitos.flatMap(h => {
    const c = (h.cfg || {}) as { meals?: { foods?: { n: string; prod?: string | null }[] }[] };
    if (h.kind !== 'diet' || !Array.isArray(c.meals)) return [];
    let mudou = false;
    const meals = c.meals.map(m => ({
      ...m,
      foods: (m.foods || []).map(fd => {
        if (!ks.has(fd.prod || chaveProduto(fd.n))) return fd;
        mudou = true;
        return { ...fd, prod: alvo };
      }),
    }));
    return mudou ? [{ id: h.id, cfg: { ...c, meals } }] : [];
  });
}
/* o campo único da janela da nota (curadoria 01/11, Gus): a pessoa cola o link do QR ou o texto da página da nota, sem esperar
   o erro. O texto precisa da chave de acesso (44 números, de 4 em 4 na página) para a compra não entrar duas vezes e saber o
   mercado. O endereço da página que abriu depois do QR já não tem a chave: em vez de recusar, diz como seguir. */
export function chaveNoTexto(txt: string) {
  const s = String(txt || '');
  const m = s.match(/Chave\s+de\s+acesso\s*:?\s*((?:\d[\s.]*){44})/i) || s.match(/(?<!\d)((?:\d{4}\s){10}\d{4})(?!\d)/);
  const c = m ? m[1].replace(/\D/g, '').slice(0, 44) : '';
  return c.length === 44 && c.slice(20, 22) === '65' ? c : null;
}
export type Colado = { lida: LidaNota; nota: (Nota & { items: ItemNota[] }) | null } | { erro: string };
export function lerColado(txt: string): Colado {
  const s = String(txt || '').trim();
  const nota = s.includes('\n') || /C[óo]digo/i.test(s) ? lerTextoDaNota(s) : null;
  if (nota) {
    const chave = chaveNoTexto(s), lida = chave ? lerNota(chave) : null;
    return lida ? { lida, nota } : { erro: 'Achei os itens, mas não a chave da nota. Na página da nota, use Selecionar tudo antes de Copiar e cole tudo aqui.' };
  }
  const lida = lerNota(s);
  if (lida) return { lida, nota: null };
  let site = '';
  try { site = new URL(s).hostname; } catch { /* não é link */ }
  if (/(^|\.)gov\.br$/i.test(site))
    return { erro: 'Esse é o endereço da página da nota, sem a chave. Leia o QR no pé da nota, ou cole o link que o QR abre.' };
  if (/C[óo]digo/i.test(s)) return { erro: 'Não achei os itens nesse texto. Na página da nota, use Selecionar tudo antes de Copiar e cole tudo aqui.' };
  return { erro: 'Esse link não é de uma nota fiscal do consumidor (NFC-e). Use o QR no pé da nota do mercado.' };
}

/* compartilhar os preços das notas (v182, F-022): o que get_prefs diz, true, false ou null (ainda não respondeu: o app pergunta) */
export function estadoDosPrecos(prefs: unknown): boolean | null {
  const v = (prefs as { share_prices?: boolean | null } | null)?.share_prices;
  return typeof v === 'boolean' ? v : null;
}
