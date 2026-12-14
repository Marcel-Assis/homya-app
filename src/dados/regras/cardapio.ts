/* O cardápio da semana com receitas (Gus 13/12/2026, prints aprovados em project-files/cardapio-semana, DEC-M-130 a DEC-M-132).
   Regras sem tela e sem rede, testadas em __tests__/cardapio.test.ts:
   - a semana começa hoje e tem 7 dias; cada dia tem um prato por refeição (café, almoço, jantar, lanche);
   - cada linha do "o que vai" de uma receita diz se já está na lista, se tem em casa (Em casa diz que tem, foi comprado há pouco ou é
     básico, como sal e óleo) ou se falta; o botão do cardápio põe na lista o que falta para os pratos que ainda não comeram;
   - as kcal da porção saem dos alimentos que a dieta já conhece (alimentos.ts), quando o "o que vai" diz quanto;
   - o "como fazer" vira passos, um por linha, para o modo passo a passo. */
import { somarDias } from '@/lib/datas';
import { chaveProduto, lerQtd } from './anotar';
import { buscarAlimentos, daBase, gramas, nutrientes, type ItemBase } from './habitos/alimentos';
import type { ItemLista } from './compras';
import { lerMedida, type ItemPreco } from './medidas';
import type { InfoReceita } from './receitaCompleta';

export type Receita = {
  id: string;
  title: string;
  items: string[];
  servings: number | null;
  minutes: number | null;
  kcal: number | null;
  steps: string | null;
  private: boolean;
  created_by: string;
  created_at: string;
  updated_at?: string | null;
  /* o resto da receita (v234): categorias, dificuldade, dicas, favoritas e o detalhe de cada ingrediente e passo */
  info?: InfoReceita | null;
};
export type TipoRefeicao = 'cafe' | 'almoco' | 'jantar' | 'lanche';
export type Prato = {
  id: string;
  day: string;
  meal: TipoRefeicao;
  recipe_id: string | null;
  title: string;
  cook: string | null;
  eaten: boolean;
  private: boolean;
  created_by: string;
  created_at: string;
  updated_at?: string | null;
};

/* na ordem do dia, como no resto do app (pente fino de UX, Gus 13/12/2026); o jantar segue como a escolha de partida */
export const REFEICOES: [TipoRefeicao, string][] = [
  ['cafe', 'Café da manhã'],
  ['almoco', 'Almoço'],
  ['lanche', 'Lanche'],
  ['jantar', 'Jantar'],
];
export const NOME_REFEICAO = Object.fromEntries(REFEICOES) as Record<TipoRefeicao, string>;
export const ITENS_MAX = 40;
export const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/* a refeição da hora (para "Comi isto" e para abrir o cardápio): até 10h café, até 15h almoço, até 17h lanche, depois jantar */
export function refeicaoDaHora(agora = new Date()): TipoRefeicao {
  const h = agora.getHours();
  return h < 10 ? 'cafe' : h < 15 ? 'almoco' : h < 17 ? 'lanche' : 'jantar';
}

/* a hora de cada refeição no Hoje, quando a dieta não diz outra (Gus 13/12/2026: "quero a hora" no lugar do chapéu) */
export const HORA_DA_REFEICAO: Record<TipoRefeicao, string> = { cafe: '08:00', almoco: '12:00', lanche: '16:00', jantar: '20:00' };

/* onde o prato entra na lista do dia: antes da primeira coisa com hora depois da dele (o atrasado fica no alto) */
export function lugarNaLista(itens: { hora: string | null; estado: string }[], hora: string) {
  const i = itens.findIndex(x => x.estado !== 'atrasado' && !!x.hora && x.hora.slice(0, 5) > hora);
  return i < 0 ? itens.length : i;
}

/* os 7 dias a partir de hoje */
export const diasDaSemana = (hoje: string) => Array.from({ length: 7 }, (_, i) => somarDias(hoje, i));
const diaSemana = (d: string) => new Date(`${d}T12:00:00`).getDay();
export const siglaDoDia = (d: string) => DIAS_SEMANA[diaSemana(d)];
/* "13 a 19 de dezembro" (ou "28 de dezembro a 3 de janeiro") */
export function textoDaSemana(hoje: string) {
  const fim = somarDias(hoje, 6),
    m1 = +hoje.slice(5, 7) - 1,
    m2 = +fim.slice(5, 7) - 1;
  return m1 === m2 ? `${+hoje.slice(8, 10)} a ${+fim.slice(8, 10)} de ${MESES[m2]}` : `${+hoje.slice(8, 10)} de ${MESES[m1]} a ${+fim.slice(8, 10)} de ${MESES[m2]}`;
}

