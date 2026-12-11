/* Para onde a Mya flutuante olha (Gus 11/12/2026: "é pra olhar pra página e acompanhar a rolagem com os olhos, enquanto pisca").
   Parada, ela olha para a página, à esquerda dela e um pouco para cima. Quando a página rola, os olhos seguem o conteúdo: ele sobe
   (rolando para baixo), ela olha para cima; ele desce, ela olha para baixo. Logo que a rolagem para, os olhos voltam a descansar na
   página. Enquanto o balão de sugestão está aberto, ela olha para ele. A direção vai de -1 a 1 em x (esquerda, direita) e em y
   (cima, baixo); o desenho (Mya.tsx) leva os olhos até lá aos poucos e continua piscando. */
import { useSyncExternalStore } from 'react';

export type Olhar = { x: number; y: number };
export const OLHAR_NA_PAGINA: Olhar = { x: -0.75, y: -0.3 };
export const OLHAR_NO_BALAO: Olhar = { x: -1, y: 0.15 };
/* sem rolar por este tempo, os olhos voltam a descansar na página */
export const DESCANSO_MS = 260;

/* a rolagem de agora (y) e a de antes viram uma direção: quanto mais rápido, mais para cima ou para baixo, até o limite */
export function olharDaRolagem(antes: number, agora: number): Olhar {
  const passo = agora - antes;
  if (Math.abs(passo) < 1) return OLHAR_NA_PAGINA;
  const y = -Math.max(-1, Math.min(1, passo / 14));
  return { x: -0.55, y };
}

let atual: Olhar = OLHAR_NA_PAGINA;
let ultimoY = 0;
let descanso: ReturnType<typeof setTimeout> | undefined;
const ouvintes = new Set<() => void>();
const trocar = (o: Olhar) => {
  if (o.x === atual.x && o.y === atual.y) return;
  atual = o;
  ouvintes.forEach(f => f());
};

/* a TelaSeda avisa a cada passo da rolagem */
export function olharAoRolar(y: number) {
  trocar(olharDaRolagem(ultimoY, y));
  ultimoY = y;
  clearTimeout(descanso);
  descanso = setTimeout(() => trocar(OLHAR_NA_PAGINA), DESCANSO_MS);
}
/* trocou de aba: começa olhando a página */
export function olharNaPagina(y = 0) {
  ultimoY = y;
  clearTimeout(descanso);
  trocar(OLHAR_NA_PAGINA);
}

export function useOlharDaRolagem(): Olhar {
  return useSyncExternalStore(
    f => (ouvintes.add(f), () => void ouvintes.delete(f)),
    () => atual,
    () => atual,
  );
}
