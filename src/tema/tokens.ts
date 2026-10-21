/* Tokens do design system do Homya: a única fonte das cores do app.
   Paleta padrão "Aurora", a identidade nova inspirada na Ticto (escolhida pelo Gus em 21/10): preto e branco na base,
   os círculos com degradê (brilho-1…4) e, no que se toca, framboesa no claro e rosa no escuro.
   Regra 60-30-10: 60% fundo (background), 30% superfícies e texto (card, foreground), 10% a cor de destaque,
   só no que se toca. primary é o fundo do botão principal, em pílula (preto no claro, branco no escuro, como na Ticto);
   destaque é a cor de texto, ícone e aba aberta.
   Estado (success, warning, destructive) só no texto e sempre com palavra.
   As 6 paletas trocam a cor de destaque e os neutros que combinam com ela, como no PWA (css/tokens.css, data-accent). */

export type Modo = 'claro' | 'escuro';
export type Paleta = 'aurora' | 'azul' | 'verde' | 'roxo' | 'laranja' | 'grafite';

export const PALETAS: { id: Paleta; nome: string; claro: string; escuro: string }[] = [
  { id: 'aurora', nome: 'Aurora', claro: '#AB2B67', escuro: '#E17A98' },
  { id: 'azul', nome: 'Azul', claro: '#2b5fd9', escuro: '#86a9ff' },
  { id: 'verde', nome: 'Verde-água', claro: '#0f766e', escuro: '#3dd6c0' },
  { id: 'roxo', nome: 'Roxo', claro: '#6d3fd1', escuro: '#b49cff' },
  { id: 'laranja', nome: 'Terracota', claro: '#c2410c', escuro: '#ff9a62' },
  { id: 'grafite', nome: 'Grafite', claro: '#3f4450', escuro: '#e4e4e9' },
];

export const CORES = [
  'background', 'foreground', 'card', 'card-foreground', 'primary', 'primary-foreground', 'destaque', 'secondary', 'secondary-foreground',
  'muted', 'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring', 'destructive', 'destructive-foreground',
  'warning', 'success', 'pessoa-1', 'pessoa-2', 'pessoa-3', 'pessoa-4', 'pessoa-5', 'pessoa-6',
  'grafico-1', 'grafico-2', 'grafico-3', 'grafico-4', 'grafico-5', 'premio', 'brilho-1', 'brilho-2', 'brilho-3', 'brilho-4', 'vidro', 'vidro-borda', 'capa', 'capa-texto',
] as const;
export type Cor = (typeof CORES)[number];
export type Cores = Record<Cor, string>;

/* os degradês da marca, iguais nos dois temas e em todas as paletas, como no manual da Ticto:
   o frio (índigo → magenta) e o quente (rosa → laranja), sempre como o sol desfocado do brand book, que some aos poucos, sem borda nenhuma (Sol) */
/* capa: o cartão preto com o sol (sempre preto, como a capa do brand book); vidro: o fundo translúcido da barra flutuante e da caixa do Entrar (com transparência no fim do hex) */
const BRILHO = { 'brilho-1': '#5D1AFF', 'brilho-2': '#D939BD', 'brilho-3': '#E17A98', 'brilho-4': '#FF9129' };

