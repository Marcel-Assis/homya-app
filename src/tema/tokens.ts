/* Tokens do design system do Homya: a única fonte das cores do app.
   Todas as cores vêm do brand book da Ticto (pedido do Gus, 21/10): preto, #545454, #9E9E9E e branco na base
   ("New Ticto" escuro até 75% da tela, "Bright Ticto" claro até 25%), e as cores da marca: índigo #501BE3/#5D1AFF,
   magenta #D939BD, ameixa #4D0F66 e laranja #FF9129. O rosa saiu de vez (Gus, 21/10): lembrava o app antigo.
   Onde a cor da marca não passa no contraste AA sobre o fundo, usamos a mesma cor mais clara (no escuro) ou mais
   fechada (no claro); o teste de tokens confere.
   Regra 60-30-10: 60% fundo, 30% superfícies e texto, 10% a cor de destaque, só no que se toca. primary é o botão
   principal em pílula e a opção escolhida, na cor da paleta (Gus 22/10: o preto no branco deixava o app sem cor).
   Estado (feito, atenção, atrasado) só no texto e sempre com palavra: atenção é o laranja da marca; feito (verde)
   e atrasado (vermelho) são as duas únicas cores de fora do brand book, porque o estado precisa ser reconhecido de cara. */

export type Modo = 'claro' | 'escuro';
export type Paleta = 'indigo' | 'magenta' | 'laranja' | 'ameixa' | 'grafite';
export const PALETA_PADRAO: Paleta = 'indigo';

/* a cor de destaque de cada paleta, no claro e no escuro */
export const PALETAS: { id: Paleta; nome: string; claro: string; escuro: string }[] = [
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
  'grafico-1', 'grafico-2', 'grafico-3', 'grafico-4', 'grafico-5', 'premio', 'brilho-1', 'brilho-2', 'brilho-3', 'brilho-4', 'vidro', 'vidro-borda', 'capa', 'capa-texto', 'exemplo',
] as const;
export type Cor = (typeof CORES)[number];
export type Cores = Record<Cor, string>;

/* os degradês da marca, iguais nos dois temas e em todas as paletas: o frio (índigo → magenta) e o quente (magenta → laranja),
   sempre como o sol desfocado do brand book, que some aos poucos, sem borda nenhuma (Sol). brilho-3 é a ameixa da marca,
   o fundo escuro do sol; nunca sozinho na tela */
/* capa: o cartão preto com o sol (sempre preto, como a capa do brand book); vidro: o fundo translúcido do menu e da caixa do Entrar */
const BRILHO = { 'brilho-1': '#5D1AFF', 'brilho-2': '#D939BD', 'brilho-3': '#4D0F66', 'brilho-4': '#FF9129' };

/* o degradê de cada cor do gráfico, para o que mostra progresso (barras, anéis, gráfico de barras): só os dois da marca,
   o frio (índigo → magenta) e o quente (magenta → laranja), às vezes ao contrário; a ponta é a cor que fica na memória */
export const DEGRADE: Partial<Record<Cor, [Cor, Cor]>> = {
  'grafico-1': ['brilho-1', 'brilho-2'],
  'grafico-2': ['brilho-2', 'brilho-4'],
  'grafico-3': ['brilho-2', 'brilho-1'],
  'grafico-4': ['brilho-3', 'brilho-1'],
};
export const degradeDe = (c: Cores, cor: Cor = 'grafico-1'): [string, string] => {
  const d = DEGRADE[cor];
  return d ? [c[d[0]], c[d[1]]] : [c[cor], c[cor]];
};

/* o botão principal e o + do menu no degradê da marca (Gus 22/10, opção B): a ponta de cada paleta, com o texto que passa no
   contraste; o Grafite fica sem cor, em preto (branco no escuro). O escolhido (segmentado) fica em preto ou branco e as fichas em tom suave */
export const BRILHO_DO_BOTAO: Record<Paleta, { de: [Cor, Cor]; tinta: 'capa-texto' | 'capa' } | null> = {
  indigo: { de: ['brilho-1', 'brilho-2'], tinta: 'capa-texto' },
  magenta: { de: ['brilho-2', 'brilho-1'], tinta: 'capa-texto' },
  laranja: { de: ['brilho-2', 'brilho-4'], tinta: 'capa' },
  ameixa: { de: ['brilho-3', 'brilho-1'], tinta: 'capa-texto' },
  grafite: null,
};