/* o prato de um dia numa refeição (o primeiro, se a casa pôs dois) */
export const pratoDe = (pratos: Prato[], dia: string, meal: TipoRefeicao) =>
  pratos.filter(p => p.day === dia && p.meal === meal).sort((a, b) => a.created_at.localeCompare(b.created_at))[0] ?? null;

/* os pratos de hoje que entram no Hoje (Gus 13/12/2026, DEC-M-169): um por refeição, na ordem do dia; o cardápio segue em Compras */
export const pratosDeHoje = (pratos: Prato[], hoje: string) =>
  REFEICOES.map(([meal]) => pratoDe(pratos, hoje, meal)).filter((p): p is Prato => !!p);

/* a refeição da dieta com o mesmo nome do prato de hoje ("Jantar" às 20h e "Jantar: Strogonoff") vira uma linha só no Hoje (Gus
   13/12/2026: "por que tem duas linhas? quero só uma"): devolve, para cada linha da dieta, o prato que se junta a ela */
const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export function juntarComADieta<T extends { id: string; titulo: string }>(pratos: Prato[], refeicoes: T[]): Map<string, Prato> {
  const junto = new Map<string, Prato>(),
    usados = new Set<string>();
  for (const r of refeicoes) {
    const p = pratos.find(x => !usados.has(x.id) && semAcento(NOME_REFEICAO[x.meal]) === semAcento(r.titulo));
    if (p) junto.set(r.id, p), usados.add(p.id);
  }
  return junto;
}

/* ---------- o que vai: o nome do produto e a quantidade de cada linha ---------- */
/* as medidas de cozinha e as embalagens que ficam na quantidade, não no nome: "1 vidro de champignon" é champignon, "2 dentes de alho" é alho */
const MEDIDA_DE_COZINHA =
  /^(\d+(?:[.,]\d+)?|½|¼|meia|meio|uma?)\s+(vidros?|caixinhas?|latas?|pacotes?|sach[eê]s?|potes?|x[ií]caras?(?:\s+\(?(?:de\s+)?ch[aá]\)?)?|colher(?:es)?(?:\s+de\s+(?:sopa|ch[aá]|sobremesa))?|dentes?|ma[cç]os?|fatias?|pitadas?|copos?|ramos?|folhas?|tabletes?|cubos?)\s+(?:de\s+|do\s+|da\s+)?(.+)$/i;
const maiuscula = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
export function lerIngrediente(linha: string) {
  const t = String(linha).replace(/\s+/g, ' ').trim();
  const m = t.match(MEDIDA_DE_COZINHA);
  if (m) {
    const titulo = maiuscula(m[3]!.trim());
    return { titulo, qtd: `${m[1]} ${m[2]!.toLowerCase()}`, chave: chaveProduto(titulo) };
  }
  const l = lerQtd(t);
  return { titulo: l.titulo || t, qtd: l.qtd || null, chave: chaveProduto(l.titulo || t) };
}
/* o que quase toda casa tem e ninguém põe na lista do mercado a cada receita */
const BASICOS = new Set(['sal', 'agua', 'oleo', 'azeite', 'pimenta', 'pimenta reino', 'acucar', 'tempero', 'temperos', 'agua quente', 'sal gosto', 'sal pimenta'].map(chaveProduto));
export const ehBasico = (chave: string) => BASICOS.has(chave) || /\ba gosto\b/.test(chave) || /^(sal|agua|oleo|azeite|pimenta)\b/.test(chave);

