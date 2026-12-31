/* Homya Seda: a identidade visual nova (Gus, 04/12/2026, DEC-M-020). Telas escuras e calmas, cartões de vidro sobre uma luz difusa que
   aparece quase sem querer, e cor só onde ela diz alguma coisa (status, categoria, morador). O guia completo é o design system
   "Homya Seda" (https://claude.ai/artifact/5KguJ1Af3G3fhkGKGbCmTd); este arquivo é a fonte das cores dela no app, como o tokens.ts é a do Suave.
   As telas passam para cá uma a uma, sempre com prints e o ok do Gus ou do Marcel; enquanto isso, o Suave (tokens.ts) segue valendo nas outras.
   Regras: o botão é invertido (acao), nunca verde; a cor da casa (acento) pinta só a luz do fundo e o ponto do "homya."; texto 4,5:1 sobre
   o fundo, o cartão sólido e o vidro nos dois temas (o teste __tests__/seda.test.ts confere cada par). */

import { tam } from './escala';
import type { Paleta } from './tokens';

export type ModoSeda = 'escuro' | 'claro';
export type CorDaCasa = 'verde' | 'azul' | 'ambar' | 'ametista';
export const COR_DA_CASA_PADRAO: CorDaCasa = 'verde';
/* o desenho do fundo: o papel de parede Vidro na cor da casa (Gus, 13/12/2026, DEC-M-176, no lugar da Curva e da Dobra) ou a Luz de sempre.
   O Vidro é uma imagem pronta (assets/images/fundos, src/tema/papeis.ts) com uma versão escura e uma clara (DEC-M-195) */
export type FundoSeda = 'luz' | 'vidro';
export const FUNDO_SEDA_PADRAO: FundoSeda = 'vidro';
export const FUNDOS_SEDA: { id: FundoSeda; nome: string }[] = [
  { id: 'vidro', nome: 'Vidro' },
  { id: 'luz', nome: 'Luz' },
];
/* a versão da escolha do fundo guardada no aparelho: abaixo dela, a pessoa passa uma vez para o Vidro (DEC-M-176), porque a Luz era
   gravada mesmo sem ninguém escolher; depois disso, o que ela escolher fica */
export const VERSAO_DO_FUNDO = 2;
/* o tema escuro é o padrão da Seda (Gus, 04/12) */
export const MODO_SEDA_PADRAO: ModoSeda = 'escuro';

export const CORES_SEDA = [
  'fundo', 'superficie', 'superficie-2', 'vidro', 'vidro-menu', 'borda', 'brilho', 'linha',
  'texto', 'texto-suave', 'acao', 'acao-texto', 'marca',
  'ok', 'ok-fundo', 'alerta', 'alerta-fundo', 'erro', 'erro-fundo', 'barra',
  'cat-casa', 'cat-limpeza', 'cat-compras', 'cat-servicos',
  /* as famílias de gasto que não cabiam nas quatro (Gus 06/12/2026: cada categoria com a cor dela, igual em "Para onde foi" e na faixa) */
  'cat-transporte', 'cat-saude', 'cat-lazer', 'cat-outros',
  'morador-1', 'morador-1-texto', 'morador-2', 'morador-2-texto',
  /* os tons do anel de luz do avatar, pelo nível (DEC-M-027); o quarto tom é a marca (a cor da casa) */
  'anel-cobre', 'anel-prata', 'anel-ouro',
  /* as cores do anel que a pessoa escolhe desde o começo (Gus 04/12/2026, prints v42); a Aurora mistura verde, azul e ametista */
  'anel-verde', 'anel-azul', 'anel-ametista', 'anel-ambar', 'anel-rosa', 'anel-vermelho', 'anel-ciano', 'anel-lima', 'anel-branco',
  /* o contorno fino do campo da IA (Gus 06/12/2026, "neon bem sutil, como o do Gemini"): azul, violeta e rosa em degradê */
  'neon-1', 'neon-2', 'neon-3',
  /* as cores da Mya, a IA do Homya (Gus 10/12/2026, 04:21Z, opção A: "mais harmonioso" com o tema): três tons da cor da casa
     (CORES_DA_CASA[].mya; aqui, os do verde), em degradê só na Mya e no campo da IA; no claro, mais fortes. Guia: docs/product/padroes/mya.md */
  'mya-1', 'mya-2', 'mya-3',
  /* o véu que escurece a tela atrás de uma folha que sobe de baixo (FolhaSeda, GuiaSeda) */
  'veu',
] as const;
export type CorSeda = (typeof CORES_SEDA)[number];
export type CoresSeda = Record<CorSeda, string>;

