/* A pessoa: a inicial em branco sobre o degradê frio da marca. No alto das telas, abre Eu. */
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';
import { Texto } from './ui/Texto';

export function Avatar({ nome, tamanho = 36 }: { nome: string; tamanho?: number }) {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  return (
    <View style={{ width: tamanho, height: tamanho }} className="items-center justify-center">
      <Svg width={tamanho} height={tamanho} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={cores['brilho-2']} />
            <Stop offset="1" stopColor={cores['brilho-1']} />
          </LinearGradient>
        </Defs>
        <Circle cx={tamanho / 2} cy={tamanho / 2} r={tamanho / 2} fill={`url(#${id})`} />
      </Svg>
      {/* branco sobre o degradê: igual nos dois temas */}
      <Texto className="font-semi text-rotulo text-capa-texto">{(nome.trim()[0] ?? '?').toUpperCase()}</Texto>
    </View>
  );
}
