/* Os ícones do menu de baixo, no traço da identidade Suave (Gus, 01/11): o mesmo traço de 2 px, pontas e cantos redondos,
   do Lucide que o resto do app usa, no lugar das formas cheias e escuras do estilo Ticto. Fechada, o traço em cinza;
   aberta, o traço na cor de destaque com o miolo em tom sobre tom (a cor a 16%), sem degradê.
   O Hoje continua o H do símbolo (Gus, 21/10), agora só o contorno. */
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { SIMBOLO_H } from '@/components/Logo';
import { useTema } from '@/tema/TemaProvider';

export type NomeIcone = 'hoje' | 'eu' | 'metas' | 'casa' | 'dinheiro' | 'mais';

/* o H do símbolo com uns 17 de altura no quadro de 24, com folga para o traço */
const QUADRO_H = '8 8 84 84';
/* 2 px no quadro de 24 = 7 no quadro do H (84) */
const TRACO_H = 7;
type Props = { nome: NomeIcone; aberta?: boolean; tamanho?: number; cor?: string };

export function IconeHomya({ nome, aberta = false, tamanho = 24, cor }: Props) {
  const { cores } = useTema();
  const tinta = cor ?? (aberta ? cores.primary : cores['muted-foreground']);
  /* o miolo da aba aberta: a mesma cor, bem clara (tom sobre tom) */
  const miolo = aberta ? tinta : 'none';
  const p = { stroke: tinta, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const m = { fill: miolo, fillOpacity: 0.16, stroke: 'none' };
  if (nome === 'hoje')
    return (
      <Svg width={tamanho} height={tamanho} viewBox={QUADRO_H}>
        <Path d={SIMBOLO_H} {...p} strokeWidth={TRACO_H} fill={miolo} fillOpacity={0.16} />
      </Svg>
    );
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
      {nome === 'eu' ? (
        /* a pessoa (o User do Lucide) */
        <G>
          <Circle cx={12} cy={8} r={4.5} {...m} />
          <Circle cx={12} cy={8} r={4.5} {...p} />
          <Path d="M19.5 21v-1.5a4.5 4.5 0 0 0-4.5-4.5H9a4.5 4.5 0 0 0-4.5 4.5V21" {...p} />
        </G>
      ) : nome === 'casa' ? (
        /* a casa com a porta (o House do Lucide) */
        <G>
          <Path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" {...m} />
          <Path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" {...p} />
          <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" {...p} />
        </G>
      ) : nome === 'metas' ? (
        /* a bandeira (o Flag do Lucide) */
        <G>
          <Path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" {...m} />
          <Path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" {...p} />
          <Path d="M4 22v-7" {...p} />
        </G>
      ) : nome === 'dinheiro' ? (
        /* a carteira (o Wallet do Lucide) */
        <G>
          <Rect x={3} y={5} width={18} height={15} rx={2} {...m} />
          <Path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" {...p} />
          <Path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" {...p} />
        </G>
      ) : (
        /* o + em traço de pontas redondas (Gus, 26/10) */
        <Path d="M12 5v14M5 12h14" fill="none" stroke={tinta} strokeWidth={2.6} strokeLinecap="round" />
      )}
    </Svg>
  );
}
