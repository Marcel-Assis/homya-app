/* as páginas antigas de Finanças (/dinheiro/gastos, /dinheiro/bolsos…) levam para as mesmas em /financas (Gus, 06/12/2026) */
import { Redirect, useLocalSearchParams } from 'expo-router';
import type { Href } from 'expo-router';
import { porItem } from '@/lib/porItem';

function PaginaDeDinheiroAntiga() {
  const { resto, ...params } = useLocalSearchParams<{ resto: string[] } & Record<string, string>>();
  const caminho = `/financas/${[resto ?? []].flat().map(encodeURIComponent).join('/')}`;
  const busca = new URLSearchParams(params as Record<string, string>).toString();
  return <Redirect href={(busca ? `${caminho}?${busca}` : caminho) as Href} />;
}

export default porItem(PaginaDeDinheiroAntiga, 'resto');
