/* O tamanho do app (Gus, 04/12/2026: "parece que está com zoom, comparado a outros apps"; escolheu 85%). Letras, espaços, caixas,
   ícones e o menu passam por tam(); ficam de fora só a área de toque (44 px, ESPACO_SEDA.toque e min-h-toque) e a letra dos campos
   de texto (16 px, abaixo disso o iPhone aproxima a tela ao tocar no campo). Meio pixel de precisão, para o traço não borrar. */
export const ESCALA = 0.85;
export const tam = (n: number) => Math.round(n * ESCALA * 2) / 2;
/* a letra dos campos de texto: nunca menos de 16 px (o Safari do iPhone dá zoom no campo abaixo disso) */
export const LETRA_DO_CAMPO = 16;
