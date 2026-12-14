/* Tokens do design system do Homya: a única fonte das cores do app.
   Todas as cores vêm do brand book da Ticto (pedido do Gus, 21/10): preto, #545454, #9E9E9E e branco na base
   ("New Ticto" escuro até 75% da tela, "Bright Ticto" claro até 25%), e as cores da marca: índigo #501BE3/#5D1AFF,
   magenta #E05BC9, ameixa #4D0F66 e laranja #FF9129. O rosa saiu de vez (Gus, 21/10): lembrava o app antigo.
   Onde a cor da marca não passa no contraste AA sobre o fundo, usamos a mesma cor mais clara (no escuro) ou mais
   fechada (no claro); o teste de tokens confere.
   Regra 60-30-10: 60% fundo, 30% superfícies e texto, 10% a cor de destaque, só no que se toca. primary é o botão
   principal em pílula e a opção escolhida, na cor da paleta (Gus 22/10: o preto no branco deixava o app sem cor).
   Estado (feito, atenção, atrasado) só no texto e sempre com palavra: atenção é o laranja da marca; feito (verde)
   e atrasado (vermelho) são as duas únicas cores de fora do brand book, porque o estado precisa ser reconhecido de cara. */
import { corDaPaleta, coresSeda } from './seda';
import { tam } from '@/tema/escala';

export type Modo = 'claro' | 'escuro';
export type Paleta = 'indigo' | 'verde' | 'rosa' | 'azul' | 'violeta' | 'grafite';
export const PALETA_PADRAO: Paleta = 'indigo';

/* a cor de destaque de cada paleta, no claro e no escuro */
/* as cores de destaque (Gus 01/11): Slate Indigo, Verdigris e Blush Rose. No claro, um tom mais escuro de cada para o texto passar
   4,5:1 sobre o cartão; no escuro, a cor da marca (o rosa um pouco mais claro, pelo mesmo motivo) */
export const PALETAS: { id: Paleta; nome: string; claro: string; escuro: string; marca: string }[] = [
  { id: 'indigo', nome: 'Índigo', claro: '#545CE7', escuro: '#8C93FF', marca: '#545CE7' },
  { id: 'verde', nome: 'Verde', claro: '#1B7668', escuro: '#25A18E', marca: '#25A18E' },
  { id: 'rosa', nome: 'Rosa', claro: '#B33F5F', escuro: '#D0778F', marca: '#C96480' },
  /* mais variações na mesma receita (Gus 01/11, "sem fugir da identidade"): Azul, Violeta e Grafite (o cinza com a família em tons calmos) */
  { id: 'azul', nome: 'Azul', claro: '#0570A5', escuro: '#19AFFE', marca: '#0570A5' },
  { id: 'violeta', nome: 'Violeta', claro: '#874FBD', escuro: '#BE85F9', marca: '#874FBD' },
  { id: 'grafite', nome: 'Grafite', claro: '#656A76', escuro: '#9FA4B2', marca: '#656A76' },
];

export const CORES = [
  'background', 'foreground', 'card', 'card-foreground', 'primary', 'primary-foreground', 'destaque', 'secondary', 'secondary-foreground',
  'muted', 'muted-foreground', 'accent', 'accent-foreground', 'border', 'input', 'ring', 'destructive', 'destructive-foreground',
  'warning', 'success', 'pessoa-1', 'pessoa-2', 'pessoa-3', 'pessoa-4', 'pessoa-5', 'pessoa-6',
  'grafico-1', 'grafico-2', 'grafico-3', 'grafico-4', 'grafico-5', 'premio', 'brilho-1', 'brilho-2', 'brilho-3', 'brilho-4', 'vidro', 'vidro-borda', 'capa', 'capa-texto',
  'nome', 'luz-1', 'luz-2', 'luz-3', 'exemplo',
  'liga-0', 'liga-1', 'liga-2', 'liga-3', 'liga-4', 'liga-5', 'liga-6', 'liga-7', 'liga-8', 'liga-9', 'faceta-luz', 'faceta-sombra',
] as const;
export type Cor = (typeof CORES)[number];
export type Cores = Record<Cor, string>;

