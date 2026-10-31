/* Os ícones próprios do menu, no desenho do símbolo H: forma cheia, um canto cortado a 45° e raio pequeno.
   O Hoje é o H do símbolo (pedido do Gus, 21/10; sem a caixa desde 26/10). Sempre a forma cheia: aberta, com o degradê frio da marca; fechada, em cinza (Gus, 26/10). */
import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { SIMBOLO_H } from '@/components/Logo';
import { useTema } from '@/tema/TemaProvider';

export type NomeIcone = 'hoje' | 'eu' | 'metas' | 'casa' | 'dinheiro' | 'mais';

/* de: um degradê próprio para o desenho (o + do menu) */
/* o tamanho de cada desenho no quadro de 24 (Gus, 31/10: o menu parecia desalinhado): todos com o centro em 12 e cerca de 18 de altura,
   para ficarem na mesma linha e com o mesmo peso. Medido no print do menu; cada matriz encolhe ou move só o desenho que fugia */
const AJUSTE: Partial<Record<NomeIcone, string>> = {
  /* a bandeira tinha 19 de altura e o peso à esquerda (o mastro): encolhe e vai um pouco para a direita */
  metas: 'matrix(0.947 0 0 0.947 1.22 0.64)',
  /* a casa, com o contorno, passava de 18,8 e ficava baixa */
  casa: 'matrix(0.957 0 0 0.957 0.52 0.13)',
  /* a carteira ficava meio ponto abaixo e à direita */
  dinheiro: 'matrix(1 0 0 1 -0.3 -0.45)',
};
/* o H do símbolo com 17 de altura no quadro de 24 (antes 16,4, o menor do menu), centrado em 12 */
const QUADRO_H = '10.5 10.5 79 79';
type Props = { nome: NomeIcone; aberta?: boolean; tamanho?: number; cor?: string; de?: [string, string] | null };

export function IconeHomya({ nome, aberta = false, tamanho = 24, cor, de }: Props) {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  const tinta = cor ?? cores['muted-foreground'];
  /* sempre cheios, como no menu do iPhone (Gus, 26/10): aberta, o degradê; fechada, a cor do texto. O vazado (a porta, o fecho da carteira) usa o fundo */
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
      <Svg width={tamanho} height={tamanho} viewBox={QUADRO_H}>
        {grad}
        <Path d={SIMBOLO_H} fill={aberta ? cheio : tinta} />
      </Svg>
    );
  const p = { fill: cheio, stroke: traco, strokeWidth: 1.7, strokeLinejoin: 'round' as const };
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
      {grad}
      <G transform={AJUSTE[nome]}>
        {nome === 'eu' ? (
          <>
            <Circle cx={12} cy={7.6} r={4.3} {...p} />
            <Path d="M3.5 21v-.8A6.2 6.2 0 0 1 9.7 14h4.1l6.7 6.7V21Z" {...p} />
          </>
        ) : nome === 'casa' ? (
          <>
            {/* a casa de cantos macios, com a porta vazada (Gus, 26/10) */}
            <Path d="M3.5 10.6 12 4l8.5 6.6V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" {...p} stroke={cheio} strokeWidth={1.6} />
            <Rect x={9.6} y={14.2} width={4.8} height={7.6} rx={1.6} fill={corte} />
          </>
        ) : nome === 'metas' ? (
          <>
            {/* a bandeira no alto do caminho (Metas, Gus 30/10): o mastro e o pano com o corte em V */}
            <Rect x={4} y={2.5} width={2.4} height={19} rx={1.2} fill={cheio} />
            <Path d="M7.4 4h11a1 1 0 0 1 .8 1.6L16.6 9.2l2.6 3.6a1 1 0 0 1-.8 1.6h-11Z" {...p} />
          </>
        ) : nome === 'dinheiro' ? (
          <>
            {/* a carteira, com o fecho vazado (Gus, 26/10) */}
            <Path d="M5 4.5h11.5a1.5 1.5 0 0 1 1.5 1.5v1.5H5.5a1 1 0 0 0 0 2H19a2 2 0 0 1 2 2V18a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18V6.5a2 2 0 0 1 2-2Z" {...p} />
            <Rect x={14.5} y={12.2} width={7.5} height={5} rx={2.5} fill={corte} />
            <Circle cx={17} cy={14.7} r={1.2} fill={cheio} />
          </>
        ) : (
          /* o + em traço de pontas redondas (Gus, 26/10) */
          <Path d="M12 5v14M5 12h14" fill="none" stroke={de ? `url(#${id})` : tinta} strokeWidth={2.6} strokeLinecap="round" />
        )}
      </G>
    </Svg>
  );
}
