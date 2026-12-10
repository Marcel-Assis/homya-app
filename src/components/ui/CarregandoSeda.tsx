/* Carregando com a forma da tela (Gus 10/12/2026, redesenho etapa 2, print 21): blocos de vidro no lugar dos cartões, com o título já
   certo em cima, e uma frase do que está acontecendo. Nada de tela preta nem de roda girando. Os blocos pulsam de leve, e param com
   "menos movimento". Só desenho: o leitor de tela ouve só a frase. */
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { useMenosMovimento } from './Movimento';
import { Mya } from './mya';

/* a forma padrão: o cartão principal, a sugestão, o título de uma seção e três linhas */
const FORMA = [tam(118), tam(64), 'titulo', tam(56), tam(56), tam(56)] as const;

export function CarregandoSeda({ frase = 'Abrindo…' }: { frase?: string }) {
  const { cores } = useSeda();
  const menos = useMenosMovimento();
  const luz = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (menos) return;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(luz, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(luz, { toValue: 0.55, duration: 800, useNativeDriver: true }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [menos, luz]);
  return (
    <View style={s.pagina}>
      {/* a Mya pensando, com a frase ao lado, no alto (Gus 10/12/2026: "colocar a mya?"); a abertura do app segue com o "homya." */}
      <View style={s.topo}>
        <Mya tamanho={tam(56)} momento="pensando" parada={menos} />
        <Text accessibilityLiveRegion="polite" style={[s.frase, { color: cores['texto-suave'] }]}>
          {frase}
        </Text>
      </View>
      <Animated.View style={[s.pagina, { opacity: luz }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {FORMA.map((h, k) =>
          h === 'titulo' ? (
            <View key={k} style={[s.titulo, { backgroundColor: cores.superficie }]} />
          ) : (
            <View key={k} style={[s.bloco, { height: h, backgroundColor: cores.superficie, borderColor: cores.borda }]} />
          ),
        )}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { gap: ESPACO_SEDA[3] },
  bloco: { borderRadius: RAIO_SEDA.cartao, borderWidth: 1 },
  titulo: { height: tam(14), width: '40%', borderRadius: 7, marginTop: ESPACO_SEDA[3] },
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[1] },
  frase: { fontFamily: FONTE.regular, fontSize: tam(15) },
});