/* os degradês da marca, iguais nos dois temas e em todas as paletas: o frio (índigo → magenta) e o quente (magenta → laranja),
   sempre como o sol desfocado do brand book, que some aos poucos, sem borda nenhuma (Sol). brilho-3 é a ameixa da marca,
   o fundo escuro do sol; nunca sozinho na tela */
/* capa: o cartão preto com o sol (sempre preto, como a capa do brand book); vidro: o fundo translúcido do menu e da caixa do Entrar */
/* Suave (Gus, 01/11): os degradês viram tons do lilás (1 → 2) e do pêssego (2 → 4), sem o magenta da Ticto */
/* o brilho de cada modo (AA, Gus 01/11): no claro, escuro o bastante para a letra branca do avatar (4,5:1) e para a barra e o anel
   sobre o cartão (3:1); no escuro, claro o bastante para a letra escura e para o cartão escuro */
const BRILHO_CLARO = { 'brilho-1': '#5862F1', 'brilho-2': '#545CE7', 'brilho-3': '#9351BD', 'brilho-4': '#B5418B' };
const BRILHO_ESCURO = { 'brilho-1': '#9AA3F5', 'brilho-2': '#8C93FF', 'brilho-3': '#C89BEA', 'brilho-4': '#E791C2' };

/* o degradê de cada cor do gráfico, para o que mostra progresso (barras, anéis, gráfico de barras): só os dois da marca,
   o frio (índigo → magenta) e o quente (magenta → laranja), às vezes ao contrário; a ponta é a cor que fica na memória */
export const DEGRADE: Partial<Record<Cor, [Cor, Cor]>> = {
  'grafico-1': ['brilho-1', 'brilho-2'],
  'grafico-2': ['brilho-2', 'brilho-4'],
  'grafico-3': ['brilho-2', 'brilho-1'],
  'grafico-4': ['brilho-3', 'brilho-1'],
};
/* Suave (Gus 01/11, "esse degradê tá muito feio"): anel, barra, fatia e botão do cartão ficam lisos, cada um na sua cor.
   As peças continuam pedindo um par de cores, então o par é a mesma cor duas vezes; DEGRADE fica só como o mapa antigo */
/* as cores do gráfico são vizinhas do lilás (lilás, rosa, azul, violeta), com a mesma força no OKLCH, para harmonizar
   (Gus 01/11, "não está harmonizando"). A cor de cada assunto (Suave, Gus 01/11): só no ícone, no círculo e no número, para a tela ter 2 ou 3 cores sem perder o ar
   limpo, como os ícones do Lóvi. Texto continua preto ou cinza; estado (feito, atrasado) continua no verde e no vermelho */
/* Gus 01/11: nenhuma seção tem cor própria; o ícone e o círculo de todo assunto seguem a cor de destaque que a pessoa escolheu.
   As outras cores da família ficam para o gráfico, o anel e o cartão do hábito */
export const COR_DO_ASSUNTO = {
  tarefa: 'destaque',
  conta: 'destaque',
  mercado: 'destaque',
  compromisso: 'destaque',
  habito: 'destaque',
  casa: 'destaque',
} as const satisfies Record<string, Cor>;
/* as cores que a pessoa escolhe para o cartão do hábito (Gus 01/11): as do gráfico e o verde-água, todas com 3:1 sobre o cartão */
export const CORES_DO_HABITO: { id: Cor; nome: string }[] = [
  { id: 'grafico-1', nome: 'Destaque' },
  { id: 'grafico-2', nome: 'Rosa' },
  { id: 'grafico-3', nome: 'Azul' },
  { id: 'grafico-4', nome: 'Violeta' },
  { id: 'pessoa-5', nome: 'Verde-água' },
];
export const corDoHabito = (v: unknown): Cor | null => CORES_DO_HABITO.find(c => c.id === v)?.id ?? null;
export const degradeDe = (c: Cores, cor: Cor = 'grafico-1'): [string, string] => [c[cor], c[cor]];

/* o botão principal e o + do menu no degradê da marca (Gus 22/10, opção B): a ponta de cada paleta, com o texto que passa no
   contraste; o Grafite fica sem cor, em preto (branco no escuro). O escolhido (segmentado) fica em preto ou branco e as fichas em tom suave */
