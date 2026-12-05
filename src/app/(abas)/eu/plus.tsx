/* Seu perfil › Homya Plus: a página dos planos, na Homya Seda e no tema da pessoa (Gus, 05/12/2026) */
import { useRouter } from 'expo-router';

import { Tela } from '@/components/ui/Tela';
import { Planos } from '@/components/eu/Planos';
import { SoComPlanos } from '@/components/eu/Plus';

export default function Pagina() {
  const router = useRouter();
  return (
    <SoComPlanos>
      <Tela titulo="Homya Plus" voltar={['Seu perfil', '/voce']}>
        <Planos aoFim={() => (router.canGoBack() ? router.back() : router.navigate('/voce'))} />
      </Tela>
    </SoComPlanos>
  );
}