/* vidro, borda, brilho e linha são translúcidos (#rrggbbaa); o vidro pede desfoque (DESFOQUE) e, sem ele, o cartão usa superficie */
const BASE: Record<ModoSeda, CoresSeda> = {
  escuro: {
    fundo: '#050607', superficie: '#1E1E1E', 'superficie-2': '#2A2A2A', vidro: '#1414149E', 'vidro-menu': '#1E1E1EB8',
    borda: '#FFFFFF14', brilho: '#FFFFFF12', linha: '#FFFFFF12',
    texto: '#ECECEC', 'texto-suave': '#A8A8A8', acao: '#ECECEC', 'acao-texto': '#0D0D0D', marca: '#4CC38A',
    ok: '#4CC38A', 'ok-fundo': '#1D3529', alerta: '#F2B154', 'alerta-fundo': '#3A2D1C', erro: '#FF7A7A', 'erro-fundo': '#432424', barra: '#2E2E2E',
    'cat-casa': '#4CC38A', 'cat-limpeza': '#B79CFF', 'cat-compras': '#7AAEFF', 'cat-servicos': '#F0A35E',
    'cat-transporte': '#5ED3E0', 'cat-saude': '#FF8FB8', 'cat-lazer': '#B8E05E', 'cat-outros': '#8E8E8E',
    'morador-1': '#24364F', 'morador-1-texto': '#A9CBFF', 'morador-2': '#3A2847', 'morador-2-texto': '#E0B8FF',
    'anel-cobre': '#B07A4E', 'anel-prata': '#9AA3AD', 'anel-ouro': '#C9A44A',
    'anel-verde': '#4CC38A', 'anel-azul': '#7AAEFF', 'anel-ametista': '#B79CFF', 'anel-ambar': '#F0A35E', 'anel-rosa': '#FF8FB8',
    'anel-vermelho': '#FF7A7A', 'anel-ciano': '#5ED3E0', 'anel-lima': '#B8E05E', 'anel-branco': '#ECECEC',
    'neon-1': '#5B8CFF', 'neon-2': '#A77BFF', 'neon-3': '#FF7EB3',
    'mya-1': '#4CC38A', 'mya-2': '#36B9C9', 'mya-3': '#8FE3B5',
    veu: '#00000099',
  },
  claro: {
    fundo: '#F7F8F8', superficie: '#FFFFFF', 'superficie-2': '#F0F0F2', vidro: '#FFFFFFB3', 'vidro-menu': '#FFFFFFC7',
    borda: '#0000000F', brilho: '#FFFFFFFF', linha: '#00000012',
    texto: '#0D0D0D', 'texto-suave': '#5D5D5D', acao: '#0D0D0D', 'acao-texto': '#FFFFFF', marca: '#087450',
    ok: '#087450', 'ok-fundo': '#E3F4EC', alerta: '#9A5B00', 'alerta-fundo': '#FDF0DC', erro: '#C62828', 'erro-fundo': '#FCE6E6', barra: '#E6E6E9',
    'cat-casa': '#0A7F5A', 'cat-limpeza': '#7A4FD1', 'cat-compras': '#2F6FDB', 'cat-servicos': '#B4570B',
    'cat-transporte': '#0F7A86', 'cat-saude': '#B8306A', 'cat-lazer': '#557A0F', 'cat-outros': '#6E6E73',
    'morador-1': '#DCEBFF', 'morador-1-texto': '#1D4F9E', 'morador-2': '#F6E3FF', 'morador-2-texto': '#6B2D8F',
    'anel-cobre': '#9A5E32', 'anel-prata': '#6B7580', 'anel-ouro': '#8E6F12',
    'anel-verde': '#087450', 'anel-azul': '#2A62C9', 'anel-ametista': '#7A4FD1', 'anel-ambar': '#A64F0A', 'anel-rosa': '#B8306A',
    'anel-vermelho': '#C62828', 'anel-ciano': '#0F7A86', 'anel-lima': '#557A0F', 'anel-branco': '#3A3A40',
    'neon-1': '#3D6FE0', 'neon-2': '#8A5CE0', 'neon-3': '#D6578F',
    'mya-1': '#087450', 'mya-2': '#0F7A86', 'mya-3': '#1F7A55',
    veu: '#00000066',
  },
};

