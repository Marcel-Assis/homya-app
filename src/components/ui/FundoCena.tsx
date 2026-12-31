/* O fundo da cena de apresentação: o verde em degradê dos prints das lojas, com uma luz larga que vem do canto de baixo
   (CENA_SEDA, src/tema/seda.ts). Verde nos dois temas, mais fundo no escuro. Ocupa a caixa onde está; quem usa põe os textos
   em CENA_SEDA[modo].texto e textoSuave. */
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CENA_SEDA, type ModoSeda } from '@/tema/seda';

export function FundoCena({ modo }: { modo: ModoSeda }) {
  const id = useId().replace(/:/g, '');
  const c = CENA_SEDA[modo];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.ate }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`${id}fundo`} x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor={c.de} />
            <Stop offset="1" stopColor={c.ate} />
          </LinearGradient>
          <RadialGradient id={`${id}luz`} cx="1" cy="0.85" r="0.9">
            <Stop offset="0" stopColor={c.luz} stopOpacity={0.55} />
            <Stop offset="1" stopColor={c.luz} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}fundo)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}luz)`} />
      </Svg>
    </View>
  );
}
