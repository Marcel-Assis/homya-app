/* Compras › Cardápio da semana › uma receita › o passo a passo para cozinhar (src/components/compras/Cardapio.tsx) */
import { useLocalSearchParams } from 'expo-router';

import { PaginaPassos } from '@/components/compras/Cardapio';
import { porItem } from '@/lib/porItem';

function Passos() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaginaPassos id={id ?? ''} />;
}

export default porItem(Passos, 'id');
