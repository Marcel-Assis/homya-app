/* A marca da IA: a figura que aparece em todo lugar onde a IA aparece (o campo, o chat, a ideia da IA nas abas, as sugestões).
   Uma peça só, de propósito (Gus 10/12/2026): é a Mya (DEC-M-069, guia em docs/product/padroes/mya.md), desenhada em ./mya.
   `tamanho` é o de um ícone (16 a 20, como as estrelinhas de antes); a Mya sai um pouco maior, porque o corpo tem folga em volta.
   A aparência é a que a pessoa escolheu em Sua Mya; o brilho segue o plano (Grátis apagada, Plus acesa). `tom` ficou por
   compatibilidade: a Mya tem as cores dela (os tons da cor da casa) em todo tom. `jeito` é o lugar para formas futuras da marca. */
import { Mya, type MomentoMya } from './mya';
import { tam } from '@/tema/escala';

export type JeitoDaMarcaIA = 'mya';
/* quanto a Mya cresce sobre o tamanho de ícone pedido */
const ESCALA_DA_MYA = 2; /* era 1,7; Gus 10/12/2026: "quero a mya maior, tanto no campo quanto pelo app" */

export function MarcaIA({
  tamanho = 20,
  momento,
  parada,
}: {
  tamanho?: number;
  /* 'ia' | 'suave' | 'texto': mantidos para quem já chama assim */
  tom?: 'ia' | 'suave' | 'texto';
  jeito?: JeitoDaMarcaIA;
  momento?: MomentoMya;
  parada?: boolean;
}) {
  return <Mya tamanho={tam(Math.round(tamanho * ESCALA_DA_MYA))} momento={momento} parada={parada} />;
}
