/* O logotipo Telhado: "Homya" em Inter Display Bold, com a barra do H desenhada como um telhado.
   Fica fora da paleta: sempre na cor do texto (preto no claro, branco no escuro). Arquivos em homya-identidade/marca. */
import Svg, { Path } from 'react-native-svg';
import { useTema } from '@/tema/TemaProvider';

const PARTES: [string, string][] = [
  ['translate(-111 1490) scale(1 -1)', 'M111 0H419V600L735 900L1052 600V0H1359V1490H1052V880L735 1180L419 880V1490H111Z'],
  ['translate(1320 1490) scale(1 -1)', 'M594 -24C915 -24 1131 196 1131 527C1131 858 915 1080 594 1080C274 1080 58 858 58 527C58 196 274 -24 594 -24ZM594 215C451 215 355 331 355 527C355 724 452 841 594 841C737 841 834 724 834 527C834 331 738 215 594 215Z'],
  ['translate(2469 1490) scale(1 -1)', 'M104 0H399V623C399 759 483 835 588 835C691 835 763 764 763 654V0H1047V636C1047 754 1118 835 1232 835C1333 835 1411 773 1411 646V0H1705V700C1705 942 1554 1078 1351 1078C1198 1078 1068 1001 1013 872C969 1001 850 1078 708 1078C574 1078 451 1009 388 866V1056H104Z'],
  ['translate(4239 1490) scale(1 -1)', 'M130 -418H325C489 -418 591 -339 658 -163L1123 1056H817L639 534C614 459 591 382 568 306C546 382 522 458 498 534L321 1056H12L418 4L389 -73C361 -154 334 -185 264 -185H130Z'],
  ['translate(5333 1490) scale(1 -1)', 'M427 -18C589 -18 680 46 736 149H740V0H1028V716C1028 942 862 1078 573 1078C283 1078 111 940 98 722H375C382 803 454 859 564 859C672 859 737 805 737 727V720C737 652 669 643 476 624C256 604 64 536 64 298C64 87 216 -18 427 -18ZM509 187C410 187 346 231 346 306C346 390 426 429 527 444C622 459 705 473 739 492V386C739 272 651 187 509 187Z'],
];

export function Logo({ largura = 160 }: { largura?: number }) {
  const { cores } = useTema();
  return (
    <Svg width={largura} height={(largura * 1908) / 6361} viewBox="0 0 6361 1908" accessibilityRole="image" accessibilityLabel="Homya">
      {PARTES.map(([t, d]) => (
        <Path key={t} transform={t} d={d} fill={cores.foreground} />
      ))}
    </Svg>
  );
}
