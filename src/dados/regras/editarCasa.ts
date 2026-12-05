/* Editar casa, sem tela e sem rede (testado em __tests__/editar-casa.test.ts), como houseRankSheetHtml, FRAMES e HOUSE_TITLES de
   js/ranking.js do PWA: o emoji, o nome, o título e a borda da casa. Os títulos da harmonia e das seções o banco confere
   (my_house_titles); os do pódio e as bordas do pódio vêm de house_unlocks ("title:k", "frame:k"). As bordas da harmonia e das
   ligas o app sabe pela própria casa (harmony, league_best). */

import { MOLDURAS_DO_VIDEO } from './premios';

export const NOME_CASA_MAX = 30;
/* as 10 etapas da harmonia (STAGES de js/house.js): o nome de cada nível */
export const ETAPAS = ['Primeiros passos', 'Ritmo', 'Parceria', 'Constância', 'Sintonia', 'Leveza', 'Equilíbrio', 'Aconchego', 'Casa em dia', 'Lar dos sonhos'];
const LIGAS = ['Bronze', 'Prata', 'Ouro', 'Esmeralda', 'Safira', 'Rubi', 'Ametista', 'Diamante', 'Obsidiana', 'Lenda'];

/* [chave, nome, como libera, grupo] */
export type Titulo = [string, string, string, 'harm' | 'sec' | 'casa' | 'pod'];
export const TITULOS: Titulo[] = [
  ['h0', 'Casa nova', 'já liberado', 'harm'],
  ['h1', 'Pegando o ritmo', 'harmonia nível 2', 'harm'],
  ['h2', 'Time da casa', 'harmonia nível 3', 'harm'],
  ['h3', 'Casa em ordem', 'harmonia nível 4', 'harm'],
  ['h4', 'Tudo nos trinques', 'harmonia nível 5', 'harm'],
  ['h5', 'Casa leve', 'harmonia nível 6', 'harm'],
  ['h6', 'Casa exemplar', 'harmonia nível 7', 'harm'],
  ['h7', 'Lar doce lar', 'harmonia nível 8', 'harm'],
  ['h8', 'Orgulho do bairro', 'harmonia nível 9', 'harm'],
  ['h9', 'Lar lendário', 'harmonia nível 10', 'harm'],
  ['pantry', 'Despensa cheia', 'registrar 4 compras', 'sec'],
  ['pantry10', 'Mercado em dia', 'registrar 10 compras', 'sec'],
  ['bills', 'Contas em dia', 'pagar 5 contas da casa até o vencimento', 'sec'],
  ['bills15', 'Finanças afiadas', 'pagar 15 contas da casa até o vencimento', 'sec'],
  ['solo', 'Reino próprio', 'morar sozinho(a) na casa', 'casa'],
  ['crew', 'Casa cheia', 'ter 3 ou mais moradores', 'casa'],
  ['vet', 'Casa veterana', 'usar o Homya há 90 dias', 'casa'],
  ['year', 'Um ano de casa', 'usar o Homya há 1 ano', 'casa'],
  ['top3', 'Top 3 da semana', 'ficar no pódio', 'pod'],
  ['champ', 'Casa campeã', 'ficar em 1º', 'pod'],
  ['dynasty', 'Dinastia', '1º lugar 3 semanas seguidas', 'pod'],
];
export const nomeDoTitulo = (k: string | null | undefined) => TITULOS.find(t => t[0] === k)?.[1] ?? '';

/* [chave, nome, como libera, grupo]: hmN harmonia nível N · ttX o mesmo jeito de liberar do título X · lgN chegar à liga N · pódio */
export type Moldura = [string, string, string, 'harm' | 'casa' | 'lg' | 'pod' | 'video'];
export const MOLDURAS: Moldura[] = [
  ...ETAPAS.map((n, i): Moldura => ['hm' + (i + 1), n, i ? `harmonia nível ${i + 1}` : 'já liberada', 'harm']),
  ...(
    [
      ['pantry', 'Cesta'],
      ['pantry10', 'Feira'],
      ['bills', 'Moeda'],
      ['bills15', 'Cofre'],
      ['solo', 'Reino'],
      ['crew', 'Turma'],
      ['vet', 'Raiz'],
      ['year', 'Aniversário'],
    ] as const
  ).map(([k, n]): Moldura => ['tt' + k, n, TITULOS.find(t => t[0] === k)?.[2] ?? '', 'casa']),
  ...LIGAS.map((n, i): Moldura => ['lg' + i, n, i ? `chegar à Liga ${n}` : 'entrar nas ligas', 'lg']),
  ['bronze', 'Pódio', 'ficar no pódio', 'pod'],
  ['silver', 'Vice', 'ficar em 2º', 'pod'],
  ['gold', 'Campeã', 'ficar em 1º', 'pod'],
  ['aurora', 'Prisma', '3 pódios', 'pod'],
  ['legend', 'Lendária', '1º lugar 3 semanas seguidas', 'pod'],
  ...MOLDURAS_DO_VIDEO.map(([k, n]): Moldura => [k, n, 'na surpresa da casa', 'video']),
];
export const nomeDaMoldura = (k: string | null | undefined) => MOLDURAS.find(m => m[0] === k)?.[1] ?? '';

