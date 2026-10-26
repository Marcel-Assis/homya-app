/* Os ícones próprios do menu, no desenho do símbolo H: forma cheia, um canto cortado a 45° e raio pequeno.
   O Hoje é o H do símbolo (pedido do Gus, 21/10; sem a caixa desde 26/10). Aba fechada: só o traço; aberta: a forma cheia com o degradê frio da marca. */
import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { SIMBOLO_H } from '@/components/Logo';
import { useTema } from '@/tema/TemaProvider';

export type NomeIcone = 'hoje' | 'eu' | 'casa' | 'dinheiro' | 'mais';

/* de: um degradê próprio para o desenho (o + do menu) */
type Props = { nome: NomeIcone; aberta?: boolean; tamanho?: number; cor?: string; de?: [string, string] | null };

export function IconeHomya({ nome, aberta = false, tamanho = 24, cor, de }: Props) {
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
        <Stop offset="0" stopColor={de ? de[0] : cores['brilho-1']} />
        <Stop offset="1" stopColor={de ? de[1] : cores['brilho-2']} />
      </LinearGradient>
    </Defs>
  );
  /* o Hoje é o H do símbolo, sem a caixa em volta (Gus, 26/10): a caixa fazia dele o único ícone com moldura e miolo cheio.
     Aba fechada, só o traço, da mesma espessura dos outros; aberta, o H cheio no degradê */
  if (nome === 'hoje')
    return (
      <Svg width={tamanho} height={tamanho} viewBox="18 18 64 64">
        {grad}
        <Path d={SIMBOLO_H} fill={cheio} stroke={traco} strokeWidth={4.5} strokeLinejoin="round" />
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
      ) : nome === 'dinheiro' ? (
        <>
          <Path d="M2.5 8.2A3.2 3.2 0 0 1 5.7 5h12.1l3.7 3.7v7.1a3.2 3.2 0 0 1-3.2 3.2H5.7a3.2 3.2 0 0 1-3.2-3.2Z" {...p} />
          <Path d="M2.5 9.6h19M6 15h4" fill="none" stroke={corte} strokeWidth={2.2} strokeLinecap="round" />
        </>
      ) : (
        <Path d="M10.6 4h2.8v6.6H20v2.8h-6.6V20h-2.8v-6.6H4v-2.8h6.6Z" fill={de ? `url(#${id})` : tinta} />
      )}
    </Svg>
  );
}