export const BRILHO_DO_BOTAO: Record<Paleta, { de: [Cor, Cor]; tinta: 'capa-texto' | 'capa' } | null> = {
  /* Suave (Gus, 01/11): o botão principal e o + ficam lisos, na cor de destaque, em todas as paletas */
  indigo: null,
  verde: null,
  rosa: null,
  azul: null,
  violeta: null,
  grafite: null,
};

const BASE: Record<Modo, Cores> = {
  claro: {
    background: '#FEFCFB', foreground: '#14141A', card: '#F5F2F0', 'card-foreground': '#14141A',
    primary: '#545CE7', 'primary-foreground': '#FFFFFF', destaque: '#545CE7', secondary: '#E9EAFD', 'secondary-foreground': '#3D44B8',
    muted: '#EEEAE8', 'muted-foreground': '#5E5E68', accent: '#E9EAFD', 'accent-foreground': '#3D44B8',
    /* input é a borda do que se toca (campo, círculo de marcar, chave desligada): 3:1 sobre o fundo e o cartão; border só separa */
    border: '#ECE8E6', input: '#837F8C', ring: '#545CE7', destructive: '#C9352B', 'destructive-foreground': '#FFFFFF',
    warning: '#A85600', success: '#1B7A47',
    /* gráfico e pessoa: 3:1 sobre o cartão e a trilha (barra, anel, ícone, número grande); texto pequeno não usa estas cores */
    'pessoa-1': '#545CE7', 'pessoa-2': '#B5418B', 'pessoa-3': '#007CCC', 'pessoa-4': '#9351BD', 'pessoa-5': '#00838A', 'pessoa-6': '#62626E',
    'grafico-1': '#545CE7', 'grafico-2': '#B5418B', 'grafico-3': '#007CCC', 'grafico-4': '#9351BD', 'grafico-5': '#777986', premio: '#B5418B',
    ...BRILHO_CLARO,
    vidro: '#FEFCFBF2', 'vidro-borda': '#ECE8E6FF', capa: '#FFFFFF', 'capa-texto': '#14141A',
    nome: '#545CE7', 'luz-1': '#FFEBC4', 'luz-2': '#DDE3FF', 'luz-3': '#FFE0E8',
    /* o exemplo dentro do campo (Gus, 01/11): mais claro que o texto suave, para não parecer preenchido; 3:1 sobre o cartão */
    exemplo: '#86869A',
    /* os brasões das ligas (Gus 01/11: "a cor do nome"): cada liga na cor do metal ou da pedra, lisa; 3:1 sobre o fundo e o cartão,
       as facetas do cristal são faceta-luz e faceta-sombra por cima, com transparência. Iguais em todas as paletas; a Lenda é o índigo da marca */
    'liga-0': '#9A5A2B', 'liga-1': '#6B7480', 'liga-2': '#8C6A00', 'liga-3': '#1B7A52', 'liga-4': '#2F5FD0',
    'liga-5': '#BE2F4C', 'liga-6': '#7F3FBF', 'liga-7': '#17788F', 'liga-8': '#2B2D3A', 'liga-9': '#545CE7', 'faceta-luz': '#FFFFFF', 'faceta-sombra': '#000000',
  },
  escuro: {
    background: '#0A1128', foreground: '#F4F5FA', card: '#141C38', 'card-foreground': '#F4F5FA',
    primary: '#8C93FF', 'primary-foreground': '#0A1128', destaque: '#8C93FF', secondary: '#23254A', 'secondary-foreground': '#C3C7FF',
    muted: '#1B2445', 'muted-foreground': '#A3A8BE', accent: '#23254A', 'accent-foreground': '#C3C7FF',
    border: '#212A4A', input: '#66729A', ring: '#8C93FF', destructive: '#FF7B72', 'destructive-foreground': '#2A0505',
    warning: '#FFB340', success: '#4FD38A',
    'pessoa-1': '#8C93FF', 'pessoa-2': '#E791C2', 'pessoa-3': '#62BBF5', 'pessoa-4': '#C89BEA', 'pessoa-5': '#5CC4C4', 'pessoa-6': '#9A9AA8',
    'grafico-1': '#8C93FF', 'grafico-2': '#E791C2', 'grafico-3': '#62BBF5', 'grafico-4': '#C89BEA', 'grafico-5': '#6E717E', premio: '#E791C2',
    ...BRILHO_ESCURO,
    vidro: '#0A1128F2', 'vidro-borda': '#212A4AFF', capa: '#16203F', 'capa-texto': '#F4F5FA',
    nome: '#8C93D9', 'luz-1': '#1E2D5C', 'luz-2': '#24306E', 'luz-3': '#2E2756', exemplo: '#7A7F98',
    'liga-0': '#D49A6A', 'liga-1': '#B8C2CC', 'liga-2': '#E3C24F', 'liga-3': '#4FC79A', 'liga-4': '#7FA6FF',
    'liga-5': '#F27C93', 'liga-6': '#C08CF0', 'liga-7': '#6FD3EE', 'liga-8': '#A2A4B8', 'liga-9': '#8C93FF', 'faceta-luz': '#FFFFFF', 'faceta-sombra': '#000000',
  },
};

