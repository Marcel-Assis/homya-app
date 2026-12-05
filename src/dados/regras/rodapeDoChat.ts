/* O rodapé compacto do chat da IA (Gus, 05/12/2026: "quando eu desço o chat longo a parte de baixo não fica compacta").
   Ao descer a conversa, o rodapé encolhe ao campo do pedido (saem as sugestões, a linha "X de Y pedidos" e o menu de baixo),
   para sobrar área de leitura; ao subir, perto do alto ou ao tocar no campo, tudo volta. Como a barra do Safari. */

/* perto do alto, sempre aberto; a folga evita piscar com o tremor do dedo */
export const PERTO_DO_ALTO = 40;
export const FOLGA_DO_DEDO = 12;

export type RodapeDoChat = { recolhido: boolean; ultimo: number };

/* y: a rolagem de agora; fim: o máximo que dá para rolar (o quique do iPhone no fim não conta como subir) */
export function rodapeAoRolar(atual: RodapeDoChat, y: number, fim: number): RodapeDoChat {
  const yy = Math.max(0, Math.min(y, Math.max(0, fim)));
  if (yy < PERTO_DO_ALTO) return atual.recolhido || atual.ultimo !== yy ? { recolhido: false, ultimo: yy } : atual;
  if (yy - atual.ultimo > FOLGA_DO_DEDO) return { recolhido: true, ultimo: yy };
  if (atual.ultimo - yy > FOLGA_DO_DEDO) return { recolhido: false, ultimo: yy };
  return atual;
}
