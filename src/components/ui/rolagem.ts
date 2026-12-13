/* O + fica sempre à vista ao rolar, em todas as abas e páginas (Gus 11/12/2026: "não quero mais que a Mya e o + sumam ao rolar a
   tela"; antes, desde 05/12, sumiam ao descer e voltavam ao subir ou ao parar). A Mya saiu do canto em 13/12/2026 (DEC-M-171): ela e o
   campo dela ficam no alto da aba e rolam junto. O fim de cada lista tem folga para
   eles não cobrirem o check da última linha (ALTURA_DOS_FLUTUANTES, em tema/seda.ts).
   Só o balão da Mya sai da frente enquanto a pessoa desce e volta quando a rolagem para, ao subir ou perto do alto (Gus 11/12/2026:
   o balão sumia para sempre na primeira rolagem). A Tela conta para onde a pessoa rola; a TelaSeda escuta (useRolandoParaBaixo). */
import { useSyncExternalStore } from 'react';

let rolando = false;
let ultimo = 0;
/* um campo de texto com o foco (o "Anotar item" de Compras): o + e a Mya ficam escondidos até ele perder o foco, para não cobrirem
   o campo nem as sugestões dele (Gus, 06/12/2026, print do "Anotar item" coberto) */
let digitando = false;
let parou: ReturnType<typeof setTimeout> | undefined;
/* sem evento de rolagem por este tempo (o embalo do dedo também conta), a rolagem parou e o balão volta */
export const VOLTA_AO_PARAR_MS = 700;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
const trocarRolando = (v: boolean) => {
  if (v === rolando) return;
  rolando = v;
  avisar();
};
const assinar = (f: () => void) => (ouvintes.add(f), () => void ouvintes.delete(f));

/* y: a rolagem de agora; perto do alto, sempre à vista; 8 px de folga para o tremor do dedo não piscar o balão */
export function aoRolar(y: number) {
  clearTimeout(parou);
  parou = setTimeout(() => trocarRolando(false), VOLTA_AO_PARAR_MS);
  if (y < 40) trocarRolando(false);
  else if (y - ultimo > 8) trocarRolando(true);
  else if (ultimo - y > 8) trocarRolando(false);
  else return;
  ultimo = y;
}
/* trocou de aba ou de página: tudo volta */
export function mostrarMais() {
  clearTimeout(parou);
  ultimo = 0;
  const mudou = rolando || digitando;
  rolando = false;
  digitando = false;
  if (mudou) avisar();
}
/* o campo ganhou (true) ou perdeu (false) o foco */
export function aoDigitar(v: boolean) {
  if (v === digitando) return;
  digitando = v;
  avisar();
}
/* o + e a Mya: só saem enquanto um campo tem o foco; a rolagem não os esconde mais */
export const maisEscondido = () => digitando;
export const useMaisEscondido = () => useSyncExternalStore(assinar, () => digitando, () => false);
/* o balão da Mya: sai da frente enquanto a pessoa desce a tela */
export const rolandoParaBaixo = () => rolando;
export const useRolandoParaBaixo = () => useSyncExternalStore(assinar, () => rolando, () => false);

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
