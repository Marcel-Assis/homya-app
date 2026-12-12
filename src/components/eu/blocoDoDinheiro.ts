/* O bloco do dinheiro no alto da página do Plus (DEC-M-117) chega por aqui, e não por import: ele lê as Dívidas (dados/financas), que
   leem o Guardar, que abre a janela do Plus (Planos). O layout das abas entrega o bloco (ResumoDoPlus) e a página só o desenha. */
import { createContext, type ComponentType } from 'react';

export const BlocoDoDinheiro = createContext<ComponentType<{ atual: boolean }> | null>(null);
