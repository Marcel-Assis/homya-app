/* O selo de uma liga: o escudo liso do PWA (shieldHtml em js/ranking.js), no degradê da marca (o mesmo de cada cor de gráfico,
   uma por liga, em ciclo; a Lenda no quente) em vez das cores de metal; a bloqueada fica cinza com o cadeado. Conquistada ganha
   o visto no canto. */
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Check } from 'lucide-react-native';

import { Icone } from '@/components/ui';
import { LIGA_TOPO } from '@/dados/regras/ligas';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const ESCUDO = 'M20 2 C26 4 31 5 35 5.5 C36.5 5.7 37 6.6 37 8 V20 C37 31 29 38.5 20 42 C11 38.5 3 31 3 20 V8 C3 6.6 3.5 5.7 5 5.5 C9 5 14 4 20 2 Z';
const BRILHO = 'M20 4.5 C25 6.2 29.5 7 33.5 7.6 C34.4 7.7 34.6 8.2 34.6 9 V15 C26 13 14 13 5.4 15 V9 C5.4 8.2 5.6 7.7 6.5 7.6 C10.5 7 15 6.2 20 4.5 Z';
const CADEADO = 'M16 23v-2.5a4 4 0 0 1 8 0V23M15 23h10v7H15z';
const CORES: Cor[] = ['grafico-1', 'grafico-3', 'grafico-4', 'grafico-2'];
export const corDaLiga = (i: number): Cor => (i >= LIGA_TOPO ? 'grafico-2' : CORES[i % CORES.length]);

export function Escudo({ liga, estado = 'atual', tamanho = 34 }: { liga: number; estado?: 'feita' | 'atual' | 'bloqueada'; tamanho?: number }) {
  const { cores } = useTema();
  const id = 'e' + useId().replace(/:/g, '');
  const [a, b] = degradeDe(cores, corDaLiga(liga));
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
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
                <Stop offset="0" stopColor={a} />
                <Stop offset="1" stopColor={b} />
              </LinearGradient>
            </Defs>
            <Path d={ESCUDO} fill={`url(#${id})`} />
            <Path d={BRILHO} fill={cores['capa-texto']} fillOpacity={0.22} />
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