/* O estilo da tela (Gus, 25/12/2026, DEC-M-243): o Seda (vidro, luz e a cor da casa) ou o Caderno, o mesmo padrão minimalista do Nivo
   (pranchas em project-files/tema-caderno): quase só texto, sem cartão, contorno nem sombra, fundo de papel e um destaque só, o
   marca-texto lima. As 4 cores da casa e o fundo Vidro são do Seda: no Caderno ficam guardados e voltam quando a pessoa escolhe o Seda. */
export type EstiloVisual = 'seda' | 'caderno';
export const ESTILO_PADRAO: EstiloVisual = 'seda';
export const ESTILOS: { id: EstiloVisual; nome: string; descricao: string }[] = [
  { id: 'caderno', nome: 'Caderno', descricao: 'Quase só texto, papel e marca-texto' },
  { id: 'seda', nome: 'Seda', descricao: 'Vidro, luz e a cor da casa' },
];
/* o marca-texto do Caderno: a faixa atrás da palavra no claro (de 60% a 96% da altura) e a cor da palavra no escuro */
export const LIMA = '#D7FF3C';
/* as medidas do Caderno (fonte/min.css do Nivo): o círculo de marcar cheio e suave de 44 px, com um anel fino que dá 3:1 sobre o papel
   (o círculo sozinho dava 1,2:1), o ponto de 8 px de onde a linha vem e os títulos na Bricolage Grotesque */
export const CADERNO = {
  circulo: { escuro: '#24231F', claro: '#E4E1D8' },
  anel: { escuro: '#6E6B62', claro: '#8C887D' },
  tamanhoDoCirculo: 44,
  ponto: 8,
  fonteTitulo: 'BricolageGrotesque_700Bold',
  fonteFrase: 'BricolageGrotesque_600SemiBold',
} as const;
/* as cores do Caderno nos dois temas, nos mesmos nomes da Seda (as peças não mudam de conta): papel e tinta, o cartão é o próprio papel
   e não tem vidro nem brilho; status, categorias e moradores seguem os da Seda, que passam no contraste sobre o papel */
const papel = (modo: ModoSeda, c: Partial<CoresSeda>): CoresSeda => ({ ...BASE[modo], ...c });
const CORES_CADERNO: Record<ModoSeda, CoresSeda> = {
  claro: papel('claro', {
    fundo: '#F4F2EC', superficie: '#F4F2EC', 'superficie-2': '#E4E1D8', vidro: '#F4F2EC00', 'vidro-menu': '#F4F2ECF5',
    borda: '#15140F1A', brilho: '#F4F2EC00', linha: '#15140F14',
    texto: '#15140F', 'texto-suave': '#5C5A52', acao: '#15140F', 'acao-texto': '#FFFFFF', marca: '#15140F', barra: '#E4E1D8',
    'mya-1': '#5C7A00', 'mya-2': '#4F6B00', 'mya-3': '#6B8A00',
  }),
  escuro: papel('escuro', {
    fundo: '#100F0C', superficie: '#100F0C', 'superficie-2': '#24231F', vidro: '#100F0C00', 'vidro-menu': '#100F0CF5',
    borda: '#F2F0E81A', brilho: '#100F0C00', linha: '#F2F0E814',
    texto: '#F2F0E8', 'texto-suave': '#A9A699', acao: '#F2F0E8', 'acao-texto': '#100F0C', marca: LIMA, barra: '#24231F',
    'mya-1': LIMA, 'mya-2': '#B8E05E', 'mya-3': '#EFFF9E',
  }),
};

