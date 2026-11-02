/* Sua semana e Seu mês como página (no lugar da janela, Gus 25/10): Semana · Mês no alto (?periodo=mes abre no mês) e voltar para
   o Eu. A semana é livre; o Seu mês é análise, do Plus (no Grátis, borrado com o convite por cima). Cada hábito abre a página dele. */
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Segmentado } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { Mes, Semana, type Periodo } from '@/components/eu/SuaSemana';
import { useHabitos } from '@/dados/habitos';
import { inicio } from '@/dados/regras/habitos';

export default function PaginaSemana() {
  const { periodo } = useLocalSearchParams<{ periodo?: string }>();
  const router = useRouter();
  const { ctx } = useHabitos();
  const travas = useTravas();
  const per: Periodo = periodo === 'mes' ? 'm' : 'w';
  const [k, setK] = useState<{ per: Periodo; k: string } | null>(null);
  if (!ctx) return null;
  const atual = inicio(per === 'w' ? 'week' : 'month', ctx.hoje),
    sel = k && k.per === per && k.k <= atual ? k.k : atual;
  const abrir = (id: string) => router.navigate({ pathname: '/habito/[id]', params: { id, de: 'semana' } });
  return (
    <Tela titulo={per === 'w' ? 'Sua semana' : 'Seu mês'} voltar={['Pessoal', '/eu']} aba="eu">
      <View className="mb-5">
        <Segmentado
          rotulo="Período"
          opcoes={[
            ['w', 'Semana'],
            ['m', 'Mês'],
          ]}
          valor={per}
          aoMudar={v => router.setParams({ periodo: v === 'm' ? 'mes' : 'semana' })}
        />
      </View>
      {per === 'w' ? (
        <Semana w={sel} c={ctx} atual={atual} aoTrocar={x => setK({ per, k: x })} aoAbrir={abrir} />
      ) : (
        <PreviaPlus titulo="O resumo do seu mês" motivo="O resumo do mês, com as tarefas, os dias ativos e cada hábito, é do Homya Plus." altura={travas.graficos ? 640 : undefined}>
          <Mes k={sel} c={ctx} atual={atual} aoTrocar={x => setK({ per, k: x })} aoAbrir={abrir} />
        </PreviaPlus>
      )}
    </Tela>
  );
}
