/* O rodapé compacto do chat da IA (Gus, 05/12/2026: "quando eu desço o chat longo a parte de baixo não fica compacta").
   Ao ler a conversa longe do fim, o rodapé encolhe ao campo do pedido (saem as sugestões, a linha "X de Y pedidos" e o menu de
   baixo), para sobrar área de leitura; de volta ao fim, ou ao sair do campo, tudo volta.
   Gus 08/12/2026 (Android): "ele não compactava ao rolar". A regra antiga olhava a direção do dedo: quem arrasta a conversa para
   baixo para ler o que veio antes sobe na rolagem, e o rodapé abria em vez de encolher. Agora vale a distância do fim. */

/* a folga entre recolher e abrir evita piscar com o tremor do dedo e com o quique no fim */
export const LONGE_DO_FIM = 120;
export const PERTO_DO_FIM = 32;

export type RodapeDoChat = { recolhido: boolean; ultimo: number };

/* y: a rolagem de agora; fim: o máximo que dá para rolar (conversa curta, sem rolagem, nunca recolhe) */
export function rodapeAoRolar(atual: RodapeDoChat, y: number, fim: number): RodapeDoChat {
  const max = Math.max(0, fim);
  const yy = Math.max(0, Math.min(y, max));
  const falta = max - yy;
  const recolhido = max <= LONGE_DO_FIM ? false : falta > LONGE_DO_FIM ? true : falta < PERTO_DO_FIM ? false : atual.recolhido;
  return recolhido === atual.recolhido && yy === atual.ultimo ? atual : { recolhido, ultimo: yy };
}