export type EstadoIngrediente = 'lista' | 'tem' | 'falta';
/* o que a casa sabe de cada produto: na lista (sem riscar), tem em casa (Em casa ou comprado nos últimos dias) */
export type SabeDaCasa = { naLista: Set<string>; temEmCasa: Set<string>; acabou: Set<string> };
export function sabeDaCasa(lista: ItemLista[], emCasa: { chave: string; nivel: number }[], compradosRecentes: string[]): SabeDaCasa {
  const acabou = new Set(emCasa.filter(x => x.nivel === 0).map(x => x.chave));
  return {
    naLista: new Set(lista.filter(i => !i.checked).map(i => chaveProduto(i.title))),
    temEmCasa: new Set([...emCasa.filter(x => x.nivel > 0).map(x => x.chave), ...compradosRecentes.map(chaveProduto).filter(k => !acabou.has(k))]),
    acabou,
  };
}
/* procura também pelo começo do nome ("creme leite" acha "creme leite caixinha"). O fim do nome não conta: "creme de leite" não é "leite" */
const temChave = (s: Set<string>, k: string) => s.has(k) || [...s].some(x => x && (x.startsWith(k + ' ') || k.startsWith(x + ' ')));
export function estadoDoIngrediente(linha: string, casa: SabeDaCasa): EstadoIngrediente {
  const { chave } = lerIngrediente(linha);
  if (!chave) return 'tem';
  if (temChave(casa.naLista, chave)) return 'lista';
  if (casa.acabou.has(chave)) return 'falta';
  if (ehBasico(chave) || temChave(casa.temEmCasa, chave)) return 'tem';
  return 'falta';
}
/* o que falta de uma receita, sem repetir o mesmo produto */
export function faltaDaReceita(r: Pick<Receita, 'items'>, casa: SabeDaCasa) {
  const vistos = new Set<string>();
  return r.items
    .filter(l => l.trim() && estadoDoIngrediente(l, casa) === 'falta')
    .map(lerIngrediente)
    .filter(i => (vistos.has(i.chave) ? false : (vistos.add(i.chave), true)));
}
/* o que falta para a semana: dos pratos de hoje em diante, com receita, que ainda não comeram */
export function faltaDaSemana(pratos: Prato[], receitas: Receita[], hoje: string, casa: SabeDaCasa) {
  const fim = somarDias(hoje, 6),
    porId = new Map(receitas.map(r => [r.id, r])),
    vistos = new Set<string>(),
    falta: { titulo: string; qtd: string | null; chave: string; receita: string }[] = [];
  for (const p of [...pratos].filter(p => p.day >= hoje && p.day <= fim && !p.eaten && p.recipe_id).sort((a, b) => a.day.localeCompare(b.day))) {
    const r = porId.get(p.recipe_id!);
    if (!r) continue;
    for (const i of faltaDaReceita(r, casa)) if (!vistos.has(i.chave)) vistos.add(i.chave), falta.push({ ...i, receita: r.title });
  }
  return falta;
}

