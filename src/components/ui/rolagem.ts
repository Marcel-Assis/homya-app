/* O + flutuante (e, nas 5 abas da Seda, o campo da IA de baixo) some ao rolar para baixo, para não cobrir o valor à direita das
   linhas, e volta ao rolar para cima ou quando a rolagem para (Gus, 05/12/2026: "quando pare a rolagem ele volte a aparecer").
   A Tela conta para onde a pessoa rola; o menu de baixo e a TelaSeda escutam. */
import { useSyncExternalStore } from 'react';

let escondido = false;
let ultimo = 0;
/* um campo de texto com o foco (o "Anotar item" de Compras): o + e o campo da IA ficam escondidos até ele perder o foco,
   para não cobrirem o campo nem as sugestões dele (Gus, 06/12/2026, print do "Anotar item" coberto) */
let digitando = false;
let parou: ReturnType<typeof setTimeout> | undefined;
/* sem evento de rolagem por este tempo (o embalo do dedo também conta), a rolagem parou e o + volta */
export const VOLTA_AO_PARAR_MS = 700;
const ouvintes = new Set<() => void>();
const trocar = (v: boolean) => {
  if (v === escondido) return;
  escondido = v;
  ouvintes.forEach(f => f());
};

/* y: a rolagem de agora; perto do alto, sempre à vista; 8 px de folga para o tremor do dedo não piscar o botão */
export function aoRolar(y: number) {
  if (digitando) return void (ultimo = y);
  clearTimeout(parou);
  parou = setTimeout(() => trocar(false), VOLTA_AO_PARAR_MS);
  if (y < 40) trocar(false);
  else if (y - ultimo > 8) trocar(true);
  else if (ultimo - y > 8) trocar(false);
  else return;
  ultimo = y;
}
/* trocou de aba ou de página: o + volta */
export function mostrarMais() {
  digitando = false;
  clearTimeout(parou);
  ultimo = 0;
  trocar(false);
}
/* o campo ganhou (true) ou perdeu (false) o foco */
export function aoDigitar(v: boolean) {
  digitando = v;
  clearTimeout(parou);
  trocar(v);
}
export const maisEscondido = () => escondido;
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

/* uma tela que não tem o que criar e tem o próprio botão embaixo (Finanças no Grátis, com o "Começar 14 dias de presente") tira o +
   enquanto está à vista (varredura de UX, Gus 11/12/2026: o + cobria a ponta do botão) */
let semMais = 0;
const ouvintesSemMais = new Set<() => void>();
export function tirarOMais(): () => void {
  semMais += 1;
  ouvintesSemMais.forEach(f => f());
  return () => {
    semMais -= 1;
    ouvintesSemMais.forEach(f => f());
  };
}
export const useSemMais = () =>
  useSyncExternalStore(
    f => (ouvintesSemMais.add(f), () => ouvintesSemMais.delete(f)),
    () => semMais > 0,
    () => false,
  );
