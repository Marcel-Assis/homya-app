/* A pessoa: a foto de perfil (v155), o emoji que ela escolheu (members.avatar, como no PWA: John 🦊 e Jane 🌻 não viram dois "J")
   ou a inicial em branco sobre o degradê frio da marca, com a borda que ela escolheu
   (bordas/Borda.tsx). foto é o caminho no Storage (members.photo). No alto das telas, abre Eu. */
import { useId } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';
import { Texto } from './ui/Texto';
import { ComBorda } from './bordas/Borda';
import { useFoto } from '@/dados/foto';

export function Avatar({ nome, tamanho = 36, borda, parado, foto, emoji }: { nome: string; tamanho?: number; borda?: number | null; parado?: boolean; foto?: string | null; emoji?: string | null }) {
  const url = useFoto(foto);
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  const letra = tamanho >= 56 ? 'text-titulo' : 'text-rotulo';
  return (
    <ComBorda k={borda} tamanho={tamanho} parado={parado}>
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
        {url ? (
          <Image source={{ uri: url }} style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} accessibilityIgnoresInvertColors />
        ) : emoji ? (
          <Texto style={{ fontSize: Math.round(tamanho * 0.52), lineHeight: Math.round(tamanho * 0.66) }} accessibilityElementsHidden importantForAccessibility="no">
            {emoji}
          </Texto>
        ) : (
          /* branco sobre o degradê: igual nos dois temas */
          <Texto className={`font-semi ${letra} text-capa-texto`}>{(nome.trim()[0] ?? '?').toUpperCase()}</Texto>
        )}
      </View>
    </ComBorda>
  );
}