/* ---------- kcal pelos alimentos que a dieta conhece ---------- */
/* o peso comum de uma embalagem, para "1 creme de leite" ou "1 lata de milho" de um alimento que a base mede em gramas */
const PESO_DA_EMBALAGEM: [RegExp, number][] = [
  [/creme de leite/, 200],
  [/leite condensado/, 395],
  [/leite de coco/, 200],
  [/requeij/, 200],
  [/milho|ervilha/, 170],
  [/atum/, 120],
  [/sardinha/, 125],
  [/extrato de tomate/, 140],
  [/molho de tomate|passata/, 340],
  [/champignon|cogumelo/, 100],
];
const UNIDADE_DE_EMBALAGEM = /^(?:vidros?|caixinhas?|caixas?|latas?|pacotes?|sach[eê]s?|potes?|tabletes?)$/;
const pesoDaEmbalagem = (nome: string) => PESO_DA_EMBALAGEM.find(([r]) => r.test(nome.toLowerCase()))?.[1] ?? null;
/* o peso de um ingrediente que a dieta não conhece, só para o peso da porção: "200 g", "1 kg" ou embalagem comum; null quando não dá */
function pesoSemBase(titulo: string, qtd: string | null): number | null {
  const m = qtd?.match(/^(\d+(?:[.,]\d+)?)\s*(\w+)?/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.')),
    u = (m[2] || '').toLowerCase();
  if (!(v > 0)) return null;
  if (u === 'kg' || u === 'l') return v * 1000;
  if (u === 'g' || u === 'ml') return v;
  const e = pesoDaEmbalagem(titulo);
  return e && (u === 'un' || UNIDADE_DE_EMBALAGEM.test(u)) ? v * e : null;
}
/* a quantidade na medida do alimento da base: "600 g" de frango = 600; "1 kg" = 1000; "2 un" de ovo = 2; "1 creme de leite" = 200 g;
   sem medida ("Arroz"), a porção comum de cada pessoa */
function quantoNaBase(b: ItemBase, qtd: string | null, porcoes = 1): number | null {
  if (!qtd) return b.q * Math.max(1, porcoes);
  const m = qtd.match(/^(\d+(?:[.,]\d+)?)\s*(\w+)?/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.')),
    u = (m[2] || '').toLowerCase();
  if (!(v > 0)) return null;
  if (u === 'kg' || u === 'l') return b.u === 'un' ? null : v * 1000;
  if (u === 'g' || u === 'ml') return b.u === 'un' ? (b.w ? v / b.w : null) : v;
  if (UNIDADE_DE_EMBALAGEM.test(u)) {
    // "1 pacote de pão de forma" não é uma fatia: só conta com o peso comum da embalagem
    const e = pesoDaEmbalagem(b.n);
    if (!e) return null;
    return b.u === 'un' ? (b.w ? (v * e) / b.w : null) : v * e;
  }
  if (u === 'un') {
    if (b.u === 'un') return v;
    if (b.w) return v * b.w;
    const e = pesoDaEmbalagem(b.n);
    return e ? v * e : null;
  }
  return null;
}
export const alimentoDaLinha = (linha: string) => {
  const { titulo } = lerIngrediente(linha);
  const um = titulo.replace(/(?<=\S{3})(?:ões|ães)$/i, 'ão').replace(/(?<=\S{3})s$/i, ''); // "ovos" acha o ovo
  return daBase(titulo) ?? daBase(um) ?? buscarAlimentos(titulo, 1)[0] ?? (um !== titulo ? buscarAlimentos(um, 1)[0] : null) ?? null;
};
/* as kcal de uma porção pelo que dá para contar; null quando nada do "o que vai" diz quanto de um alimento conhecido */
/** kcal, proteína, carboidrato e gordura de uma porção pelos alimentos que a dieta conhece (Gus 13/12: "Comi isto" com macros),
    e quantos gramas tem a porção (só quando todo o que conta tem peso). `contados` de `linhas`: o resto (sal, temperos…) fica fora. */
export type Macros = { k: number; p: number; c: number; g: number };
export function nutrientesDaReceita(
  items: string[],
  porcoes: number | null,
): { porcao: Macros; gramas: number | null; contados: number; linhas: number; fora: string[] } | null {
  const t: Macros = { k: 0, p: 0, c: 0, g: 0 };
  let contados = 0,
    linhas = 0,
    peso = 0,
    semPeso = false;
  const fora: string[] = [];
  for (const l of items) {
    if (!l.trim()) continue;
    const ing = lerIngrediente(l),
      basico = ehBasico(ing.titulo);
    if (!basico) linhas++;
    const b = alimentoDaLinha(l);
    const q = b ? quantoNaBase(b, ing.qtd, porcoes ?? 1) : null;
    if (!b || q == null) {
      if (!basico) {
        fora.push(ing.titulo);
        // o peso da porção precisa do peso de tudo: sem ele, nada de "Em gramas" (senão 250 g contariam como várias porções)
        const w = pesoSemBase(ing.titulo, ing.qtd);
        if (w) peso += w;
        else semPeso = true;
      }
      continue;
    }
    const n = nutrientes(b, q);
    t.k += n.k;
    t.p += n.p;
    t.c += n.c;
    t.g += n.g;
    const gr = gramas(b, q);
    if (gr > 0) peso += gr;
    else semPeso = true;
    contados++;
  }
  if (!contados) return null;
  const d = Math.max(1, porcoes || 1),
    um = (v: number) => Math.round((v / d) * 10) / 10;
  return { porcao: { k: Math.round(t.k / d), p: um(t.p), c: um(t.c), g: um(t.g) }, gramas: semPeso || !peso ? null : Math.round(peso / d), contados, linhas: Math.max(linhas, contados), fora };
}
export function kcalPelosIngredientes(items: string[], porcoes: number | null) {
  const n = nutrientesDaReceita(items, porcoes);
  return n ? { porcao: n.porcao.k, contados: n.contados } : null;
}
/** o que se anota no "Comi isto": a porção vezes o quanto comeu (em porções, ou em gramas sobre o peso da porção). */
export function macrosDoQueComeu(porcao: Macros, vezes: number): Macros {
  const um = (v: number) => Math.round(v * vezes * 10) / 10;
  return { k: Math.round(porcao.k * vezes), p: um(porcao.p), c: um(porcao.c), g: um(porcao.g) };
}

/* ---------- passo a passo: um passo por linha, sem o número que a pessoa (ou a Mya) escreveu na frente ---------- */
export function passosDe(steps: string | null | undefined): string[] {
  return String(steps || '')
    .split(/\n+/)
    .map(l => l.replace(/^\s*(?:\d{1,2}\s*[.)\-–:]|passo\s*\d{1,2}\s*[.):\-–]?|[-•*])\s*/i, '').trim())
    .filter(Boolean)
    .slice(0, 40);
}
/* um tempo dito no passo ("por 20 minutos", "10 min"), para o modo passo a passo oferecer o cronômetro */
export function minutosDoPasso(passo: string): number | null {
  const m = passo.match(/(\d{1,3})\s*(?:minutos?|min)\b/i);
  const v = m ? +m[1] : 0;
  return v > 0 && v <= 600 ? v : null;
}

