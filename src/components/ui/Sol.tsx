/* O sol da marca, como na capa do brand book da Ticto: uma luz desfocada (laranja → magenta → índigo) que some aos
   poucos, sem borda nenhuma. "capa" nasce de baixo, dentro de um cartão preto; "tela" cobre o fundo do Entrar.
   Fica atrás do conteúdo e não recebe toque. */
import { useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';

/* muitas paradas, caindo devagar: é o que deixa a luz sem contorno */
const QUEDA: [number, number][] = [
  [0, 1],
  [0.2, 0.95],
  [0.38, 0.8],
  [0.52, 0.58],
  [0.66, 0.34],
  [0.8, 0.14],
  [0.92, 0.04],
  [1, 0],
];

export function Sol({ forma = 'capa' }: { forma?: 'capa' | 'tela' }) {
  const { cores, modo } = useTema();
  const id = useId().replace(/:/g, '');
  const forca = forma === 'tela' && modo === 'claro' ? 0.45 : 1;
  /* cada parada mistura a cor do ponto (laranja no centro, magenta no meio, índigo na borda) com a queda da luz */
  const cor = (o: number) => (o < 0.3 ? cores['brilho-4'] : o < 0.55 ? cores['brilho-2'] : cores['brilho-1']);
  const capa = forma === 'capa';
  /* em pixels, medidos na tela: no iPhone, o desenho em "100%" e o degradê em porcentagem ficavam mais curtos que o
     cartão e cortavam a luz numa faixa reta antes do fim (1º build do TestFlight) */
  const [t, setT] = useState({ w: 0, h: 0 });
  const { w, h } = t;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== w || height !== h) setT({ w: width, h: height });
      }}>
      {w > 0 && h > 0 ? (
        <Svg width={w} height={h}>
          <Defs>
            <RadialGradient
              id={id}
              gradientUnits="userSpaceOnUse"
              cx={w * (capa ? 0.45 : 0.78)}
              cy={h * (capa ? 1.15 : 0.08)}
              rx={w * (capa ? 0.85 : 1.1)}
              ry={h * (capa ? 0.95 : 0.7)}>
              {QUEDA.map(([o, a]) => (
                <Stop key={o} offset={o} stopColor={cor(o)} stopOpacity={a * forca} />
              ))}
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={h} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}
