/* A aba Casa e as páginas dela (Gus, 25/10): uma pilha, como no iPhone. A Casa é a primeira página; Anotações, Pontos e prêmios,
   Mural, Quem fez o quê, cada morador, Filmes e cada filme entram por cima, e o voltar recua uma página. */
import { Stack } from 'expo-router';

import { useTema } from '@/tema/TemaProvider';

export default function PilhaDaCasa() {
  const { cores } = useTema();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.background } }} />;
}
