/* A borda do avatar na Homya Seda: o anel de luz (Gus escolheu em 04/12/2026, lote 3, prints v32). Um fio fino com um brilho suave
   em volta, como a luz que vaza do fundo; parado, sem emoji e sem giro. O tom acompanha o nível: cobre (níveis 1 a 3), prata (4 a 6),
   ouro (7 a 9) e a cor da casa do nível 10 em diante e nas bordas especiais (Estreia, Aurora, sequência e as que eram da surpresa).
   A casa tem sempre o anel na cor da casa. O brilho são círculos empilhados, cada vez mais largos e fracos (sem filtro de desfoque,
   que o Android e o iOS desenham diferente), como na FundoLuz. As bordas antigas (arte.ts e casa.ts) ficam só como nomes. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useSeda } from '@/tema/TemaProvider';
import type { Arte } from './arte';

/* os tons do anel por faixa de nível; a última faixa é a cor da casa (marca) */
export const TONS_DO_ANEL = { cobre: '#B07A4E', prata: '#9AA3AD', ouro: '#C9A44A' } as const;
export type TomDoAnel = keyof typeof TONS_DO_ANEL | 'casa';

/* a faixa de uma borda: 1 a 10 são as do nível; o resto (11 em diante) são especiais e ganham a cor da casa */
export function tomDaBorda(k: number | null | undefined): TomDoAnel | null {
  if (!k) return null;
  if (k <= 3) return 'cobre';
  if (k <= 6) return 'prata';
  if (k <= 9) return 'ouro';
  return 'casa';
}

export const NOME_DO_TOM: Record<TomDoAnel, string> = { cobre: 'Cobre', prata: 'Prata', ouro: 'Ouro', casa: 'Cor da casa' };
/* o nome do anel de uma borda (o que aparece em Seu perfil) */
export const nomeDoAnel = (k: number | null | undefined) => NOME_DO_TOM[tomDaBorda(k) ?? 'cobre'];
/* as faixas, para a página das bordas: o nível em que cada tom chega */
export const FAIXAS_DO_ANEL: [TomDoAnel, number][] = [['cobre', 1], ['prata', 4], ['ouro', 7], ['casa', 10]];

const CAMADAS = 5;

export function ComBorda({ k, arte, casa, tamanho, children }: { k?: number | null; arte?: Arte | null; casa?: boolean; tamanho: number; children: ReactNode; parado?: boolean }) {
  const { cores, modo } = useSeda();
  const tom: TomDoAnel | null = casa || arte ? 'casa' : tomDaBorda(k);
  if (!tom) return <>{children}</>;
  const cor = tom === 'casa' ? cores.marca : TONS_DO_ANEL[tom];
  const grande = tamanho >= 56;
  const fio = grande ? 2 : 1.5,
    vao = grande ? 3 : 2,
    brilho = grande ? 10 : 5,
    S = tamanho + 2 * (vao + fio + brilho),
    c = S / 2,
    r = tamanho / 2 + vao + fio / 2;
  /* no claro, o brilho é mais fraco (a luz quase não aparece no branco) */
  const forca = modo === 'escuro' ? 0.22 : 0.12;
  const camadas = Array.from({ length: CAMADAS }, (_, i) => CAMADAS - i);
  return (
    <View style={{ width: S, height: S, margin: -(vao + fio + brilho) }} className="items-center justify-center">
      <Svg width={S} height={S} style={{ position: 'absolute' }}>
        {camadas.map(i => (
          <Circle key={i} cx={c} cy={c} r={r} fill="none" stroke={cor} strokeWidth={fio + (brilho * 2 * i) / CAMADAS} strokeOpacity={forca / i} />
        ))}
        <Circle cx={c} cy={c} r={r} fill="none" stroke={cor} strokeWidth={fio} />
      </Svg>
      {children}
    </View>
  );
}
