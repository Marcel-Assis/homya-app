/* Os ícones próprios do menu, no desenho do símbolo H: forma cheia, um canto cortado a 45° e raio pequeno.
   O Hoje é o H do símbolo (pedido do Gus, 21/10; sem a caixa desde 26/10). Sempre a forma cheia: aberta, com o degradê frio da marca; fechada, em cinza (Gus, 26/10). */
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
  /* sempre cheios, como no menu do iPhone (Gus, 26/10): aberta, o degradê; fechada, a cor do texto. O corte (a faixa do cartão) usa o fundo */
  const cheio = aberta ? `url(#${id})` : tinta;
  const traco = 'none';
  const corte = cores.background;
  const grad = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={de ? de[0] : cores['brilho-1']} />
        <Stop offset="1" stopColor={de ? de[1] : cores['brilho-2']} />
      </LinearGradient>
    </Defs>
  );
  /* o Hoje é o H do símbolo, sem a caixa em volta (Gus, 26/10): a caixa fazia dele o único ícone com moldura e miolo cheio.
     Aba fechada, o H cheio em cinza (o só traço ficou estranho, Gus 26/10); aberta, cheio no degradê */
  if (nome === 'hoje')
    return (
      <Svg width={tamanho} height={tamanho} viewBox="9 9 82 82">
        {grad}
        <Path d={SIMBOLO_H} fill={aberta ? cheio : tinta} />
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
