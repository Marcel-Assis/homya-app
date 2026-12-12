/* Sua evolução no Pessoal (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia, DEC-M-126): cada pessoa comparada só
   com ela mesma ("12% mais água que na semana passada", "tudo pago em dia há 3 meses"). Só aparece o que melhorou ou ficou igual;
   ninguém da casa vê. A frase do cartão é do Grátis; a lista completa é do Plus (análise é do Plus, DEC-M-064): no Grátis, a
   primeira linha à vista e as outras apagadas, com o convite que mostra o que a pessoa perde. Regras em src/dados/regras/voltar.ts. */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Droplet, Moon, Receipt, Sparkles, TrendingUp, type LucideIcon } from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { DivisorSeda } from '@/components/ui/SedaLista';
import { useTravas } from '@/components/eu/Plus';
import { useDados } from '@/dados/dados';
import { evolucao, type Evolucao } from '@/dados/regras/voltar';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const ICONES: Record<Evolucao['icone'], LucideIcon> = { droplet: Droplet, moon: Moon, receipt: Receipt, sparkles: Sparkles, trend: TrendingUp };

export function useEvolucao() {
  const { dados, eu } = useDados();
  return useMemo(
    () =>
      eu
        ? evolucao({ eu, hoje: hojeStr(), conclusoes: dados.conclusoes, habitos: dados.habitos, entradas: dados.entradas, contas: dados.contas, pagamentos: dados.pagamentosHarmonia, fechados: dados.perfil.fechados })
        : [],
    [eu, dados.conclusoes, dados.habitos, dados.entradas, dados.contas, dados.pagamentosHarmonia, dados.perfil.fechados],
  );
}

/* a frase do cartão principal: "↑ 12% mais água que na semana passada." */
export function FraseDaEvolucao({ frase }: { frase: string }) {
  const { cores } = useSeda();
  return <Text style={[s.frase, { color: cores.texto }]}>{`↑ ${frase}`}</Text>;
}

export function SuaEvolucao({ itens }: { itens: Evolucao[] }) {
  const { cores } = useSeda();
  const { gratis } = useTravas();
  const router = useRouter();
  if (!itens.length) return null;
  const lista = itens.slice(0, 4);
  return (
    <View style={s.bloco}>
      <View style={s.cabeca}>
        <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
          Sua evolução
        </Text>
        <Text style={[s.so, { color: cores['texto-suave'] }]}>Só você vê</Text>
      </View>
      <CartaoVidro>
        {lista.map((x, i) => {
          const I = ICONES[x.icone];
          const apagado = gratis && i > 0;
          return (
            <View key={x.id} style={apagado ? s.apagado : undefined} importantForAccessibility={apagado ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={apagado}>
              {i ? <DivisorSeda /> : null}
              <View style={s.linha}>
                <View style={[s.icone, { borderColor: cores.borda }]}>
                  <I color={cores.texto} size={tam(18)} strokeWidth={2} />
                </View>
                <View style={s.textos}>
                  <Text style={[s.titulo, { color: cores.texto }]}>{x.titulo}</Text>
                  <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{x.detalhe}</Text>
                </View>
              </View>
            </View>
          );
        })}
        {gratis && lista.length > 1 ? (
          <>
            <DivisorSeda />
            <Pressable accessibilityRole="button" accessibilityLabel="Ver toda a sua evolução no Homya Plus" onPress={() => router.push('/eu/plus')} style={s.plus}>
              <Text style={[s.titulo, { color: cores.texto }]}>{`Ver ${lista.length - 1 === 1 ? 'a outra' : `as outras ${lista.length - 1}`} no Plus`}</Text>
            </Pressable>
          </>
        ) : null}
      </CartaoVidro>
    </View>
  );
}

const s = StyleSheet.create({
  bloco: { gap: ESPACO_SEDA[2] },
  cabeca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: ESPACO_SEDA.toque },
  secao: { fontSize: tam(18), fontFamily: FONTE.media },
  so: { fontSize: tam(13), fontFamily: FONTE.regular },
  frase: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, paddingVertical: ESPACO_SEDA[2] },
  icone: { width: tam(36), height: tam(36), borderRadius: RAIO_SEDA.cartao / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1 },
  titulo: { fontFamily: FONTE.regular, fontSize: tam(15) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
  apagado: { opacity: 0.38 },
  plus: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
});
