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
