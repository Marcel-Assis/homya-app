/* O resultado da semana da liga (Gus, 01/11), uma vez, na primeira abertura da semana nova (a "cerimônia" que hoje não existe:
   a casa sobe ou cai em silêncio). Subiu: o escudo novo e a moldura que a casa ganhou. Caiu: sem bronca, o que fazer nesta semana.
   Ficou: a posição e a próxima meta. Some no botão ou no X e não volta na mesma semana. */
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Escudo } from '@/components/casa/Escudo';
import { Botao, Janela, Texto } from '@/components/ui';
import { nomeDaLiga, type Resultado } from '@/dados/regras/ligas';

const TEXTO: Record<Resultado['tipo'], (r: Resultado) => [string, string]> = {
  subiu: r => [`A casa subiu para a Liga ${nomeDaLiga(r.para)}`, `${r.pos ? `Vocês terminaram em ${r.pos}º e ganharam` : 'Vocês ganharam'} a moldura ${nomeDaLiga(r.para)} para a foto da casa. Nesta semana, o grupo é novo e mais forte.`],
  caiu: r => [`A casa voltou para a Liga ${nomeDaLiga(r.para)}`, 'Semana corrida acontece. Os primeiros do grupo sobem de novo no domingo: uma tarefa por dia de cada um já ajuda.'],
  ficou: r => [`A casa continua na Liga ${nomeDaLiga(r.para)}`, `Vocês terminaram em ${r.pos}º. Nesta semana, os primeiros do grupo sobem para a ${nomeDaLiga(r.para + 1)}.`],
};

export function ResultadoDaLiga({ r, aoFechar }: { r: Resultado | null; aoFechar: () => void }) {
  const router = useRouter();
  if (!r) return null;
  const [titulo, frase] = TEXTO[r.tipo](r);
  return (
    <Janela aberta titulo="Liga da semana" aoFechar={aoFechar}>
      <View className="items-center gap-3 px-2 pb-2 pt-6">
        <Escudo liga={r.para} tamanho={96} />
        <Texto estilo="titulo" className="mt-3 text-center">
          {titulo}
        </Texto>
        <Texto tom="suave" className="text-center">
          {frase}
        </Texto>
        <View className="mt-4 w-full gap-2">
          <Botao titulo="Ver a liga desta semana" onPress={() => (aoFechar(), router.navigate({ pathname: '/casa/pontos', params: { aba: 'liga' } }))} />
          {r.tipo === 'subiu' ? <Botao titulo="Usar a moldura nova" tipo="texto" onPress={() => (aoFechar(), router.navigate('/casa'))} /> : null}
        </View>
      </View>
    </Janela>
  );
}
