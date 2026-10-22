/* O contexto do sino, num arquivo à parte: as linhas de pedido (casa/Pedido) usam o useSino e o Sino desenha essas linhas,
   então os dois se importariam em ciclo (aviso do Expo, 22/10). */
import { createContext, useContext } from 'react';

import type { Pedido } from '@/dados/regras/pedidos';

export type CtxSino = { abrir: () => void; irPara: (p: Pedido) => void; novo: boolean; n: number; pedidos: Pedido[] };
export const CtxDoSino = createContext<CtxSino>({ abrir: () => {}, irPara: () => {}, novo: false, n: 0, pedidos: [] });
export const useSino = () => useContext(CtxDoSino);