/* as quatro cores da casa, que a pessoa troca em Aparência: o acento é o ponto do "homya." (AA sobre o fundo) e a luz do fundo usa
   a profunda (a dobra), a media (o corpo da dobra) e a viva (o brilho que vaza). No claro, a mesma ideia em quase branco */
type Luz = { profunda: string; media: string; viva: string };
/* os três tons da Mya em cada cor da casa (mya-1, mya-2, mya-3) */
type TonsDaMya = [string, string, string];
export const CORES_DA_CASA: { id: CorDaCasa; nome: string; acento: Record<ModoSeda, string>; luz: Record<ModoSeda, Luz>; mya: Record<ModoSeda, TonsDaMya> }[] = [
  {
    id: 'verde', nome: 'Verde', acento: { escuro: '#4CC38A', claro: '#087450' },
    luz: { escuro: { profunda: '#040807', media: '#07160F', viva: '#2C9A70' }, claro: { profunda: '#EEF3F1', media: '#D5E9E0', viva: '#7FC5A6' } },
    mya: { escuro: ['#4CC38A', '#36B9C9', '#8FE3B5'], claro: ['#087450', '#0F7A86', '#1F7A55'] },
  },
  {
    id: 'azul', nome: 'Azul', acento: { escuro: '#7AAEFF', claro: '#2A62C9' },
    luz: { escuro: { profunda: '#04060C', media: '#08112A', viva: '#3A6FD0' }, claro: { profunda: '#EEF1F6', media: '#D6E0F2', viva: '#89A9E3' } },
    mya: { escuro: ['#7AAEFF', '#5ED3E0', '#A9A0FF'], claro: ['#2F6FDB', '#0F7A86', '#5B4FD1'] },
  },
  {
    id: 'ambar', nome: 'Âmbar', acento: { escuro: '#F0A35E', claro: '#A64F0A' },
    luz: { escuro: { profunda: '#080504', media: '#1F0E05', viva: '#C8682A' }, claro: { profunda: '#F5F0EC', media: '#F0DCCB', viva: '#E2A777' } },
    mya: { escuro: ['#F2B154', '#F08A5D', '#F7D08A'], claro: ['#9A5B00', '#B4570B', '#8A6A00'] },
  },
  {
    id: 'ametista', nome: 'Ametista', acento: { escuro: '#B79CFF', claro: '#7A4FD1' },
    luz: { escuro: { profunda: '#07050A', media: '#170A28', viva: '#8C4FD0' }, claro: { profunda: '#F2EFF5', media: '#E3D7EF', viva: '#B994DE' } },
    mya: { escuro: ['#B79CFF', '#8FA8FF', '#E0B8FF'], claro: ['#7A4FD1', '#3D6FE0', '#9B3FBF'] },
  },
];
/* a cor de destaque do Suave que acompanha cada cor da casa, para as telas que ainda não passaram (e o caminho de volta, para quem
   já tinha escolhido uma no Suave: Azul vira Azul, Rosa vira Âmbar, Violeta vira Ametista; o Índigo, que era o padrão e fica guardado
   mesmo sem escolha, e o resto viram Verde, a cor padrão) */
const PALETA_DA_COR: Record<CorDaCasa, Paleta> = { verde: 'verde', azul: 'azul', ambar: 'rosa', ametista: 'violeta' };
export const paletaDaCor = (c: CorDaCasa): Paleta => PALETA_DA_COR[c] ?? 'verde';
export function corDaPaleta(p: string | undefined): CorDaCasa {
  if (p === 'azul') return 'azul';
  if (p === 'rosa') return 'ambar';
  if (p === 'violeta') return 'ametista';
  return COR_DA_CASA_PADRAO;
}
const casa = (id: CorDaCasa) => CORES_DA_CASA.find(c => c.id === id) ?? CORES_DA_CASA[0];

export function coresSeda(modo: ModoSeda, cor: CorDaCasa = COR_DA_CASA_PADRAO, estilo: EstiloVisual = ESTILO_PADRAO): CoresSeda {
  if (estilo === 'caderno') return CORES_CADERNO[modo];
  const [m1, m2, m3] = casa(cor).mya[modo];
  return { ...BASE[modo], marca: casa(cor).acento[modo], 'mya-1': m1, 'mya-2': m2, 'mya-3': m3 };
}

