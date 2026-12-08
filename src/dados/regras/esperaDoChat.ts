/* O aviso embaixo do texto enquanto a IA ainda trabalha (Gus 08/12/2026: "aparece o texto de resposta e eu fico achando que não
   vai aparecer mais nada, que bugou"): o texto chega aos poucos e o cartão com o Aplicar só no fim. */
export function esperaDoCartao(parcial: string): string {
  return /aplicar|cart[aã]o|propus|preparei|montei/i.test(parcial) ? 'Montando o cartão para aplicar…' : 'Terminando a resposta…';
}
