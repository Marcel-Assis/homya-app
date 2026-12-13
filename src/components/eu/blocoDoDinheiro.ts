/* O bloco do dinheiro no alto da página do Plus (DEC-M-117) chega por aqui, e não por import: ele lê as Dívidas (dados/financas), que
   leem o Guardar, que abre a janela do Plus (Planos). O layout das abas entrega o bloco (ResumoDoPlus) e a página só o desenha. */
import { createContext, type ComponentType } from 'react';

export const BlocoDoDinheiro = createContext<ComponentType<{ atual: boolean }> | null>(null);

/* o mês em que a pessoa fica livre das dívidas (só com dívidas de verdade, nunca o exemplo), para o que o Plus fez no presente
   (FeitoDoPlus.tsx, DEC-M-163). Chega pelo mesmo caminho e pelo mesmo motivo do bloco: é um hook, sempre o mesmo */
export const LivreDasDividas = createContext<() => string | null>(() => null);
