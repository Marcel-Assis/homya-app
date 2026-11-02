/* o endereço antigo da anotação (antes de ir para a raiz, 26/10): um link ou aviso guardado continua abrindo */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { porItem } from '@/lib/porItem';

function NotaAntiga() {
  const { id, ...q } = useLocalSearchParams<{ id: string; v?: string; modelo?: string; sec?: string; de?: string }>();
  return <Redirect href={{ pathname: '/nota/[id]', params: { ...q, id, de: q.de || 'casa' } }} />;
}

export default porItem(NotaAntiga, 'id');
