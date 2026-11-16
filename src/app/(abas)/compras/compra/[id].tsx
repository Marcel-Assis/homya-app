/* A página de uma compra do Histórico (Gus, 25/10: o que a pessoa volta a ver é página): mercado, data, itens e preços, corrigir,
   repetir na lista. Abre do Histórico, das últimas compras em Compras e do resumo ao finalizar. */
import { useLocalSearchParams, useRouter } from 'expo-router';

import { PaginaCompra } from '@/components/compras/UmaCompra';
import { Grupo, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { Receipt } from 'lucide-react-native';
import { porItem } from '@/lib/porItem';

function Compra() {
  const { id, de } = useLocalSearchParams<{ id: string; de?: string }>();
  const { dados } = useDados();
  const router = useRouter();
  const ida = dados.idas.find(c => c.id === id) ?? null;
  const voltar: [string, '/historico' | '/compras'] = de === 'compras' ? ['Compras', '/compras'] : ['Histórico', '/historico'];
  return (
    <Tela titulo={ida?.store || 'Mercado'} voltar={voltar} aba="compras">
      {ida ? (
        <PaginaCompra ida={ida} aoSair={() => (router.canGoBack() ? router.back() : router.navigate(voltar[1]))} />
      ) : (
        <Grupo>
          <Vazio icone={Receipt} titulo="Compra não encontrada" texto="Ela pode ter sido excluída. As outras estão no Histórico." />
        </Grupo>
      )}
    </Tela>
  );
}

export default porItem(Compra, 'id');
