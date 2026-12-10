/* O Homya no computador (Gus 10/12/2026: "faça o homya.app para desktop"). Na web, a partir de 1024 px de largura, o menu de
   baixo vira um menu na lateral esquerda, o + e a Mya flutuantes viram botões desse menu e o conteúdo fica numa coluna no meio,
   da largura de leitura. No celular (e na web estreita, como no celular ou numa janela pequena) nada muda. */
import { Platform, useWindowDimensions } from 'react-native';

/* a partir daqui é "computador": tablet deitado e notebook para cima */
export const LARGURA_DO_COMPUTADOR = 1024;
/* o menu da lateral */
export const LARGURA_DO_MENU_LATERAL = 248;
/* a coluna do conteúdo das telas (abas e páginas) */
export const LARGURA_DO_CONTEUDO = 720;
/* a abertura e o entrar, numa coluna da largura de um celular grande */
export const LARGURA_DA_ENTRADA = 480;
/* as janelas (Criar, Pagar, Avisos…) abrem no meio da tela, desta largura */
export const LARGURA_DA_JANELA = 600;

export function ehComputador(largura: number, plataforma: string = Platform.OS) {
  return plataforma === 'web' && largura >= LARGURA_DO_COMPUTADOR;
}

export function useComputador() {
  const { width } = useWindowDimensions();
  return ehComputador(width);
}

/* a margem de cada lado que deixa o conteúdo na coluna do meio, na área à direita do menu da lateral (o chat usa) */
export function margemDaColuna(larguraDaTela: number, minima: number) {
  return Math.max(minima, (larguraDaTela - LARGURA_DO_MENU_LATERAL - LARGURA_DO_CONTEUDO) / 2);
}

/* os atalhos do teclado do menu da lateral (MenuLateral): N abre o Criar e / abre a Mya. a tecla vale fora de um campo de texto e sem Ctrl/Cmd/Alt (para não roubar o Ctrl+N do navegador) */
export function teclaDeAtalho(e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; target?: unknown }): 'criar' | 'mya' | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const alvo = e.target as { tagName?: string; isContentEditable?: boolean } | null;
  const tag = alvo?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || alvo?.isContentEditable) return null;
  if (e.key === 'n' || e.key === 'N') return 'criar';
  if (e.key === '/') return 'mya';
  return null;
}

