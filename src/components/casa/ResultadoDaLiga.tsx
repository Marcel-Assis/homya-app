/* O fechamento da semana da liga (v236; antes o mês, Gus 01/11), uma vez, na primeira abertura de segunda a quarta: a liga a que a
   casa chegou, o lugar e quem subiu e desceu. Some no botão ou no X e não volta na mesma semana. */
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Escudo } from '@/components/casa/Escudo';
import { Botao, Janela, Texto } from '@/components/ui';
import type { MesDaLiga } from '@/dados/liga';

export function ResultadoDaLiga({ r, aoFechar }: { r: MesDaLiga | null; aoFechar: () => void }) {
  const router = useRouter();
  if (!r) return null;
  return (
    <Janela aberta titulo="Liga da semana" aoFechar={aoFechar}>
      <View className="items-center gap-3 px-2 pb-2 pt-6">
        <Escudo liga={r.league} tamanho={96} />
        <Texto estilo="titulo" className="mt-3 text-center">
          {r.titulo}
        </Texto>
        <Texto tom="suave" className="text-center">
          {r.frase}
        </Texto>
        <View className="mt-4 w-full gap-2">
          <Botao titulo="Ver a liga desta semana" onPress={() => (aoFechar(), router.navigate('/casa/liga'))} />
          {r.league > 0 ? <Botao titulo="Usar a moldura da liga" tipo="texto" onPress={() => (aoFechar(), router.navigate('/casa'))} /> : null}
        </View>
      </View>
    </Janela>
  );
}
