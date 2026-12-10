/* A marca da IA: a figura que aparece em todo lugar onde a IA aparece (o campo, o chat, a ideia da IA nas abas, as sugestões).
   Uma peça só, de propósito (Gus 10/12/2026): a IA vai se chamar Mya, e o visual dela, escolhido depois, entra AQUI, sem mexer em
   cada tela. Mais adiante a pessoa vai poder personalizar a Mya (liberando aos poucos): a escolha chega por `jeito`, e a cor sai
   dos tokens da Seda (`neon-*`), nunca de uma cor fixa.
   Hoje: as estrelinhas (Sparkles) na cor da IA (neon-2). A Mya e as cores novas da IA ainda esperam o ok do Gus: não aplicar. */
import { Sparkles } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';

/* os jeitos da marca: por enquanto só o de hoje; a Mya e as personalizações entram como novos valores */
export type JeitoDaMarcaIA = 'estrelas';
/* tom: 'ia' (a cor da IA, o padrão) ou 'suave' (no campo vazio, discreta) */
export function MarcaIA({ tamanho = 20, tom = 'ia', jeito = 'estrelas' }: { tamanho?: number; tom?: 'ia' | 'suave' | 'texto'; jeito?: JeitoDaMarcaIA }) {
  const { cores } = useSeda();
  const cor = tom === 'ia' ? cores['neon-2'] : tom === 'suave' ? cores['texto-suave'] : cores.texto;
  const t = tam(tamanho);
  /* cada jeito novo (a Mya escolhida, as personalizações) entra aqui como mais um caso */
  void jeito;
  return <Sparkles color={cor} size={t} strokeWidth={(2 * 24) / t} accessibilityElementsHidden importantForAccessibility="no" />;
}
