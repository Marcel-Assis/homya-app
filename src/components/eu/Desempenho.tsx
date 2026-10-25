/* O bloco Desempenho do hábito (perfHtml do PWA): o período (7 dias, 8 semanas, 6 meses), três números (média, melhor e constância)
   e as barras com a linha do alvo e a média tracejada. Sem nenhum registro no período, não aparece. */
import { useState } from 'react';
import { View } from 'react-native';

import { Barras, FioDoAlto, Segmentado, Texto } from '@/components/ui';
import { hojeStr, semEmojis } from '@/lib/datas';
import { desempenho, FAIXAS, type Faixa, type PerfOpts } from '@/dados/regras/habitos';
import { useTema } from '@/tema/TemaProvider';
import { corDaFatia } from '@/components/ui';
import { PreviaPlus } from './Plus';

export function Desempenho({ o }: { o: PerfOpts }) {
  const [faixa, setFaixa] = useState<Faixa | undefined>(undefined);
  const { cores } = useTema();
  const D = desempenho(o, faixa, hojeStr());
  if (!D) return null;
  return (
    <View className="mb-6">
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
        Desempenho
      </Texto>
      {/* no Grátis, o desempenho aparece borrado com o convite do Plus por cima */}
      <PreviaPlus titulo="Média, melhor dia e constância" motivo="O desempenho e os gráficos dos hábitos são do Homya Plus.">
        <View className="overflow-hidden rounded-lg border border-border bg-card p-4">
          <FioDoAlto />
          {D.faixas.length > 1 ? (
            <View className="mb-4">
              <Segmentado
                rotulo="Período do gráfico"
                opcoes={D.faixas.map(f => [f, FAIXAS[f]] as [Faixa, string])}
                valor={D.faixa}
                aoMudar={setFaixa}
              />
            </View>
          ) : null}
          <View className="mb-4 flex-row gap-2">
            {D.numeros.map(n => (
              <View
                key={n.rotulo}
                className="flex-1"
                accessible
                accessibilityLabel={`${n.rotulo}: ${semEmojis(String(n.v))}${n.sub ? `, ${n.sub}` : ''}`}>
                <Texto estilo="corpo" className="font-semi" numberOfLines={1} adjustsFontSizeToFit>
                  {semEmojis(String(n.v))}
                </Texto>
                <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
                  {n.rotulo}
                </Texto>
                {n.sub ? (
                  <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                    {n.sub}
                  </Texto>
                ) : null}
              </View>
            ))}
          </View>
          <Barras key={D.faixa} itens={D.barras} media={D.media} alvo={D.alvo || undefined} rotulo={o.rotulo || 'Por período'} />
          {o.legenda?.length ? (
            <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
              {o.legenda.map(([n, c]) => (
                <View key={n} className="flex-row items-center gap-1.5">
                  <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: corDaFatia(cores, c - 1) }} />
                  <Texto estilo="detalhe" tom="suave">
                    {n}
                  </Texto>
                </View>
              ))}
            </View>
          ) : null}
          <Texto estilo="detalhe" tom="suave" className="mt-3">
            {D.alvo ? 'A linha cheia é o alvo; a tracejada, a média.' : 'A linha tracejada é a média.'}
          </Texto>
        </View>
      </PreviaPlus>
    </View>
  );
}
