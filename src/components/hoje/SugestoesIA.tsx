/* Sugestões no Hoje (Gus 04/12): o que a IA pode resolver agora, numa linha cada, com a ação de texto à direita, em texto suave com › como os outros links da Seda (Gus 07/12, opção B). O toque abre o chat
   com o pedido já enviado. Na Homya Seda: CartaoVidro, sem botão colorido; só com a IA liberada e quando há o que sugerir.
   As regras ficam em src/dados/regras/sugestoesIA.ts. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { CartaoVidro } from '@/components/ui';
import type { SugestaoIA } from '@/dados/regras/sugestoesIA';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function SugestoesIA({ itens }: { itens: SugestaoIA[] }) {
  const router = useRouter();
  const { cores } = useSeda();
  if (!itens.length) return null;
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>A IA PODE RESOLVER</Text>
      {itens.map((x, i) => (
        <Pressable
          key={x.id}
          accessibilityRole="button"
          accessibilityLabel={`${x.frase}. ${x.acao} com a IA`}
          onPress={() => router.push({ pathname: '/pedir', params: { pedido: x.pedido, vez: String(Date.now()) } })}
          style={[s.linha, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cores.linha } : null]}>
          <Text style={[s.frase, { color: cores.texto }]} numberOfLines={2}>{x.frase}</Text>
          <View style={s.acao}>
            <Text style={[s.acaoTexto, { color: cores['texto-suave'] }]}>{`${x.acao} ›`}</Text>
          </View>
        </Pressable>
      ))}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular, marginBottom: ESPACO_SEDA[2] },
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: ESPACO_SEDA.toque + ESPACO_SEDA[2], gap: ESPACO_SEDA[3] },
  frase: { flex: 1, fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  acao: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  acaoTexto: { fontSize: tam(15), fontFamily: FONTE.media },
});