/* o que a casa já liberou: os títulos do banco (my_house_titles), o que o pódio deu (house_unlocks) e a própria casa */
/* tudo: o admin com "Liberar tudo" ligado (Seu perfil), que o banco deixa usar tudo (private.libera_enfeites, v167) */
export type Liberados = { titulos: string[]; itens: string[]; harmonia: number | null; liga: number | null; ligaMelhor: number | null; publica: boolean; tudo?: boolean };
export const tituloLiberado = (k: string, L: Liberados) => !!L.tudo || L.itens.includes('title:' + k) || (L.titulos.length ? L.titulos : ['h0']).includes(k);
/* a Harmonia saiu de vista (Gus, 05/12/2026): os títulos dela que a casa ainda não ganhou somem da lista; os já ganhos continuam */
export function titulosDaLista(L: Liberados, atual: string | null) {
  const on = (k: string) => k === atual || tituloLiberado(k, L);
  const lista = TITULOS.filter(t => t[3] !== 'harm' || on(t[0]));
  return { seus: lista.filter(t => on(t[0])), faltam: lista.filter(t => !on(t[0])), total: lista.length };
}
export function molduraLiberada(k: string, L: Liberados) {
  if (L.tudo) return true;
  if (k.startsWith('tt')) return tituloLiberado(k.slice(2), L);
  const m = /^(lg|hm)(\d+)$/.exec(k);
  if (!m) return L.itens.includes('frame:' + k);
  if (m[1] === 'hm') return (L.harmonia || 0) + 1 >= Number(m[2]);
  /* a do Bronze: entrar nas ligas */
  return Number(m[2]) ? Math.max(L.liga || 0, L.ligaMelhor || 0) >= Number(m[2]) : L.publica;
}

/* emojis sugeridos (o campo aceita qualquer um) */
export const EMOJIS_CASA = ['🏠', '🏡', '🏘️', '🏢', '🏰', '🛖', '⛺', '🏝️', '🌳', '🌻', '🪴', '🌈', '🌊', '🍀', '🐶', '🐱', '🐾', '🦋', '☕', '🎮', '🎵', '🔥', '❤️', '⭐'];
/* o emoji que aparece: o ícone antigo do PWA ("i:casa:0") e a casa sem emoji viram a casinha */
export const emojiDaCasa = (a: string | null | undefined) => (!a || /^i:[a-z]+:[0-5]$/.test(a) ? '🏠' : a);
/* só o primeiro emoji do que foi digitado (o Hermes não tem Intl.Segmenter) */
export function primeiroEmoji(t: string) {
  const s = t.trim();
  return s.match(/^\p{Extended_Pictographic}(?:️|⃣|‍\p{Extended_Pictographic}️?|[\u{1F3FB}-\u{1F3FF}])*/u)?.[0] ?? s.match(/^\p{Regional_Indicator}{2}/u)?.[0] ?? Array.from(s)[0] ?? '';
}

/* o que mudou para gravar em households (vazio: nada); o nome vazio é o erro do campo */
export type CasaEditada = { avatar: string; nome: string; titulo: string | null; moldura: string | null; publica: boolean };
export function mudancasDaCasa(antes: { avatar: string | null; nome: string; titulo: string | null; moldura: string | null; publica: boolean }, f: CasaEditada): [Record<string, unknown> | null, string | null] {
  const nome = f.nome.replace(/\s+/g, ' ').trim().slice(0, NOME_CASA_MAX);
  if (!nome) return [null, 'Dê um nome à casa, como “Casa da Vila”.'];
  const p: Record<string, unknown> = {},
    av = primeiroEmoji(f.avatar);
  if (av && av !== antes.avatar) p.avatar = av;
  if (nome !== antes.nome) p.name = nome;
  if ((f.titulo || null) !== (antes.titulo || null)) p.house_title = f.titulo || null;
  if ((f.moldura || null) !== (antes.moldura || null)) p.frame = f.moldura || null;
  if (f.publica !== antes.publica) p.rank_public = f.publica;
  return [p, null];
}
