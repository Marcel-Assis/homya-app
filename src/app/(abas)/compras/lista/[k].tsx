/* A página de uma outra lista (Farmácia, Pet, Decoração…), pelo nome dela: Lista · Comprados (src/components/compras/Outras.tsx) */
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';

import { ListaOutra } from '@/components/compras/Outras';
import { BotaoLevarParaCasa } from '@/components/casa/LevarParaCasa';
import { Grupo, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { listasOutras } from '@/dados/regras/compras';
import { porItem } from '@/lib/porItem';

function Lista() {
  const { k, de } = useLocalSearchParams<{ k: string; de?: string }>();
  const { dados, eu } = useDados();
  const lista = listasOutras(dados.outros, dados.listasProntas).find(l => l === k) ?? null;
  const router = useRouter();
  /* mover leva os itens que a pessoa vê: só quando todos são dela; os outros só copiam */
  const podeMoverLista = dados.outros.filter(o => o.list === lista).every(o => o.created_by === eu);
  return (
    <Tela titulo={lista ?? k ?? 'Lista'} voltar={de === 'eu' ? ['Minhas listas', '/eu/listas'] : ['Compras', '/compras']} aba={de === 'eu' ? 'eu' : 'compras'}>
      {lista ? (
        <>
          <ListaOutra key={lista} lista={lista} />
          {/* levar a lista para outra casa onde a pessoa também mora (v209, Gus 10/12/2026) */}
          <BotaoLevarParaCasa tipo="lista" lista={lista} titulo={lista} podeMover={podeMoverLista} aoMover={() => router.back()} />
        </>
      ) : (
        <Grupo>
          <Vazio icone={ShoppingBag} titulo="Lista vazia" texto="Os itens dela foram excluídos. Crie de novo em Compras, no + das listas." />
        </Grupo>
      )}
    </Tela>
  );
}

export default porItem(Lista, 'k');