const BASE: Record<Modo, Cores> = {
  claro: {
    background: '#f6f6f6', foreground: '#0a0a0a', card: '#ffffff', 'card-foreground': '#0a0a0a',
    primary: '#0a0a0a', 'primary-foreground': '#ffffff', destaque: '#AB2B67', secondary: '#f7e6ee', 'secondary-foreground': '#8a2152',
    muted: '#efefef', 'muted-foreground': '#6b6b6b', accent: '#f7e6ee', 'accent-foreground': '#8a2152',
    border: '#e4e4e4', input: '#d4d4d4', ring: '#AB2B67', destructive: '#c4302b', 'destructive-foreground': '#ffffff',
    warning: '#9a5b00', success: '#187a50',
    'pessoa-1': '#AB2B67', 'pessoa-2': '#501BE3', 'pessoa-3': '#c2610c', 'pessoa-4': '#0f8a80', 'pessoa-5': '#4D0F66', 'pessoa-6': '#3b6fd4',
    'grafico-1': '#FF9129', 'grafico-2': '#501BE3', 'grafico-3': '#D939BD', 'grafico-4': '#E17A98', 'grafico-5': '#4D0F66', premio: '#FF9129',
    ...BRILHO,
    vidro: '#fffffff0', 'vidro-borda': '#00000014', capa: '#000000', 'capa-texto': '#ffffff',
  },
  escuro: {
    background: '#000000', foreground: '#ffffff', card: '#0e0e0f', 'card-foreground': '#ffffff',
    primary: '#ffffff', 'primary-foreground': '#000000', destaque: '#E17A98', secondary: '#2a0f24', 'secondary-foreground': '#f0a3c0',
    muted: '#161617', 'muted-foreground': '#9e9e9e', accent: '#1c1a1d', 'accent-foreground': '#f0a3c0',
    border: '#262628', input: '#333336', ring: '#E17A98', destructive: '#ff7f76', 'destructive-foreground': '#2a0505',
    warning: '#ffbf5e', success: '#4cd39a',
    'pessoa-1': '#E17A98', 'pessoa-2': '#8B6BFF', 'pessoa-3': '#FF9129', 'pessoa-4': '#2FD3B5', 'pessoa-5': '#D939BD', 'pessoa-6': '#86a9ff',
    'grafico-1': '#FF9129', 'grafico-2': '#8B6BFF', 'grafico-3': '#D939BD', 'grafico-4': '#E17A98', 'grafico-5': '#B07CD8', premio: '#FF9129',
    ...BRILHO,
    vidro: '#0c0c0ee6', 'vidro-borda': '#ffffff29', capa: '#000000', 'capa-texto': '#ffffff',
  },
};

/* o que cada paleta troca, tirado das linhas data-accent de css/tokens.css (pine, pine-soft, tp-me, tp-me-t, bg, surface, surface2, line, muted, c1…c5) */
type Troca = Partial<Record<'pine' | 'on' | 'soft' | 'softT' | 'bg' | 'surface' | 'surface2' | 'line' | 'muted' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5', string>>;
const TROCAS: Record<Exclude<Paleta, 'aurora'>, Record<Modo, Troca>> = {
  azul: {
    claro: { pine: '#2b5fd9', on: '#ffffff', soft: '#e7eefc', softT: '#1d419e', bg: '#f5f7fa', surface2: '#eceff5', line: '#dfe4ec', muted: '#646a75', c1: '#2b5fd9', c4: '#D6336C' },
    escuro: { pine: '#86a9ff', on: '#0d1220', soft: '#18223d', softT: '#a9c4ff', bg: '#0d0f13', surface: '#15181e', surface2: '#1e222a', line: '#2c313b', muted: '#98a0ad', c1: '#6f93f5', c4: '#E8578A' },
  },
  verde: {
    claro: { pine: '#0f766e', on: '#ffffff', soft: '#ddf3ef', softT: '#0b5a53', bg: '#f4f8f7', surface2: '#e9f1ef', line: '#dbe6e3', muted: '#5f6b68', c1: '#0f8a80', c3: '#5B6CF0', c4: '#B5508F' },
    escuro: { pine: '#3dd6c0', on: '#04201c', soft: '#0f2a27', softT: '#7fe6d6', bg: '#0c1111', surface: '#141a19', surface2: '#1c2423', line: '#2a3432', muted: '#95a39f', c1: '#2fb5a5', c3: '#7684F2', c4: '#C76BA8' },
  },
  roxo: {
    claro: { pine: '#6d3fd1', on: '#ffffff', soft: '#efe8fd', softT: '#55299f', bg: '#f8f6fb', surface2: '#efecf5', line: '#e3dfec', muted: '#6a6575', c1: '#7c4ddb', c5: '#D6336C' },
    escuro: { pine: '#b49cff', on: '#160f26', soft: '#261b40', softT: '#d3c4ff', bg: '#0f0d14', surface: '#17141d', surface2: '#201c28', line: '#2f2a38', muted: '#a29cae', c1: '#9d7cf5', c5: '#E8578A' },
  },
  laranja: {
    claro: { pine: '#c2410c', on: '#ffffff', soft: '#fdece3', softT: '#93310a', bg: '#fbf7f3', surface2: '#f4ede6', line: '#eae0d6', muted: '#6f6760', c1: '#c2410c', c2: '#5B6CF0', c4: '#B5508F', c5: '#8a6d00' },
    escuro: { pine: '#ff9a62', on: '#2a1205', soft: '#3a2114', softT: '#ffbe95', bg: '#120e0c', surface: '#1b1614', surface2: '#26201c', line: '#352c27', muted: '#a69b94', c1: '#f07a3e', c2: '#7684F2', c4: '#C76BA8', c5: '#c9a227' },
  },
  grafite: {
    claro: { pine: '#3f4450', on: '#ffffff', soft: '#eceef2', softT: '#30343d', bg: '#f6f6f7', surface2: '#ececef', line: '#e0e0e4', muted: '#66666e', c1: '#3B6FD4' },
    escuro: { pine: '#e4e4e9', on: '#111114', soft: '#2a2a30', softT: '#e4e4e9', bg: '#0f0f11', surface: '#18181b', surface2: '#222226', line: '#313136', muted: '#a1a1aa', c1: '#7a9cf0' },
  },
};

