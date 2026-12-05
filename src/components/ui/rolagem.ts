/* O + flutuante some ao rolar para baixo e volta ao rolar para cima (como no Gmail e no Lembretes), para não cobrir o valor à
   direita das linhas. A Tela conta para onde a pessoa rola; o menu de baixo escuta. */
import { useSyncExternalStore } from 'react';

let escondido = false;
let ultimo = 0;
const ouvintes = new Set<() => void>();
const trocar = (v: boolean) => {
  if (v === escondido) return;
  escondido = v;
  ouvintes.forEach(f => f());
};

/* y: a rolagem de agora; perto do alto, sempre à vista; 8 px de folga para o tremor do dedo não piscar o botão */
export function aoRolar(y: number) {
  if (y < 40) trocar(false);
  else if (y - ultimo > 8) trocar(true);
  else if (ultimo - y > 8) trocar(false);
  else return;
  ultimo = y;
}
/* trocou de aba ou de página: o + volta */
export function mostrarMais() {
  ultimo = 0;
  trocar(false);
}
export const useMaisEscondido = () =>
  useSyncExternalStore(
    f => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => escondido,
    () => false,
  );

/* tocar de novo na aba aberta volta a tela para o alto, como no iPhone (Gus 01/11): o menu de baixo avisa, a Tela que está à
   vista rola */
const topo = new Set<() => void>();
export function irAoTopoDaAba() {
  topo.forEach(f => f());
}
export function aoPedirTopo(f: () => void) {
  topo.add(f);
  return () => {
    topo.delete(f);
  };
}

/* o menu de baixo recolhido (Gus 05/12): o chat da IA, ao descer uma conversa longa, esconde o menu para sobrar leitura;
   ao subir ou sair do chat, ele volta */
let menuRecolhido = false;
const ouvintesDoMenu = new Set<() => void>();
export function recolherMenu(v: boolean) {
  if (v === menuRecolhido) return;
  menuRecolhido = v;
  ouvintesDoMenu.forEach(f => f());
}
export const useMenuRecolhido = () =>
  useSyncExternalStore(
    f => (ouvintesDoMenu.add(f), () => ouvintesDoMenu.delete(f)),
    () => menuRecolhido,
    () => false,
  );
