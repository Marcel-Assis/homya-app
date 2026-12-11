/* Para onde a Mya flutuante olha (Gus 11/12/2026: "faz a Mya olhar pra seção aberta"): os olhos dela apontam para a aba acesa do
   menu de baixo. O menu diz qual aba está acesa (definirAbaAcesa, no MenuBrilho); a Mya flutuante lê (useAbaAcesa) e converte em
   direção com olharParaAba. A direção vai de -1 a 1 em x (esquerda, direita) e em y (cima, baixo); o desenho move os olhos um pouco. */
import { useSyncExternalStore } from 'react';

type AbaAcesa = { i: number; n: number };
let atual: AbaAcesa = { i: -1, n: 0 };
const ouvintes = new Set<() => void>();

export function definirAbaAcesa(i: number, n: number) {
  if (atual.i === i && atual.n === n) return;
  atual = { i, n };
  for (const f of ouvintes) f();
}

export function useAbaAcesa(): AbaAcesa {
  return useSyncExternalStore(
    f => {
      ouvintes.add(f);
      return () => {
        ouvintes.delete(f);
      };
    },
    () => atual,
    () => atual,
  );
}

/* A Mya fica no canto direito, acima do +; o menu ocupa a largura da tela, com as abas lado a lado. Da Mya (x = largura - dx,
   y = 0) até o meio da aba i (x = largura × (i + 0,5) / n, y = abaixo), a direção normalizada. Sem aba acesa, olha para a frente. */
export function olharParaAba(i: number, n: number, largura: number, deDaDireita = 44, abaixo = 110): { x: number; y: number } {
  if (i < 0 || n <= 0 || largura <= 0) return { x: 0, y: 0 };
  const dx = (largura * (i + 0.5)) / n - (largura - deDaDireita);
  const d = Math.hypot(dx, abaixo);
  return { x: dx / d, y: abaixo / d };
}
