/* A pessoa: a foto de perfil (v155), o emoji que ela escolheu (members.avatar, como no PWA: John 🦊 e Jane 🌻 não viram dois "J")
   ou a inicial na cor da paleta sobre o fundo suave dela, com o anel de luz no tom do nível (bordas/Borda.tsx): com uid, o nível vem
   dos números da casa; sem uid, de borda. A cor escolhida (escolha, ou members.border pelo uid) vale por cima do tom do nível. foto é o caminho no Storage (members.photo). No alto das telas, abre Eu. */
import { Image, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';
import { Texto } from './ui/Texto';
import { ComBorda } from './bordas/Borda';
import { useFoto } from '@/dados/foto';
import { useEscolhaDoAnel, useNivelDe } from '@/dados/perfil';

export function Avatar({ nome, tamanho = 36, borda, escolha, uid, parado, foto, emoji }: { nome: string; tamanho?: number; borda?: number | null; escolha?: number | null; uid?: string | null; parado?: boolean; foto?: string | null; emoji?: string | null }) {
  const url = useFoto(foto);
  const n = useNivelDe(uid);
  const daCasa = useEscolhaDoAnel(uid);
  const { cores } = useTema();
  const letra = tamanho >= 56 ? 'text-titulo' : 'text-rotulo';
  return (
    <ComBorda k={uid ? n : borda} escolha={escolha !== undefined ? escolha : uid && n == null ? null : daCasa} tamanho={tamanho} parado={parado}>
      <View style={{ width: tamanho, height: tamanho }} className="items-center justify-center">
        {/* tom sobre tom (Suave): o fundo suave da paleta com a letra na cor dela, que passa no AA em toda paleta e tema de cor */}
        <Svg width={tamanho} height={tamanho} style={{ position: 'absolute' }}>
          <Circle cx={tamanho / 2} cy={tamanho / 2} r={tamanho / 2} fill={cores.secondary} />
        </Svg>
        {url ? (
          <Image source={{ uri: url }} style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} accessibilityIgnoresInvertColors />
        ) : emoji ? (
          <Texto style={{ fontSize: Math.round(tamanho * 0.52), lineHeight: Math.round(tamanho * 0.66) }} accessibilityElementsHidden importantForAccessibility="no">
            {emoji}
          </Texto>
        ) : (
          <Texto className={`font-semi ${letra} text-secondary-foreground`}>{(nome.trim()[0] ?? '?').toUpperCase()}</Texto>
        )}
      </View>
    </ComBorda>
  );
}
