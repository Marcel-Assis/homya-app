/* A resposta da Mya aparece sendo escrita aos poucos, como no ChatGPT (Gus 10/12/2026): o texto que chega pela rede vem aos pedaços,
   então a tela mostra num ritmo calmo e constante, e só acelera quando fica muito para trás (para nunca demorar mais que uns segundos). */
export const ESCRITA_MS = 30; // de quanto em quanto tempo entra mais texto
export const ESCRITA_LETRAS = 2; // letras por vez no ritmo normal (~65 por segundo)
const ATRASO_MAXIMO = 150; // letras de folga antes de acelerar

/* quantas letras entram nesta vez, dado quanto falta mostrar */
export const passoDaEscrita = (falta: number) => (falta <= 0 ? 0 : Math.min(falta, Math.max(ESCRITA_LETRAS, Math.ceil(falta / ATRASO_MAXIMO) * ESCRITA_LETRAS)));
