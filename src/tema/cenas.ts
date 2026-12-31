/* As cores das cenas da tela do Plus (Marcel, 31/12/2026, DEC-M-265: "marketing visual, igual as telas das lojas"): os mesmos fundos dos
   prints das lojas. Cada cena é igual no claro e no escuro, porque é uma peça de vitrine, como um cartaz. `de` e `ate` são o degradê,
   `luz` é o clarão, `titulo` e `suave` são as duas frases, `rotulo` a dor em cima. Contraste em __tests__/seda.test.ts. */
export type TomDaCena = 'verde' | 'noite' | 'claro' | 'ambar' | 'roxo' | 'azul';
export type CoresDaCena = { de: string; ate: string; luz: string; ondeALuz: [number, number]; titulo: string; suave: string };
export const CENAS: Record<TomDaCena, CoresDaCena> = {
  verde: { de: '#0B6B4B', ate: '#06402D', luz: '#18B87B', ondeALuz: [80, 100], titulo: '#FFFFFF', suave: '#B9E8D2' },
  noite: { de: '#0A1712', ate: '#07100D', luz: '#0E5B45', ondeALuz: [50, 68], titulo: '#FFFFFF', suave: '#9BE8C8' },
  claro: { de: '#F4F1E8', ate: '#DDEFE5', luz: '#CDEBDC', ondeALuz: [90, 100], titulo: '#0B2F22', suave: '#3C5A4E' },
  ambar: { de: '#F59A34', ate: '#E8792A', luz: '#FFC061', ondeALuz: [20, 100], titulo: '#2B1200', suave: '#3F1C00' },
  roxo: { de: '#6A3FD0', ate: '#43229A', luz: '#9C74F2', ondeALuz: [50, 85], titulo: '#FFFFFF', suave: '#E2D6FF' },
  azul: { de: '#2459C7', ate: '#1A3F9C', luz: '#5B9BFF', ondeALuz: [80, 100], titulo: '#FFFFFF', suave: '#D6E5FF' },
};
/* o papel do "antes", os balões da conversa e a moldura do celular */
export const PECAS_DA_CENA = {
  antes: '#D9D5CA', antesTexto: '#3F3C34', balao: '#FFFFFF', balaoMeu: '#C9E7C4', balaoTexto: '#2E2E2E',
  depois: '#0A5A40', depoisTexto: '#FFFFFF', moldura: '#0B0B0B',
  sombra: '0 12px 30px #00000052', sombraLeve: '0 6px 18px #0000003D',
} as const;
