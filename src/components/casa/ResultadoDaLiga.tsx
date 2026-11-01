/* O fechamento do mês da liga (Gus, 01/11), uma vez, na primeira abertura dos primeiros dias do mês novo: a liga a que a casa chegou,
   o lugar e que a temporada recomeçou no Bronze. Some no botão ou no X e não volta no mesmo mês. */
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Escudo } from '@/components/casa/Escudo';
import { Botao, Janela, Texto } from '@/components/ui';
import type { MesDaLiga } from '@/dados/liga';

export function ResultadoDaLiga({ r, aoFechar }: { r: MesDaLiga | null; aoFechar: () => void }) {
  const router = useRouter();
  if (!r) return null;
  return (
    <Janela aberta titulo="Liga do mês" aoFechar={aoFechar}>
      <View className="items-center gap-3 px-2 pb-2 pt-6">
        <Escudo liga={r.league} tamanho={96} />
        <Texto estilo="titulo" className="mt-3 text-center">
          {r.titulo}
        </Texto>
        <Texto tom="suave" className="text-center">
          {r.frase}
        </Texto>
        <View className="mt-4 w-full gap-2">
          <Botao titulo="Ver a liga deste mês" onPress={() => (aoFechar(), router.navigate({ pathname: '/casa/pontos', params: { aba: 'liga' } }))} />
          {r.league > 0 ? <Botao titulo="Usar a moldura da liga" tipo="texto" onPress={() => (aoFechar(), router.navigate('/casa'))} /> : null}
        </View>
      </View>
    </Janela>
  );
}
