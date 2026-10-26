/* o endereço antigo das Anotações (antes de irem para a raiz, 26/10): um link ou aviso guardado continua abrindo */
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function NotasAntigas() {
  const q = useLocalSearchParams<{ v?: string; de?: string }>();
  return <Redirect href={{ pathname: '/notas', params: { ...(q.v ? { v: q.v } : {}), de: q.de || 'casa' } }} />;
}