/* a família de cada paleta (Gus 01/11, "o azul está perfeito, muito harmonioso"): o Verde e o Rosa repetem a receita do Índigo.
   As três cores do gráfico são vizinhas da cor de destaque no OKLCH, com a mesma força entre si (3:1 sobre o fundo, o cartão e a
   trilha), e a conta continua azul em todas; a luz do alto é o mesmo creme no meio, com a cor de destaque de um lado e a vizinha do outro.
   Verde: lavanda, azul e ciano. Rosa: ameixa, azul-lavanda e framboesa. Azul: lavanda, ciano e índigo. Violeta: rosa, azul e índigo.
   Grafite: rosa, azul e lavanda em tons calmos. As cores de estado não entram aqui */
type Familia = { g: [string, string, string]; luz: [string, string, string] };
const FAMILIAS: Record<Exclude<Paleta, 'indigo'>, Record<Modo, Familia>> = {
  verde: {
    claro: { g: ['#7974C5', '#3786C3', '#0F8C99'], luz: ['#FFEBC4', '#C8F2E9', '#CEEBFE'] },
    escuro: { g: ['#9D99ED', '#5EACEB', '#19B9CA'], luz: ['#043C36', '#003C4D', '#133155'] },
  },
  rosa: {
    claro: { g: ['#9C63C2', '#6277D9', '#B9579C'], luz: ['#FEE8D7', '#FEDEE4', '#ECE0FC'] },
    escuro: { g: ['#BC8FDD', '#8A9FF0', '#D686BC'], luz: ['#4E1C32', '#492352', '#312755'] },
  },
  azul: {
    claro: { g: ['#9070C6', '#158B96', '#637BCF'], luz: ['#FFEBC4', '#CFEBFF', '#EBE3FE'] },
    escuro: { g: ['#AA8DDE', '#20B2C0', '#819AE9'], luz: ['#03344F', '#243163', '#372552'] },
  },
  violeta: {
    claro: { g: ['#B96195', '#2B85C7', '#6B79CE'], luz: ['#FFEBC4', '#ECE0FC', '#FDDEEE'] },
    escuro: { g: ['#D37FAF', '#58A5E4', '#8998E9'], luz: ['#3A2450', '#292F63', '#4B1D39'] },
  },
  grafite: {
    claro: { g: ['#A76F89', '#5584AC', '#8976AB'], luz: ['#F5EEE0', '#E2E6F1', '#F0E4E9'] },
    escuro: { g: ['#C58AA5', '#74A4CD', '#A693C9'], luz: ['#2C303B', '#383243', '#382C32'] },
  },
};
/* o nome das cores do cartão do hábito em cada paleta (a mesma posição muda de cor) */
export const NOMES_DO_HABITO: Record<Paleta, Partial<Record<Cor, string>>> = {
  indigo: {},
  verde: { 'grafico-2': 'Lavanda', 'grafico-3': 'Azul', 'grafico-4': 'Ciano' },
  rosa: { 'grafico-2': 'Ameixa', 'grafico-3': 'Azul', 'grafico-4': 'Framboesa' },
  azul: { 'grafico-2': 'Lavanda', 'grafico-3': 'Ciano', 'grafico-4': 'Índigo' },
  violeta: { 'grafico-2': 'Rosa', 'grafico-3': 'Azul', 'grafico-4': 'Índigo' },
  grafite: { 'grafico-2': 'Rosa', 'grafico-3': 'Azul', 'grafico-4': 'Lavanda' },
};

