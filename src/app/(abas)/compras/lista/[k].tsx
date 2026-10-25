/* A página de uma outra lista (Farmácia, Pet, Decoração…), pelo nome dela: Lista · Comprados (src/components/compras/Outras.tsx) */
import { useLocalSearchParams } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';

import { ListaOutra } from '@/components/compras/Outras';
import { Grupo, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { listasOutras } from '@/dados/regras/compras';

export default function Lista() {
  const { k } = useLocalSearchParams<{ k: string }>();
  const { dados } = useDados();
  const lista = listasOutras(dados.outros).find(l => l === k) ?? null;
  return (
    <Tela titulo={lista ?? k ?? 'Lista'} voltar={['Compras', '/compras']} aba="casa">
      {lista ? (
        <ListaOutra key={lista} lista={lista} />
      ) : (
        <Grupo>
          <Vazio icone={ShoppingBag} titulo="Lista vazia" texto="Os itens dela foram excluídos. Crie de novo em Compras, no + das listas." />
        </Grupo>
      )}
    </Tela>
  );
}
