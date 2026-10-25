/* O endereço que está na tela e o de antes, para a página dedicada saber de onde veio (a Tela lê ao abrir; se o menu já marcou o
   endereço dela, vale o de antes) */
let atual = '/',
  antes = '/';
export const marcarCaminho = (c: string) => {
  if (c === atual) return;
  antes = atual;
  atual = c;
};
export const deOndeVeio = (aqui: string) => (atual === aqui ? antes : atual);