/* o que cada paleta troca: a cor de destaque e o fundo suave dela (seleção, etiqueta), com o texto que vai por cima */
type Troca = { suave: string; sobreSuave: string };
const TROCAS: Record<Exclude<Paleta, 'indigo'>, Record<Modo, Troca>> = {
  verde: { claro: { suave: '#E2F2EF', sobreSuave: '#145A50' }, escuro: { suave: '#0E2B33', sobreSuave: '#7FD6C7' } },
  rosa: { claro: { suave: '#F8E6EB', sobreSuave: '#8E3049' }, escuro: { suave: '#2B1A33', sobreSuave: '#F0B3C3' } },
  azul: { claro: { suave: '#D9EFFF', sobreSuave: '#065B87' }, escuro: { suave: '#022A41', sobreSuave: '#80C7F8' } },
  violeta: { claro: { suave: '#F0E6FF', sobreSuave: '#6C329F' }, escuro: { suave: '#2D1E3E', sobreSuave: '#CDAEF2' } },
  grafite: { claro: { suave: '#E9EBF1', sobreSuave: '#515561' }, escuro: { suave: '#23262E', sobreSuave: '#B8BDCB' } },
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
    escuro: { success: '#6FB1FF', destructive: '#E05BC9', 'destructive-foreground': '#000000' },
  },
  by: {
    claro: { success: '#0F7A6A', warning: '#5F4BB6' },
    escuro: { success: '#4FD1BD', warning: '#B6A6FF' },
  },
};

/* um tema só (Gus 01/11): os temas de cor (Pôr do sol e Noite calma) saíram; a pessoa troca só a cor de destaque (PALETAS),
   que vai nos botões, nos ícones e no que se toca. As cores de estado (feito, atenção, atrasado) ficam fixas em todas as paletas */
export function coresDe(modo: Modo, paleta: Paleta, cvd: Daltonismo = 'off'): Cores {
  const c = { ...BASE[modo] };
  if (cvd !== 'off') Object.assign(c, CVD[cvd]?.[modo]);
  const p = PALETAS.find(x => x.id === paleta);
  if (!p || paleta === 'indigo') return comPonte(c, modo, paleta, cvd);
  const t = TROCAS[paleta][modo];
  /* a cor de destaque vale em tudo o que era do índigo: botão, + do menu, aba aberta, ícone e círculo das tarefas, o primeiro
     cartão, a primeira cor do gráfico, o anel e a foto sem imagem */
  const d = p[modo];
  const [g2, g3, g4] = FAMILIAS[paleta][modo].g,
    [l1, l2, l3] = FAMILIAS[paleta][modo].luz;
  Object.assign(c, {
    primary: d, destaque: d, ring: d, 'pessoa-1': d, nome: d, 'grafico-1': d, 'brilho-1': d, 'brilho-2': d,
    'grafico-2': g2, 'grafico-3': g3, 'grafico-4': g4, 'pessoa-2': g2, 'pessoa-3': g3, 'pessoa-4': g4, premio: g2, 'brilho-3': g4, 'brilho-4': g2,
    'luz-1': l1, 'luz-2': l2, 'luz-3': l3,
    secondary: t.suave, accent: t.suave, 'secondary-foreground': t.sobreSuave, 'accent-foreground': t.sobreSuave,
  });
  return comPonte(c, modo, paleta, cvd);
}

/* a ponte para a Homya Seda (Gus, 04/12/2026, lote 1: "a cor de fundo e o design ainda é do tema antigo"): as telas que ainda usam as
   classes do Suave ganham a base da Seda de uma vez, o fundo quase preto (ou quase branco), os cartões neutros, o botão invertido e
   as cores de estado da Seda, sem o azul-marinho. A cor de destaque vira o acento da cor da casa (ícones e links); o gráfico, as
   pessoas e as ligas seguem como estavam. Cada tela ainda passa para as peças da Seda, uma a uma, com prints */
