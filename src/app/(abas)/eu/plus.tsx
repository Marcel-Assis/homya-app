/* Seu perfil › Homya Plus: a página principal do Plus (Gus 10/12/2026, DEC-M-064), na Homya Seda e no tema da pessoa. Tela de foco, sem o
   menu de baixo (SEM_MENU): a faixa do presente fica fixa embaixo, desde o topo */
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Tela } from '@/components/ui/Tela';
import { ALTURA_DA_FAIXA, FaixaFixa, usePlanos } from '@/components/eu/Planos';
import { SoComPlanos } from '@/components/eu/Plus';

function Pagina() {
  const router = useRouter();
  const p = usePlanos({ aoFim: () => (router.canGoBack() ? router.back() : router.navigate('/voce')) });
  return (
    <View style={{ flex: 1 }}>
      <Tela titulo="Homya Plus" voltar={['Seu perfil', '/voce']}>
        {p.conteudo}
        {p.barra ? <View style={{ height: ALTURA_DA_FAIXA }} /> : null}
      </Tela>
      <FaixaFixa>{p.barra}</FaixaFixa>
    </View>
  );
}

export default function Rota() {
  return (
    <SoComPlanos>
      <Pagina />
    </SoComPlanos>
  );
}
