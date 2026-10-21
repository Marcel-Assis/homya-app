/* Tokens do design system do Homya: a única fonte das cores do app.
   Todas as cores vêm do brand book da Ticto (pedido do Gus, 21/10): preto, #545454, #9E9E9E e branco na base
   ("New Ticto" escuro até 75% da tela, "Bright Ticto" claro até 25%), e as seis cores da marca: framboesa #AB2B67,
   rosa #E17A98, magenta #D939BD, índigo #501BE3/#5D1AFF, ameixa #4D0F66 e laranja #FF9129.
   Onde a cor da marca não passa no contraste AA sobre o fundo, usamos a mesma cor mais clara (no escuro) ou mais
   fechada (no claro); o teste de tokens confere.
   Regra 60-30-10: 60% fundo, 30% superfícies e texto, 10% a cor de destaque, só no que se toca. primary é o botão
   principal em pílula (preto no claro, branco no escuro, como na Ticto) e não muda com a paleta.
   Estado (feito, atenção, atrasado) só no texto e sempre com palavra: atenção é o laranja da marca; feito (verde)
   e atrasado (vermelho) são as duas únicas cores de fora do brand book, porque o estado precisa ser reconhecido de cara. */

export type Modo = 'claro' | 'escuro';
export type Paleta = 'framboesa' | 'indigo' | 'magenta' | 'laranja' | 'ameixa' | 'grafite';
export const PALETA_PADRAO: Paleta = 'framboesa';

/* a cor de destaque de cada paleta, no claro e no escuro */
export const PALETAS: { id: Paleta; nome: string; claro: string; escuro: string }[] = [
  { id: 'framboesa', nome: 'Framboesa', claro: '#AB2B67', escuro: '#E17A98' },
  { id: 'indigo', nome: 'Índigo', claro: '#501BE3', escuro: '#9A80FF' },
  { id: 'magenta', nome: 'Magenta', claro: '#A8248F', escuro: '#D939BD' },
  { id: 'laranja', nome: 'Laranja', claro: '#A85400', escuro: '#FF9129' },
  { id: 'ameixa', nome: 'Ameixa', claro: '#4D0F66', escuro: '#C98BE6' },
  { id: 'grafite', nome: 'Grafite', claro: '#545454', escuro: '#FFFFFF' },
];

export const CORES = [
  'background', 'foreground', 'card', 'card-foreground', 'primary', 'primary-foreground', 'destaque', 'secondary', 'secondary-foreground',
  'muted', 'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring', 'destructive', 'destructive-foreground',
  'warning', 'success', 'pessoa-1', 'pessoa-2', 'pessoa-3', 'pessoa-4', 'pessoa-5', 'pessoa-6',
  'grafico-1', 'grafico-2', 'grafico-3', 'grafico-4', 'grafico-5', 'premio', 'brilho-1', 'brilho-2', 'brilho-3', 'brilho-4', 'vidro', 'vidro-borda', 'capa', 'capa-texto',
] as const;
export type Cor = (typeof CORES)[number];
export type Cores = Record<Cor, string>;

/* os degradês da marca, iguais nos dois temas e em todas as paletas: o frio (índigo → magenta) e o quente (rosa → laranja),
   sempre como o sol desfocado do brand book, que some aos poucos, sem borda nenhuma (Sol) */
/* capa: o cartão preto com o sol (sempre preto, como a capa do brand book); vidro: o fundo translúcido do menu e da caixa do Entrar */
const BRILHO = { 'brilho-1': '#5D1AFF', 'brilho-2': '#D939BD', 'brilho-3': '#E17A98', 'brilho-4': '#FF9129' };

