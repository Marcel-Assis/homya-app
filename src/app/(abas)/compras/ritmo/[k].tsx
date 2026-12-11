/* Compras › De quanto em quanto tempo › um produto, pela chave do produto (src/components/compras/Ritmo.tsx) */
import { useLocalSearchParams } from 'expo-router';

import { PaginaRitmoItem } from '@/components/compras/Ritmo';
import { porItem } from '@/lib/porItem';

function RitmoItem() {
  const { k } = useLocalSearchParams<{ k: string }>();
  return <PaginaRitmoItem key={k} chave={k ?? ''} />;
}

export default porItem(RitmoItem, 'k');
