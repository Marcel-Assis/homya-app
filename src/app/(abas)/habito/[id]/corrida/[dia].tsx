/* A página de uma corrida (Strava): a distância, o tempo e o ritmo do dia, contra o ritmo médio dos últimos 30 dias (a comparação é do Plus), e Apagar com
   Desfazer. Voltar leva para a corrida. */
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Trash2 } from 'lucide-react-native';

import { Bloco, Blocos, Capa, Grupo, Linha, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useTravas } from '@/components/eu/Plus';
import { diaCurto } from '@/components/eu/PaginaCorrida';
import { useHabitos } from '@/dados/habitos';
import { num } from '@/dados/regras/habitos';
import { corridas, km, ritmoDoMes, ritmoSeg, segParaRitmo, tempoComoSeDigita } from '@/dados/regras/habitos/corrida';
import { porItem } from '@/lib/porItem';

function PaginaCorrida() {
  const { id, dia } = useLocalSearchParams<{ id: string; dia: string }>();
  const router = useRouter();
  const { ctx, apagarRegistro } = useHabitos();
  const aviso = useAviso();
  const travas = useTravas();
  const g = ctx?.habitos.find(x => x.id === id);
  const e = g && ctx ? corridas(g, ctx).find(x => x.on_day === dia) : null;
  if (!ctx || !g) return null;
  const voltar: [string, never] = [g.title, `/habito/${g.id}` as never];
  if (!e)
    return (
      <Tela titulo="Corrida" voltar={voltar} aba="eu">
        <Texto tom="suave">Esta corrida foi apagada.</Texto>
      </Tela>
    );
  const min = num(e.note),
    k = num(e.amount),
    r = ritmoSeg(min, k),
    media = ritmoDoMes(g, ctx).p1;
  const apagar = () => {
    const desfazer = apagarRegistro(e);
    router.canGoBack() ? router.back() : router.navigate(voltar[1]);
    aviso(`Corrida de ${km(k)} apagada`, { desfazer });
  };
  return (
    <Tela titulo={diaCurto(e.on_day)} voltar={voltar} aba="eu">
      <Capa className="mb-5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Distância
        </Texto>
        <Texto estilo="tituloGrande" className="mt-2 text-capa-texto">
          {km(k)}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {r ? `${segParaRitmo(r)} por km` : 'sem o tempo anotado'}
        </Texto>
      </Capa>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Tempo" valor={min ? tempoComoSeDigita(min) : '—'} detalhe={min ? 'min:seg' : 'não anotado'} />
          <Bloco
            className="w-[48.25%]"
            rotulo="Ritmo"
            valor={r ? segParaRitmo(r) : '—'}
            detalhe={
              r && media && !travas.graficos
                ? r < media
                  ? `${segParaRitmo(media - r)} mais rápido que a média`
                  : r > media
                    ? `${segParaRitmo(r - media)} mais lento que a média`
                    : 'na média'
                : 'por km'
            }
            quente
          />
        </Blocos>
      </View>
      <Grupo>
        <Linha titulo="Apagar a corrida" icone={Trash2} perigo aoTocar={apagar} />
      </Grupo>
    </Tela>
  );
}

export default porItem(PaginaCorrida, 'id', 'dia');