const BASE: Record<Modo, Cores> = {
  claro: {
    background: '#FAFAF8', foreground: '#000000', card: '#FFFFFF', 'card-foreground': '#000000',
    primary: '#000000', 'primary-foreground': '#FFFFFF', destaque: '#AB2B67', secondary: '#F7E9EF', 'secondary-foreground': '#8A2152',
    muted: '#F0F0EE', 'muted-foreground': '#545454', accent: '#F7E9EF', 'accent-foreground': '#8A2152',
    border: '#E4E4E2', input: '#C9C9C7', ring: '#AB2B67', destructive: '#C4302B', 'destructive-foreground': '#FFFFFF',
    warning: '#A85400', success: '#187A50',
    'pessoa-1': '#AB2B67', 'pessoa-2': '#501BE3', 'pessoa-3': '#A85400', 'pessoa-4': '#A8248F', 'pessoa-5': '#4D0F66', 'pessoa-6': '#545454',
    'grafico-1': '#FF9129', 'grafico-2': '#501BE3', 'grafico-3': '#D939BD', 'grafico-4': '#AB2B67', 'grafico-5': '#4D0F66', premio: '#FF9129',
    ...BRILHO,
    vidro: '#FFFFFFeb', 'vidro-borda': '#00000014', capa: '#000000', 'capa-texto': '#FFFFFF',
  },
  escuro: {
    background: '#000000', foreground: '#FFFFFF', card: '#0E0E0F', 'card-foreground': '#FFFFFF',
    primary: '#FFFFFF', 'primary-foreground': '#000000', destaque: '#E17A98', secondary: '#2A1220', 'secondary-foreground': '#F0A3C0',
    muted: '#161617', 'muted-foreground': '#9E9E9E', accent: '#1C1A1D', 'accent-foreground': '#F0A3C0',
    border: '#262628', input: '#3A3A3C', ring: '#E17A98', destructive: '#FF7F76', 'destructive-foreground': '#2A0505',
    warning: '#FF9129', success: '#4CD39A',
    'pessoa-1': '#E17A98', 'pessoa-2': '#9A80FF', 'pessoa-3': '#FF9129', 'pessoa-4': '#D939BD', 'pessoa-5': '#C98BE6', 'pessoa-6': '#9E9E9E',
    'grafico-1': '#FF9129', 'grafico-2': '#9A80FF', 'grafico-3': '#D939BD', 'grafico-4': '#E17A98', 'grafico-5': '#C98BE6', premio: '#FF9129',
    ...BRILHO,
    vidro: '#0C0C0Ee6', 'vidro-borda': '#FFFFFF29', capa: '#000000', 'capa-texto': '#FFFFFF',
  },
};

/* o que cada paleta troca: a cor de destaque e o fundo suave dela (seleção, etiqueta), com o texto que vai por cima */
type Troca = { suave: string; sobreSuave: string };
const TROCAS: Record<Exclude<Paleta, 'framboesa'>, Record<Modo, Troca>> = {
  indigo: { claro: { suave: '#EDE8FD', sobreSuave: '#3D12B8' }, escuro: { suave: '#1A1433', sobreSuave: '#B9A8FF' } },
  magenta: { claro: { suave: '#F9E6F5', sobreSuave: '#86196F' }, escuro: { suave: '#2A1027', sobreSuave: '#EE8FDB' } },
  laranja: { claro: { suave: '#FFF0E0', sobreSuave: '#8A4500' }, escuro: { suave: '#2B1A0A', sobreSuave: '#FFB46B' } },
  ameixa: { claro: { suave: '#F1E7F5', sobreSuave: '#4D0F66' }, escuro: { suave: '#22132B', sobreSuave: '#DDB3F0' } },
  grafite: { claro: { suave: '#EDEDEB', sobreSuave: '#3A3A3A' }, escuro: { suave: '#232325', sobreSuave: '#E4E4E4' } },
};

export function coresDe(modo: Modo, paleta: Paleta): Cores {
  const c = { ...BASE[modo] };
  const p = PALETAS.find(x => x.id === paleta);
  if (!p || paleta === 'framboesa') return c;
  const t = TROCAS[paleta][modo];
  Object.assign(c, {
    destaque: p[modo], ring: p[modo], 'pessoa-1': p[modo],
    secondary: t.suave, accent: t.suave, 'secondary-foreground': t.sobreSuave, 'accent-foreground': t.sobreSuave,
  });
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
