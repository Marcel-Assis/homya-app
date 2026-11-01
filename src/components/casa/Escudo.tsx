/* O selo de uma liga: o escudo liso do PWA (shieldHtml em js/ranking.js), liso na cor do nome da liga (Gus, 01/11) e com o número; a bloqueada fica cinza com o cadeado. Conquistada ganha
   o visto no canto. */
import { View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { Check } from 'lucide-react-native';

import { Icone } from '@/components/ui';
import { corDaLiga } from '@/dados/regras/ligas';
import { useTema } from '@/tema/TemaProvider';

const ESCUDO = 'M20 2 C26 4 31 5 35 5.5 C36.5 5.7 37 6.6 37 8 V20 C37 31 29 38.5 20 42 C11 38.5 3 31 3 20 V8 C3 6.6 3.5 5.7 5 5.5 C9 5 14 4 20 2 Z';
const CADEADO = 'M16 23v-2.5a4 4 0 0 1 8 0V23M15 23h10v7H15z';
export { corDaLiga };

export function Escudo({ liga, estado = 'atual', tamanho = 34 }: { liga: number; estado?: 'feita' | 'atual' | 'bloqueada'; tamanho?: number }) {
  const { cores } = useTema();
  const h = Math.round(tamanho * 1.1);
  return (
    <View style={{ width: tamanho, height: h }} importantForAccessibility="no-hide-descendants">
      <Svg width={tamanho} height={h} viewBox="0 0 40 44">
        {estado === 'bloqueada' ? (
          <>
            <Path d={ESCUDO} fill={cores.muted} stroke={cores.border} strokeWidth={1.2} />
            <Path d={CADEADO} fill="none" stroke={cores['muted-foreground']} strokeWidth={1.6} strokeLinejoin="round" />
          </>
        ) : (
          <>
            <Path d={ESCUDO} fill={cores[corDaLiga(liga)]} />
            {/* o número da liga (1 a 10), para a ordem se ler sem saber os nomes; some no escudo bem pequeno */}
            {tamanho >= 24 ? (
              <SvgText x={20} y={27.5} textAnchor="middle" fontSize={liga >= 9 ? 12 : 14} fontWeight="600" fill={cores['liga-texto']}>
                {String(liga + 1)}
              </SvgText>
            ) : null}
          </>
        )}
      </Svg>
      {estado === 'feita' ? (
        <View className="absolute -bottom-0.5 -right-0.5 h-4 w-4 items-center justify-center rounded-full bg-success">
          <Icone icone={Check} cor="capa-texto" tamanho={10} />
        </View>
      ) : null}
    </View>
  );
}