/* o "o que vai" escrito, um por linha: tira linhas vazias, corta o comprido e fica nas 40 */
export const itensDoTexto = (t: string) =>
  String(t || '')
    .split(/\n+/)
    .map(l => l.replace(/^\s*[-•*]\s*/, '').trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, ITENS_MAX);

/* o resumo da receita: "4 porções · 40 min · 520 kcal a porção" */
export function resumoDaReceita(r: Pick<Receita, 'servings' | 'minutes' | 'kcal'>) {
  return [r.servings ? `${r.servings} ${r.servings === 1 ? 'porção' : 'porções'}` : '', r.minutes ? `${r.minutes} min` : '', r.kcal != null ? `${r.kcal} kcal a porção` : '']
    .filter(Boolean)
    .join(' · ');
}

/* ---------- quanto a receita custa (Gus 13/12/2026): só quando todo o "o que vai" tem preço registrado numa compra ---------- */
/* o último preço do produto: a compra mais nova com o mesmo nome (ou o nome começando igual) e preço */
function ultimoPreco(chave: string, precos: ItemPreco[]) {
  const comPreco = precos.filter(p => p.price != null && p.price > 0);
  return comPreco.find(p => p.key === chave) ?? comPreco.find(p => p.key.startsWith(chave + ' ') || chave.startsWith(p.key + ' ')) ?? null;
}
/* "1 vidro", "2 latas": a embalagem inteira da última compra */
const EMBALAGEM = /^(\d+(?:[.,]\d+)?|½|¼)\s+(?:vidros?|caixinhas?|latas?|pacotes?|sach[eê]s?|potes?|tabletes?)$/i;
/* a medida de colher, xícara, dente, pitada: a parte é pequena e não dá para saber do pacote; não entra na conta (a tela avisa) */
const MEDIDA_PEQUENA = /\b(?:x[ií]caras?|colher(?:es)?|dentes?|pitadas?|fatias?|folhas?|ramos?|cubos?|ma[cç]os?|copos?)\b/i;
/* precos: os itens das compras registradas (paraComparar), do mais novo para o mais velho. O básico (sal, óleo) não conta.
   Sem quantidade na linha, conta o pacote inteiro da última compra; com quantidade, a parte dela pelo preço por medida. */
export function custoDaReceita(items: string[], precos: ItemPreco[]): { total: number | null; semPreco: string[] } {
  let total = 0;
  const semPreco: string[] = [];
  for (const l of items) {
    const i = lerIngrediente(l);
    if (!i.chave || ehBasico(i.chave) || (i.qtd && MEDIDA_PEQUENA.test(i.qtd))) continue;
    const p = ultimoPreco(i.chave, precos);
    if (!p) {
      semPreco.push(i.titulo);
      continue;
    }
    const m = i.qtd ? lerMedida(i.qtd) : null,
      emb = i.qtd?.match(EMBALAGEM);
    if (!i.qtd) total += p.price!;
    else if (emb) total += Number(emb[1]!.replace(',', '.').replace('½', '0.5').replace('¼', '0.25')) * p.price!; // "1 vidro": o pacote inteiro
    else if (m && p.up != null && p.dim === m.dim) total += m.amt * p.up;
    // "1 creme de leite" comprado em "200 g": cada unidade da receita é um pacote daquela compra
    else if (m && m.dim === 'u' && p.dim !== 'u') total += m.amt * p.price!;
    else semPreco.push(i.titulo);
  }
  return { total: semPreco.length ? null : Math.round(total * 100) / 100, semPreco };
}

/** Receita "Só eu" não entra no lugar do prato de outra pessoa: o banco recusa (o prato teria de ser privado de quem o criou). */
export const TROCA_RECUSADA = 'Esta receita é Só sua e o prato é de outra pessoa. Mude a receita para A casa para trocar.';
export function trocaRecusada(ja: Pick<Prato, 'created_by'> | null | undefined, receita: Pick<Receita, 'private'> | null | undefined, eu: string | null | undefined): boolean {
  return !!(ja && receita?.private && ja.created_by !== eu);
}