/* A cena de apresentação (a entrada): o alto verde em degradê, nos dois temas, com o título em dois tons e cartões claros de exemplo,
   o mesmo desenho dos prints das lojas (Marcel, 31/12/2026). de = o alto, ate = o pé, luz = o brilho do canto; texto e textoSuave
   passam em 4,5:1 sobre os dois tons; balao e balaoTexto são a pergunta de quem mora junto. Peça: FundoCena. */
export const CENA_SEDA: Record<ModoSeda, { de: string; ate: string; luz: string; texto: string; textoSuave: string; balao: string; balaoTexto: string }> = {
  claro: { de: '#0A5F43', ate: '#06402D', luz: '#1FA672', texto: '#FFFFFF', textoSuave: '#A8DCC5', balao: '#1A6E51', balaoTexto: '#FFFFFF' },
  escuro: { de: '#073F2D', ate: '#04211A', luz: '#15805A', texto: '#FFFFFF', textoSuave: '#93CDB4', balao: '#125340', balaoTexto: '#ECF7F2' },
};

/* a luz do fundo (FundoLuz): duas dobras grandes quase pretas e um trecho curto de brilho desfocado que vaza pela borda de um cartão.
   Sem fio fino nas bordas, só luz desfocada, que esconde as imperfeições do traço (Gus, 04/12: "luz aparecendo sem querer").
   Desenho num quadro de 390 × 844, alinhado ao topo e cortado nas laterais (xMidYMin slice). */
export const DOBRA_PRINCIPAL = 'M-60 160 C 80 330, 150 660, 470 780';
export const DOBRA_DE_CIMA = 'M140 -60 C 180 120, 300 200, 470 190';
export function luzDoFundo(modo: ModoSeda, cor: CorDaCasa = COR_DA_CASA_PADRAO) {
  const e = modo === 'escuro';
  const l = casa(cor).luz[modo];
  return {
    fundo: e ? '#050607' : '#F5F6F6',
    ...l,
    /* o trecho que brilha: de 50% a 86% do comprimento da dobra, mais forte em 70% */
    brilho: { inicio: 0.5, pico: 0.7, fim: 0.86, opacidade: e ? 1 : 0.5, largura: 40, desfoque: 13 },
    sombra: e ? 0.8 : 0.12,
    corDaSombra: e ? '#000000' : '#2B5D48',
    opacidadeDeCima: e ? 1 : 0.9,
  };
}
/* a luz vai até perto do menu e some devagar, sem parecer que o papel de parede acaba no meio (Gus, 04/12/2026): máscara de 100%
   até 55% da altura, 60% em 85% e zero no fim; a dobra desce até 780 de 844 */
export const MASCARA_DO_FUNDO = [
  { ate: 0, opacidade: 1 },
  { ate: 0.55, opacidade: 1 },
  { ate: 0.85, opacidade: 0.6 },
  { ate: 1, opacidade: 0 },
] as const;

/* forma, espaço e desfoque da Seda (os mesmos números do guia) */
/* no tamanho do app (tam, 85%, Gus 04/12/2026); a área de toque fica em 44 */
export const RAIO_SEDA = { faixa: 3, botao: tam(14), campo: tam(16), cartao: tam(22), menu: tam(34), pilula: 999 } as const;
export const ESPACO_SEDA = { 1: tam(4), 2: tam(8), 3: tam(12), 4: tam(16), 5: tam(18), 6: tam(20), 7: tam(24), 8: tam(32), toque: 44 } as const;
export const DESFOQUE = { vidro: 22, menu: 20 } as const;
/* o campo da IA parado acima do menu nas 5 abas (DEC-M-032): a pílula de 44 px e o vão até o +, que sobe isso */
export const ALTURA_DO_CAMPO_EMBAIXO = 56;
/* onde o campo da IA de baixo para: acima do menu de vidro, com o vão */
export const BAIXO_DO_CAMPO_IA = tam(68) + tam(8) + tam(12);
export const MENU_SEDA = { altura: tam(68), hoje: 46, subidaDoHoje: tam(14), margem: tam(16) } as const;
/* os botões redondos flutuantes (o + e a Mya, Gus 10/12/2026: a Mya do tamanho do +) e onde o primeiro deles fica, logo acima do menu */
export const TAMANHO_DO_FLUTUANTE = 56;
/* o + das 5 abas, cheio e invertido (DEC-M-242; foi de vidro com contorno de 11/12 a 25/12/2026), no lugar de sempre (logo acima do menu, à direita). Foi menor (44 px) quando ficava acima da
   Mya; com a Mya arrastável e o + sozinho embaixo, ficou um pouco maior (Gus 12/12/2026 10:36Z: "aumente um pouco o tamanho do +") */