export function coresDe(modo: Modo, paleta: Paleta): Cores {
  const c = { ...BASE[modo] };
  if (paleta === 'aurora' || !TROCAS[paleta]) return c;
  const t = TROCAS[paleta][modo];
  if (t.pine) Object.assign(c, { primary: t.pine, destaque: t.pine, ring: t.pine, 'pessoa-1': t.pine });
  if (t.on) c['primary-foreground'] = t.on;
  if (t.soft) Object.assign(c, { secondary: t.soft, accent: t.soft });
  if (t.softT) Object.assign(c, { 'secondary-foreground': t.softT, 'accent-foreground': t.softT });
  if (t.bg) c.background = t.bg;
  if (t.surface) c.card = t.surface;
  if (t.surface2) c.muted = t.surface2;
  if (t.line) c.border = t.line;
  if (t.muted) c['muted-foreground'] = t.muted;
  (['c1', 'c2', 'c3', 'c4', 'c5'] as const).forEach((k, i) => { if (t[k]) c[`grafico-${i + 1}` as Cor] = t[k]!; });
  return c;
}

/* tipografia: Hanken Grotesk (a gratuita mais perto da Tomato Grotesk da Ticto), um arquivo por peso.
   Os tamanhos são os do PWA mais título de seção, botão e chamada (a frase fina do alto, "Bom dia, Gus."). */
export const FONTE = {
  leve: 'HankenGrotesk_300Light',
  regular: 'HankenGrotesk_400Regular',
  media: 'HankenGrotesk_500Medium',
  semi: 'HankenGrotesk_600SemiBold',
  forte: 'HankenGrotesk_700Bold',
} as const;
export const TIPO = {
  tituloGrande: { fontSize: 34, lineHeight: 40, fontFamily: FONTE.leve, letterSpacing: -1.4 },
  chamada: { fontSize: 30, lineHeight: 34, fontFamily: FONTE.leve, letterSpacing: -1 },
  titulo: { fontSize: 20, lineHeight: 25, fontFamily: FONTE.semi, letterSpacing: -0.4 },
  numero: { fontSize: 28, lineHeight: 34, fontFamily: FONTE.regular, letterSpacing: -0.8 },
  corpo: { fontSize: 17, lineHeight: 22, fontFamily: FONTE.regular, letterSpacing: -0.1 },
  botao: { fontSize: 16, lineHeight: 20, fontFamily: FONTE.semi },
  detalhe: { fontSize: 15, lineHeight: 20, fontFamily: FONTE.regular },
  rotulo: { fontSize: 13, lineHeight: 18, fontFamily: FONTE.media, letterSpacing: 1 },
} as const;

export const ESPACO = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, toque: 44 } as const;
export const RAIO = { sm: 9, md: 14, lg: 18, xl: 22, full: 999 } as const;
