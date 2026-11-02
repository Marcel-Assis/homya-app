/* A página do exercício (Hevy, Strong): as séries de hoje no alto e cada vez que ele foi feito (só o mês atual no Grátis);
   o recorde, o melhor volume e o gráfico da evolução são do Plus. Voltar leva para o treino. */
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Bloco, Blocos, Grupo, Linha } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { SeriesDoExercicio } from '@/components/eu/Registrar';
import { useHabitos } from '@/dados/habitos';
import { fmt } from '@/dados/regras/habitos';
import { nomeDoExercicio, recordeDe, series, todosDoTreino } from '@/dados/regras/habitos/treino';
import { curto } from '@/lib/datas';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { porItem } from '@/lib/porItem';

function PaginaExercicio() {
  const { id, ex } = useLocalSearchParams<{ id: string; ex: string }>();
  const router = useRouter();
  const { ctx } = useHabitos();
  const travas = useTravas();
  const g = ctx?.habitos.find(x => x.id === id);
  if (!ctx || !g || !ex) return null;
  const T = todosDoTreino(g, ctx)
    .filter(x => x.ex === ex)
    .sort((a, b) => b.dia.localeCompare(a.dia));
  const L = travas.histDesde ? T.filter(x => x.dia >= travas.histDesde!) : T;
  const rec = recordeDe(g, ctx, ex);
  const melhorVol = Math.max(0, ...T.map(x => x.vol));
  const sair = () => (router.canGoBack() ? router.back() : router.navigate({ pathname: '/habito/[id]', params: { id: g.id } }));
  return (
    <Tela titulo={nomeDoExercicio(g, ex)} voltar={[g.title, `/habito/${g.id}` as never]} aba="eu">
      <SeriesDoExercicio key={ex} g={g} c={ctx} ex={ex} aoSair={sair} />
      {<PreviaPlus titulo="Recorde e melhor volume" motivo="Os recordes de cada exercício são do Homya Plus.">
        <View className="mb-6">
          <Blocos>
            <Bloco className="w-[48.25%]" rotulo="Recorde" valor={rec ? `${fmt(rec)} kg` : '—'} detalhe="maior peso" quente />
            <Bloco className="w-[48.25%]" rotulo="Melhor volume" valor={melhorVol ? `${fmt(Math.round(melhorVol))} kg` : '—'} detalhe="num treino" />
          </Blocos>
        </View>
      </PreviaPlus>}
      {L.length ? (
        <Grupo rotulo="Cada vez que fez">
          {L.map(x => (
            <Linha key={x.id} titulo={curto(x.dia)} detalhe={series(x)} valor={`${fmt(Math.round(x.vol))} kg`} />
          ))}
        </Grupo>
      ) : null}
      {T.length > L.length ? <LinhaPlus titulo={`Mais ${T.length - L.length} vezes antigas com o Plus`} motivo={FRASE_HISTORICO} /> : null}
    </Tela>
  );
}

export default porItem(PaginaExercicio, 'id', 'ex');
