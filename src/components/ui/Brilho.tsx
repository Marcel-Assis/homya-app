/* Os círculos da marca, como no manual da Ticto: círculo de borda nítida, cheio de degradê, que some no preto de um lado.
   O frio (índigo → magenta) e o quente (rosa → laranja) podem se sobrepor, com transparência. Ficam atrás do conteúdo,
   presos ao alto da tela, e não recebem toque. Nunca um véu borrado. */
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';

type Forma = 'entrar' | 'topo';

export function Brilho({ forma = 'topo', altura = 420 }: { forma?: Forma; altura?: number }) {
  const { cores, modo } = useTema();
  const id = useId().replace(/:/g, '');
  const fundo = cores.background;
  const forca = modo === 'escuro' ? 1 : 0.85;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: altura, bottom: undefined, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 375 ${altura}`} preserveAspectRatio="xMaxYMin slice">
        <Defs>
          <LinearGradient id={`${id}f`} x1="0.85" y1="0" x2="0.15" y2="1">
            <Stop offset="0" stopColor={cores['brilho-2']} stopOpacity={forca} />
            <Stop offset="0.5" stopColor={cores['brilho-1']} stopOpacity={forca} />
            <Stop offset="1" stopColor={fundo} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`${id}q`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={cores['brilho-3']} stopOpacity={0.9 * forca} />
            <Stop offset="0.55" stopColor={cores['brilho-4']} stopOpacity={0.75 * forca} />
            <Stop offset="1" stopColor={fundo} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {forma === 'entrar' ? (
          <>
            <Circle cx={320} cy={40} r={180} fill={`url(#${id}f)`} />
            <Circle cx={70} cy={-50} r={105} fill={`url(#${id}q)`} />
          </>
        ) : (
          <Circle cx={340} cy={-20} r={150} fill={`url(#${id}f)`} />
        )}
      </Svg>
    </View>
  );
}
