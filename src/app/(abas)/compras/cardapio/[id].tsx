/* Compras › Cardápio da semana › uma receita (src/components/compras/Cardapio.tsx) */
import { useLocalSearchParams } from 'expo-router';

import { PaginaReceita } from '@/components/compras/Cardapio';
import { porItem } from '@/lib/porItem';

function Receita() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaginaReceita id={id ?? ''} />;
}

export default porItem(Receita, 'id');
