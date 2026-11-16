/* A página de um produto e do preço dele (Compras › Histórico › Preços), pela chave do produto */
import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChartLine } from 'lucide-react-native';

import { PaginaProduto } from '@/components/compras/Produto';
import { Grupo, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { produtos } from '@/dados/regras/compras';
import { porItem } from '@/lib/porItem';

function ProdutoPagina() {
  const { k } = useLocalSearchParams<{ k: string }>();
  const { dados } = useDados();
  const prod = useMemo(() => produtos(dados.itensIdas, dados.idas).find(p => p.chave === k) ?? null, [dados.itensIdas, dados.idas, k]);
  return (
    <Tela titulo={prod?.titulo ?? 'Produto'} voltar={['Preços', '/historico']} aba="compras">
      {prod ? (
        <PaginaProduto key={prod.chave} prod={prod} />
      ) : (
        <Grupo>
          <Vazio icone={ChartLine} titulo="Produto não encontrado" texto="Ele pode ter mudado de nome. Os outros estão em Histórico › Preços." />
        </Grupo>
      )}
    </Tela>
  );
}

export default porItem(ProdutoPagina, 'k');