const PONTE: Record<Modo, Partial<Cores>> = {
  escuro: {
    background: '#050607', foreground: '#ECECEC', card: '#141414', 'card-foreground': '#ECECEC',
    primary: '#ECECEC', 'primary-foreground': '#0D0D0D', secondary: '#1E1E1E', 'secondary-foreground': '#ECECEC',
    muted: '#1E1E1E', 'muted-foreground': '#A8A8A8', accent: '#1E1E1E', 'accent-foreground': '#ECECEC',
    border: '#242424', input: '#6E6E6E', success: '#4CC38A', warning: '#F2B154', destructive: '#FF7A7A',
    vidro: '#050607F2', 'vidro-borda': '#242424FF', capa: '#1E1E1E', 'capa-texto': '#ECECEC', exemplo: '#7C7C7C',
    'luz-1': '#050607', 'luz-2': '#050607', 'luz-3': '#050607',
  },
  claro: {
    background: '#F7F8F8', foreground: '#0D0D0D', card: '#FFFFFF', 'card-foreground': '#0D0D0D',
    primary: '#0D0D0D', 'primary-foreground': '#FFFFFF', secondary: '#F0F0F2', 'secondary-foreground': '#0D0D0D',
    muted: '#F0F0F2', 'muted-foreground': '#5D5D5D', accent: '#F0F0F2', 'accent-foreground': '#0D0D0D',
    border: '#E6E6E9', input: '#86868C', success: '#087450', warning: '#9A5B00', destructive: '#C62828',
    vidro: '#F7F8F8F2', 'vidro-borda': '#E6E6E9FF', capa: '#FFFFFF', 'capa-texto': '#0D0D0D', exemplo: '#86868C',
    'luz-1': '#F7F8F8', 'luz-2': '#F7F8F8', 'luz-3': '#F7F8F8',
  },
};
function comPonte(c: Cores, modo: Modo, paleta: Paleta, cvd: Daltonismo): Cores {
  const acento = coresSeda(modo, corDaPaleta(paleta)).marca;
  /* as cores para daltonismo valem por cima das de estado da Seda */
  return { ...c, ...PONTE[modo], ...(cvd !== 'off' ? CVD[cvd]?.[modo] : {}), destaque: acento, ring: acento, nome: acento };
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
/* o rótulo de todo cartão principal: maiúsculas pequenas, cinza (pente fino de UX, Gus 13/12/2026: "FALTA PAGAR EM DEZEMBRO").
   Só no cartão; título de seção fica em letra normal. */
export const ROTULO_DO_CARTAO = { fontSize: tam(12), lineHeight: tam(16), letterSpacing: tam(1.4), fontFamily: FONTE.media, textTransform: 'uppercase' } as const;
/* o número grande de todo cartão principal das 5 abas (peças iguais, Gus 14/12/2026, DEC-M-186): um molde só, rótulo, número grande,
   barra e uma linha. A peça NumeroDoCartao (components/ui) junta o número e a palavra pequena ao lado ("3 de 6 feitas"). */
export const NUMERO_DO_CARTAO = { fontSize: tam(38), lineHeight: tam(46), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'] } as const;
export const TIPO = {
  tituloGrande: { fontSize: tam(34), lineHeight: tam(40), fontFamily: FONTE.leve, letterSpacing: -tam(1.4) },
  chamada: { fontSize: tam(30), lineHeight: tam(34), fontFamily: FONTE.leve, letterSpacing: -tam(1) },
  titulo: { fontSize: tam(20), lineHeight: tam(25), fontFamily: FONTE.semi, letterSpacing: -tam(0.4) },
  numero: { fontSize: tam(28), lineHeight: tam(34), fontFamily: FONTE.regular, letterSpacing: -tam(0.8) },
  corpo: { fontSize: tam(17), lineHeight: tam(22), fontFamily: FONTE.regular, letterSpacing: -tam(0.1) },
  botao: { fontSize: tam(16), lineHeight: tam(20), fontFamily: FONTE.semi },
  detalhe: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  rotulo: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.media, letterSpacing: tam(1) },
} as const;

export const ESPACO = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, toque: 44 } as const;
export const RAIO = { sm: 9, md: 14, lg: 18, xl: 22, full: 999 } as const;
