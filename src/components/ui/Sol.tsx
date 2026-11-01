/* O sol da marca, como na capa do brand book da Ticto: uma luz desfocada (laranja → magenta → índigo) que some aos
   poucos, sem borda nenhuma. "capa" nasce de baixo, dentro de um cartão preto; "tela" cobre o fundo do Entrar.
   Fica atrás do conteúdo e não recebe toque. */
import { useId } from 'react';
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
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx={capa ? '45%' : '78%'} cy={capa ? '115%' : '8%'} rx={capa ? '85%' : '110%'} ry={capa ? '95%' : '70%'}>
            {QUEDA.map(([o, a]) => (
              <Stop key={o} offset={o} stopColor={cor(o)} stopOpacity={a * forca} />
            ))}
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/* A luz do alto da tela (Suave, Gus 01/11, inspirado no Lóvi): um brilho suave de manhã (amarelo no meio, lilás e rosa nas
   pontas) atrás do título, que some antes da lista começar. Fica atrás de tudo e não recebe toque. */
export function LuzDoAlto({ altura = 340 }: { altura?: number }) {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  const mancha = (k: string, cx: string, cy: string, cor: string) => (
    <RadialGradient id={id + k} cx={cx} cy={cy} rx="45%" ry="60%">
      {QUEDA.map(([o, a]) => (
        <Stop key={o} offset={o} stopColor={cor} stopOpacity={a * 0.9} />
      ))}
    </RadialGradient>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: altura }}>
      <Svg width="100%" height="100%">
        <Defs>
          {mancha('a', '12%', '25%', cores['luz-2'])}
          {mancha('b', '92%', '30%', cores['luz-3'])}
          {mancha('c', '52%', '18%', cores['luz-1'])}
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}a)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}b)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}c)`} />
      </Svg>
    </View>
  );
}
