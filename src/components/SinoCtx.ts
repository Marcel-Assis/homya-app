/* O contexto do sino, num arquivo à parte: as linhas de pedido (casa/Pedido) usam o useSino e o Sino desenha essas linhas,
   então os dois se importariam em ciclo (aviso do Expo, 22/10). */
import { createContext, useContext } from 'react';

import type { Equipe } from '@/dados/equipe';
import type { Pedido } from '@/dados/regras/pedidos';

/* equipe: os avisos e as Novidades (useEquipe), uma vez só para o sino e o Eu, para o "visto" valer nos dois */
export type CtxSino = { abrir: () => void; irPara: (p: Pedido) => void; novo: boolean; n: number; pedidos: Pedido[]; equipe: Equipe };
/* fora do SinoProvider (nunca nas abas) a equipe fica vazia */
export const CtxDoSino = createContext<CtxSino>({ abrir: () => {}, irPara: () => {}, novo: false, n: 0, pedidos: [], equipe: {} as Equipe });
export const useSino = () => useContext(CtxDoSino);
