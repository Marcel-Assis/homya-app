/* Os ícones próprios do menu, no desenho do símbolo H: forma cheia, um canto cortado a 45° e raio pequeno.
   O Hoje é o próprio símbolo (pedido do Gus, 21/10). Aba fechada: só o traço; aberta: a forma cheia com o degradê frio da marca. */
import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { SIMBOLO_H } from '@/components/Logo';
import { useTema } from '@/tema/TemaProvider';

export type NomeIcone = 'hoje' | 'tarefas' | 'eu' | 'casa' | 'dinheiro' | 'mais';

type Props = { nome: NomeIcone; aberta?: boolean; tamanho?: number; cor?: string };

export function IconeHomya({ nome, aberta = false, tamanho = 24, cor }: Props) {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  const tinta = cor ?? cores['muted-foreground'];
  /* cheio: o degradê; traço: a cor do texto. O corte (a faixa do cartão, o H) usa o fundo */
  const cheio = aberta ? `url(#${id})` : 'none';
  const traco = aberta ? 'none' : tinta;
  const corte = aberta ? cores.background : tinta;
  const grad = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={cores['brilho-1']} />
        <Stop offset="1" stopColor={cores['brilho-2']} />
      </LinearGradient>
    </Defs>
  );
  if (nome === 'hoje')
    return (
      <Svg width={tamanho} height={tamanho} viewBox="0 0 100 100">
        {grad}
        {aberta ? (
          <Rect x={6} y={6} width={88} height={88} rx={14} fill={cheio} />
        ) : (
          <Rect x={9.5} y={9.5} width={81} height={81} rx={12} fill="none" stroke={tinta} strokeWidth={7} />
        )}
        <Path d={SIMBOLO_H} fill={aberta ? cores.background : tinta} />
      </Svg>
    );
  const p = { fill: cheio, stroke: traco, strokeWidth: 1.7, strokeLinejoin: 'round' as const };
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
      {grad}
      {nome === 'eu' ? (
        <>
          <Circle cx={12} cy={7.6} r={4.3} {...p} />
          <Path d="M3.5 21v-.8A6.2 6.2 0 0 1 9.7 14h4.1l6.7 6.7V21Z" {...p} />
        </>
      ) : nome === 'casa' ? (
        <Path d="M2.8 10.2 12 3l9.2 7.2V21h-6.6v-5.6H9.4V21H2.8Z" {...p} />
      ) : nome === 'tarefas' ? (
        <>
          <Path d="M3 5.2A2.2 2.2 0 0 1 5.2 3h11.6L21 7.2v11.6a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 18.8Z" {...p} />
          <Path d="m7.6 12.3 3 3 5.8-6" fill="none" stroke={corte} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : nome === 'dinheiro' ? (
        <>
          <Path d="M2.5 8.2A3.2 3.2 0 0 1 5.7 5h12.1l3.7 3.7v7.1a3.2 3.2 0 0 1-3.2 3.2H5.7a3.2 3.2 0 0 1-3.2-3.2Z" {...p} />
          <Path d="M2.5 9.6h19M6 15h4" fill="none" stroke={corte} strokeWidth={2.2} strokeLinecap="round" />
        </>
      ) : (
        <Path d="M10.6 4h2.8v6.6H20v2.8h-6.6V20h-2.8v-6.6H4v-2.8h6.6Z" fill={tinta} />
      )}
    </Svg>
  );
}