export const TAMANHO_DO_MAIS = 52;
export const ALTURA_DO_MENU_COM_FOLGA = MENU_SEDA.altura + 8 + 16;
/* do pé da tela até o alto do + das 5 abas (o menu, o vão e o +): o + fica sempre à vista (Gus 11/12/2026), então o fim de cada aba rola
   até acima dele, para não cobrir o check da última linha. A Mya é arrastável (DEC-M-098) e não entra na conta */
export const ALTURA_DOS_FLUTUANTES = ALTURA_DO_MENU_COM_FOLGA + TAMANHO_DO_MAIS;
/* as sugestões do CampoIA (a peça dos guias e prévias) trocam a cada 3 s (era 1,5 s; Gus 10/12/2026); o CampoMya das abas não troca sozinho (DEC-M-221) */
export const TROCA_DA_SUGESTAO_MS = 3000;
/* o contorno neon do campo da IA: 1 px, translúcido para ficar sutil (no claro um pouco menos, porque o fundo claro realça a cor) */
export const NEON = { traco: 1, opacidade: { escuro: 0.65, claro: 0.55 } } as const;

/* a Mya (docs/product/padroes/mya.md): a borda e o brilho do campo dela dão uma volta a cada GIRO_S segundos (Gus 10/12/2026, print 8) */
export const MYA = { giroS: 5, opacidadeDaBorda: { escuro: 0.9, claro: 0.8 }, luzAtras: { escuro: 0.32, claro: 0.18 }, brilhoFlutuante: { escuro: 0.6, claro: 0.4 } } as const;
/* o corpo da Mya (vidro, olhos, miolo da estrela, aro e sombra) por modo: fica aqui, com o resto do tema, e não no desenho
   (o brilho vem dos tokens mya-1..3, da cor da casa). Tons do desenho aprovado pelo Gus em 10/12/2026 (DEC-M-069).
   pelo = o branco do gorro; linha = o traço dos óculos e do fone; furo = o reflexo dos olhos Brilhantes; contorno = a borda fina dos enfeites (lote 2, Gus 10/12/2026). */
export const MYA_CORPO = {
  escuro: { vidro: ['#26262C', '#17171B', '#101013'], meioDoVidro: 0.6, olho: ['#F4F4F6', '#E6E2EC'], miolo: '#FFFFFF10', aro: '#FFFFFF', aroForca: [0.18, 0.05], sombra: null, sombraForca: 0.3, pelo: '#F4F4F6', linha: '#ECECEC', vidroDoOculos: '#FFFFFF0D', furo: '#17171B', contorno: '#00000044' },
  /* a Bala, o preenchimento da Mya (Gus 21/12/2026, no lugar do vidro): quanto os tons clareiam no tema claro, quanto a cor escurece
     nos olhos (sombraDosOlhos), a cor do reflexo (a mancha, os pontos de luz e a borda), a força da sombra de baixo e da borda de luz (alto, baixo) */
  bala: { clareiaNoClaro: 0.35, olho: 0.82, sombraDosOlhos: '#000000', reflexo: '#FFFFFF', sombra: 0.22, aro: [0.6, 0.5] },
  claro: { vidro: ['#FFFFFF', '#F6F4F8', '#ECE8F0'], meioDoVidro: 0.7, olho: ['#3A2350', '#5A2A6A'], miolo: '#FFFFFFAA', aro: '#000000', aroForca: [0.07, 0.03], sombra: '#000000', sombraForca: 0.14, pelo: '#FFFFFF', linha: '#3A3A40', vidroDoOculos: '#FFFFFF66', furo: '#FFFFFF', contorno: '#00000022' },
} as const;