const BASE: Record<Modo, Cores> = {
  claro: {
    background: '#FAFAF8', foreground: '#000000', card: '#FFFFFF', 'card-foreground': '#000000',
    primary: '#501BE3', 'primary-foreground': '#FFFFFF', destaque: '#501BE3', secondary: '#EDE8FD', 'secondary-foreground': '#3D12B8',
    muted: '#F0F0EE', 'muted-foreground': '#545454', accent: '#EDE8FD', 'accent-foreground': '#3D12B8',
    border: '#E4E4E2', input: '#C9C9C7', ring: '#501BE3', destructive: '#C4302B', 'destructive-foreground': '#FFFFFF',
    warning: '#A85400', success: '#187A50',
    'pessoa-1': '#501BE3', 'pessoa-2': '#A85400', 'pessoa-3': '#A8248F', 'pessoa-4': '#4D0F66', 'pessoa-5': '#545454', 'pessoa-6': '#000000',
    'grafico-1': '#501BE3', 'grafico-2': '#FF9129', 'grafico-3': '#D939BD', 'grafico-4': '#4D0F66', 'grafico-5': '#9E9E9E', premio: '#FF9129',
    ...BRILHO,
    vidro: '#FFFFFFeb', 'vidro-borda': '#00000014', capa: '#000000', 'capa-texto': '#FFFFFF',
    /* o exemplo dentro do campo (Gus, 01/11): mais claro que o texto suave, para não parecer preenchido; 3:1 sobre o cartão */
    exemplo: '#8A8A88',
  },
  escuro: {
    background: '#000000', foreground: '#FFFFFF', card: '#0E0E0F', 'card-foreground': '#FFFFFF',
    primary: '#9A80FF', 'primary-foreground': '#000000', destaque: '#9A80FF', secondary: '#1A1433', 'secondary-foreground': '#B9A8FF',
    muted: '#161617', 'muted-foreground': '#9E9E9E', accent: '#1A1433', 'accent-foreground': '#B9A8FF',
    border: '#262628', input: '#3A3A3C', ring: '#9A80FF', destructive: '#FF7F76', 'destructive-foreground': '#2A0505',
    warning: '#FF9129', success: '#4CD39A',
    'pessoa-1': '#9A80FF', 'pessoa-2': '#FF9129', 'pessoa-3': '#D939BD', 'pessoa-4': '#C98BE6', 'pessoa-5': '#9E9E9E', 'pessoa-6': '#FFFFFF',
    'grafico-1': '#9A80FF', 'grafico-2': '#FF9129', 'grafico-3': '#D939BD', 'grafico-4': '#C98BE6', 'grafico-5': '#9E9E9E', premio: '#FF9129',
    ...BRILHO,
    vidro: '#0C0C0Ee6', 'vidro-borda': '#FFFFFF29', capa: '#000000', 'capa-texto': '#FFFFFF',
    exemplo: '#707072',
  },
};

/* o que cada paleta troca: a cor de destaque e o fundo suave dela (seleção, etiqueta), com o texto que vai por cima */
type Troca = { suave: string; sobreSuave: string };
const TROCAS: Record<Exclude<Paleta, 'indigo'>, Record<Modo, Troca>> = {
  magenta: { claro: { suave: '#F9E6F5', sobreSuave: '#86196F' }, escuro: { suave: '#2A1027', sobreSuave: '#EE8FDB' } },
  laranja: { claro: { suave: '#FFF0E0', sobreSuave: '#8A4500' }, escuro: { suave: '#2B1A0A', sobreSuave: '#FFB46B' } },
  ameixa: { claro: { suave: '#F1E7F5', sobreSuave: '#4D0F66' }, escuro: { suave: '#22132B', sobreSuave: '#DDB3F0' } },
  grafite: { claro: { suave: '#EDEDEB', sobreSuave: '#3A3A3A' }, escuro: { suave: '#232325', sobreSuave: '#E4E4E4' } },
};

/* daltonismo (data-cvd do PWA): troca só as cores de estado, que são as que se confundem. Com dificuldade no vermelho e no
   verde, feito fica azul e atrasado fica magenta (o da marca); com dificuldade no azul e no amarelo, atenção fica roxo e
   feito fica verde-azulado. O estado continua com a palavra junto (feito, vence hoje, venceu) */
export type Daltonismo = 'off' | 'rg' | 'by';
export const DALTONISMO: { id: Daltonismo; nome: string; nota: string }[] = [
  { id: 'off', nome: 'Cores normais', nota: 'Como o app vem.' },
  { id: 'rg', nome: 'Dificuldade com vermelho e verde', nota: 'Feito fica azul e atrasado fica magenta.' },
  { id: 'by', nome: 'Dificuldade com azul e amarelo', nota: 'Atenção fica roxo e feito fica verde-azulado.' },
];
type Estado = Partial<Record<'success' | 'warning' | 'destructive' | 'destructive-foreground', string>>;
const CVD: Record<Exclude<Daltonismo, 'off'>, Record<Modo, Estado>> = {
  rg: {
    claro: { success: '#0B62C4', destructive: '#A8248F' },
    escuro: { success: '#6FB1FF', destructive: '#D939BD', 'destructive-foreground': '#000000' },
  },
  by: {
    claro: { success: '#0F7A6A', warning: '#5F4BB6' },
    escuro: { success: '#4FD1BD', warning: '#B6A6FF' },
  },
};

