/* Tokens do design system do Homya (versão 5): a única fonte das cores do app.
   Regra 60-30-10: 60% fundo (background), 30% superfícies e texto (card, foreground), 10% a cor de destaque (primary),
   só no que se toca. Estado (success, warning, destructive) só no texto e sempre com palavra.
   As 6 paletas trocam a cor de destaque e os neutros que combinam com ela, como no PWA (css/tokens.css, data-accent). */

export type Modo = 'claro' | 'escuro';
export type Paleta = 'rosa' | 'azul' | 'verde' | 'roxo' | 'laranja' | 'grafite';

export const PALETAS: { id: Paleta; nome: string; claro: string; escuro: string }[] = [
  { id: 'rosa', nome: 'Framboesa', claro: '#cf2e66', escuro: '#ff7d9d' },
  { id: 'azul', nome: 'Azul', claro: '#2b5fd9', escuro: '#86a9ff' },
  { id: 'verde', nome: 'Verde-água', claro: '#0f766e', escuro: '#3dd6c0' },
  { id: 'roxo', nome: 'Roxo', claro: '#6d3fd1', escuro: '#b49cff' },
  { id: 'laranja', nome: 'Terracota', claro: '#c2410c', escuro: '#ff9a62' },
  { id: 'grafite', nome: 'Grafite', claro: '#3f4450', escuro: '#e4e4e9' },
];

export const CORES = [
  'background', 'foreground', 'card', 'card-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground',
  'muted', 'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring', 'destructive', 'destructive-foreground',
  'warning', 'success', 'pessoa-1', 'pessoa-2', 'pessoa-3', 'pessoa-4', 'pessoa-5', 'pessoa-6',
  'grafico-1', 'grafico-2', 'grafico-3', 'grafico-4', 'grafico-5', 'premio',
] as const;
export type Cor = (typeof CORES)[number];
export type Cores = Record<Cor, string>;

const BASE: Record<Modo, Cores> = {
  claro: {
    background: '#faf6f3', foreground: '#1d1719', card: '#ffffff', 'card-foreground': '#1d1719',
    primary: '#cf2e66', 'primary-foreground': '#ffffff', secondary: '#fde9ef', 'secondary-foreground': '#9b1c4a',
    muted: '#f3ece8', 'muted-foreground': '#716864', accent: '#fde9ef', 'accent-foreground': '#9b1c4a',
    border: '#eae1dc', input: '#ddd2cc', ring: '#cf2e66', destructive: '#c4302b', 'destructive-foreground': '#ffffff',
    warning: '#9a5b00', success: '#187a50',
    'pessoa-1': '#cf2e66', 'pessoa-2': '#3b6fd4', 'pessoa-3': '#F08C00', 'pessoa-4': '#2B9E8F', 'pessoa-5': '#B5508F', 'pessoa-6': '#5B6CF0',
    'grafico-1': '#D6336C', 'grafico-2': '#F08C00', 'grafico-3': '#2B9E8F', 'grafico-4': '#5B6CF0', 'grafico-5': '#B5508F', premio: '#FFC857',
  },
  escuro: {
    background: '#110d0f', foreground: '#f4eff0', card: '#1a1517', 'card-foreground': '#f4eff0',
    primary: '#ff7d9d', 'primary-foreground': '#1d1719', secondary: '#3a1a26', 'secondary-foreground': '#ffa3bf',
    muted: '#251e21', 'muted-foreground': '#a2979c', accent: '#3a1a26', 'accent-foreground': '#ffa3bf',
    border: '#332b2e', input: '#41373b', ring: '#ff7d9d', destructive: '#ff7f76', 'destructive-foreground': '#2a0505',
    warning: '#f0b24d', success: '#4cc38a',
    'pessoa-1': '#ff7d9d', 'pessoa-2': '#86a9ff', 'pessoa-3': '#D47A12', 'pessoa-4': '#2FA593', 'pessoa-5': '#C76BA8', 'pessoa-6': '#7684F2',
    'grafico-1': '#E8578A', 'grafico-2': '#D47A12', 'grafico-3': '#2FA593', 'grafico-4': '#7684F2', 'grafico-5': '#C76BA8', premio: '#FFC857',
  },
};

/* o que cada paleta troca, tirado das linhas data-accent de css/tokens.css (pine, pine-soft, tp-me, tp-me-t, bg, surface, surface2, line, muted, c1…c5) */
type Troca = Partial<Record<'pine' | 'on' | 'soft' | 'softT' | 'bg' | 'surface' | 'surface2' | 'line' | 'muted' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5', string>>;
const TROCAS: Record<Exclude<Paleta, 'rosa'>, Record<Modo, Troca>> = {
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
  if (paleta === 'rosa') return c;
  const t = TROCAS[paleta][modo];
  if (t.pine) Object.assign(c, { primary: t.pine, ring: t.pine, 'pessoa-1': t.pine });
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

/* tipografia (5 tamanhos do PWA mais título de seção e botão), espaços e raios */
export const TIPO = {
  tituloGrande: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.85 },
  titulo: { fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: -0.4 },
  numero: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.5 },
  corpo: { fontSize: 17, lineHeight: 22, fontWeight: '500', letterSpacing: -0.17 },
  botao: { fontSize: 16, lineHeight: 20, fontWeight: '600', letterSpacing: -0.16 },
  detalhe: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  rotulo: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
} as const;

export const ESPACO = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, toque: 44 } as const;
export const RAIO = { sm: 8, md: 12, lg: 18, full: 999 } as const;
