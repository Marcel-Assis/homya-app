/* As esferas da marca, como no manual da Ticto: luz que nasce de um lado do círculo e se apaga em direção à borda,
   sem contorno duro. O frio (magenta → índigo) e o quente (laranja → rosa) podem se sobrepor, com transparência.
   Ficam atrás do conteúdo, presas ao alto da tela, e não recebem toque. */
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';

type Forma = 'entrar' | 'topo';

export function Brilho({ forma = 'topo', altura = 420 }: { forma?: Forma; altura?: number }) {
  const { cores, modo } = useTema();
  const id = useId().replace(/:/g, '');
  const forca = modo === 'escuro' ? 0.95 : 0.6;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: altura, bottom: undefined, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 375 ${altura}`} preserveAspectRatio="xMaxYMin slice">
        <Defs>
          {/* a luz entra pelo alto da esfera e some antes da borda */}
          <RadialGradient id={`${id}f`} cx="50%" cy="50%" r="50%" fx="62%" fy="30%">
            <Stop offset="0" stopColor={cores['brilho-2']} stopOpacity={forca} />
            <Stop offset="0.45" stopColor={cores['brilho-1']} stopOpacity={forca * 0.85} />
            <Stop offset="0.8" stopColor={cores['brilho-1']} stopOpacity={forca * 0.35} />
            <Stop offset="1" stopColor={cores['brilho-1']} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`${id}q`} cx="50%" cy="50%" r="50%" fx="40%" fy="35%">
            <Stop offset="0" stopColor={cores['brilho-4']} stopOpacity={forca * 0.9} />
            <Stop offset="0.5" stopColor={cores['brilho-3']} stopOpacity={forca * 0.6} />
            <Stop offset="1" stopColor={cores['brilho-3']} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {forma === 'entrar' ? (
          <>
            <Circle cx={310} cy={40} r={210} fill={`url(#${id}f)`} />
            <Circle cx={60} cy={-30} r={130} fill={`url(#${id}q)`} />
          </>
        ) : (
          <Circle cx={330} cy={-30} r={190} fill={`url(#${id}f)`} />
        )}
      </Svg>
    </View>
  );
}