/* os temas de cor (Seu perfil › Aparência › Cores, Gus 26/10): todos com a mesma estrutura do Homya, só trocam as 4 cores do brilho.
   1 é o início (a cor que se toca), 2 o meio, 3 o fundo escuro e 4 a ponta quente; os degradês saem delas pelos mesmos papéis
   de DEGRADE (principal 1 → 2, quente 2 → 4, 2 → 1 e 3 → 1), então barra, anel, rosca, sol, menu e botão mudam juntos.
   O Homya é o padrão (o brand book da Ticto); os outros dois têm cores próprias e ficam no Plus quando plus é true.
   Cada um traz a cor de destaque (AA sobre o fundo), o fundo suave dela, as cores do gráfico nos dois modos e a tinta do botão. */
export type TemaCor = 'homya' | 'brasa' | 'oceano';
export const TEMA_COR_PADRAO: TemaCor = 'homya';
type CoresDoTema = { destaque: string; suave: string; sobreSuave: string; graficos: [string, string, string, string] };
export const TEMAS_COR: {
  id: TemaCor;
  nome: string;
  plus: boolean;
  brilho: [string, string, string, string];
  tinta: 'capa-texto' | 'capa';
  claro?: CoresDoTema;
  escuro?: CoresDoTema;
}[] = [
  { id: 'homya', nome: 'Homya', plus: false, brilho: [BRILHO['brilho-1'], BRILHO['brilho-2'], BRILHO['brilho-3'], BRILHO['brilho-4']], tinta: 'capa-texto' },
  {
    /* Pôr do sol (Gus 31/10, inspirado no Instagram; era a Brasa, o id fica para quem já escolheu): laranja, framboesa e dourado,
       com o roxo no fundo; três cores que se alternam nos cartões, para não cansar */
    id: 'brasa',
    nome: 'Pôr do sol',
    plus: true,
    brilho: ['#F77737', '#E1306C', '#3D1A6E', '#FCAF45'],
    tinta: 'capa',
    claro: { destaque: '#B4235A', suave: '#FCE8EF', sobreSuave: '#8E1B47', graficos: ['#F77737', '#C13584', '#E1306C', '#3D1A6E'] },
    escuro: { destaque: '#FF7AA2', suave: '#2B0F1C', sobreSuave: '#FFB3C9', graficos: ['#FF8A4C', '#FF6F9C', '#FCAF45', '#A98BE0'] },
  },
  {
    /* Noite calma (Gus 31/10, inspirado no Calm; era o Oceano, o id fica para quem já escolheu): azul, azul-céu e lavanda,
       com o marinho no fundo; sem o verde-água, que lembrava o verde de feito */
    id: 'oceano',
    nome: 'Noite calma',
    plus: true,
    brilho: ['#3366E0', '#5BC0EB', '#1B2559', '#A594F9'],
    tinta: 'capa-texto',
    claro: { destaque: '#2F5FD6', suave: '#E8EEFC', sobreSuave: '#1E46B0', graficos: ['#3366E0', '#8B78F0', '#2A9FD0', '#1B2559'] },
    escuro: { destaque: '#7FA6FF', suave: '#0E1630', sobreSuave: '#B3C8FF', graficos: ['#7FA6FF', '#A594F9', '#5BC0EB', '#8C93D6'] },
  },
];
export const FRASE_TEMA_COR = 'Pôr do sol e Noite calma ficam no Homya Plus. O Homya é de todo mundo.';
export const temaCorDe = (id: string | null | undefined) => TEMAS_COR.find(t => t.id === id) ?? TEMAS_COR[0];

export function coresDe(modo: Modo, paleta: Paleta, cvd: Daltonismo = 'off', temaCor: TemaCor = TEMA_COR_PADRAO): Cores {
  const c = { ...BASE[modo] };
  if (cvd !== 'off') Object.assign(c, CVD[cvd]?.[modo]);
  const tc = temaCorDe(temaCor),
    d = tc[modo];
  if (d) {
    const [b1, b2, b3, b4] = tc.brilho,
      [g1, g2, g3, g4] = d.graficos;
    Object.assign(c, {
      'brilho-1': b1, 'brilho-2': b2, 'brilho-3': b3, 'brilho-4': b4,
      'grafico-1': g1, 'grafico-2': g2, 'grafico-3': g3, 'grafico-4': g4, premio: g2,
      primary: d.destaque, destaque: d.destaque, ring: d.destaque, 'pessoa-1': d.destaque,
      secondary: d.suave, accent: d.suave, 'secondary-foreground': d.sobreSuave, 'accent-foreground': d.sobreSuave,
    });
    return c;
  }
  const p = PALETAS.find(x => x.id === paleta);
  if (!p || paleta === 'indigo') return c;
  const t = TROCAS[paleta][modo];
  Object.assign(c, {
    primary: p[modo], destaque: p[modo], ring: p[modo], 'pessoa-1': p[modo],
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
