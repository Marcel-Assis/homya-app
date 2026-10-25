/* A marca do Homya: o símbolo (o H no desenho do T da Ticto) e o nome em Hanken Grotesk.
   O símbolo é um quadrado de canto pequeno com o H recortado, sempre em preto e branco (nunca com degradê dentro),
   e tem em volta uma margem livre do tamanho do canto (x = 22% do lado). Arquivos em homya-identidade. */
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';
import { Texto } from './ui/Texto';

/* o H: pernas de 15, barra de 10,5 e o corte diagonal onde a perna direita nasce da barra (quadrado de 100) */
export const SIMBOLO_H = 'M22 22H37V44.75H63V22H78V78H63V65L72.75 55.25H37V78H22Z';

export function Simbolo({ tamanho = 40, invertido }: { tamanho?: number; invertido?: boolean }) {
  const { cores } = useTema();
  const [fundo, letra] = invertido ? [cores.background, cores.foreground] : [cores.foreground, cores.background];
  return (
    /* o esconder do leitor de tela fica na View: no navegador, o Svg passaria essas props para o elemento e o React reclama */
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={tamanho} height={tamanho} viewBox="0 0 100 100">
        <Rect width={100} height={100} rx={6} fill={fundo} />
        <Path d={SIMBOLO_H} fill={letra} />
      </Svg>
    </View>
  );
}

export function Logo({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Homya" className="flex-row items-center" style={{ gap: tamanho * 0.3 }}>
      <Simbolo tamanho={tamanho} />
      <Texto style={{ fontFamily: FONTE.media, fontSize: tamanho * 0.78, lineHeight: tamanho, letterSpacing: -tamanho * 0.03 }}>homya</Texto>
    </View>
  );
}
