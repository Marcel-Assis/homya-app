/* Seu perfil › Homya Plus: a página dos planos, sempre no escuro com a paleta da pessoa (como a janela das travas) */
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Tela } from '@/components/ui/Tela';
import { Planos } from '@/components/eu/Planos';
import { SoComPlanos } from '@/components/eu/Plus';
import { TemaEscuro, useTema } from '@/tema/TemaProvider';

function NoEscuro() {
  const router = useRouter();
  const { estilo } = useTema();
  return (
    <View style={estilo} className="flex-1 bg-background">
      <Tela titulo="Homya Plus" voltar={['Seu perfil', '/voce']}>
        <Planos aoFim={() => (router.canGoBack() ? router.back() : router.navigate('/voce'))} />
      </Tela>
    </View>
  );
}

export default function Pagina() {
  return (
    <SoComPlanos>
      <TemaEscuro>
        <NoEscuro />
      </TemaEscuro>
    </SoComPlanos>
  );
}
