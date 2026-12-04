/* A borda do avatar na Homya Seda: o anel de luz (Gus escolheu em 04/12/2026, lote 3, prints v32). Um fio fino com um brilho suave
   em volta, como a luz que vaza do fundo; parado, sem emoji e sem giro. O tom acompanha o nível: cobre (níveis 1 a 3), prata (4 a 6),
   ouro (7 a 9) e a cor da casa do nível 10 em diante e nas bordas especiais (Estreia, Aurora, sequência e as que eram da surpresa).
   A casa tem sempre o anel na cor da casa. O brilho são círculos empilhados, cada vez mais largos e fracos (sem filtro de desfoque,
   que o Android e o iOS desenham diferente), como na FundoLuz. As bordas antigas (arte.ts e casa.ts) ficam só como nomes.
   Desde 04/12/2026 (Gus, prints v42) a pessoa escolhe a cor do anel desde o começo (dez cores livres; Cobre, Prata e Ouro pelo nível):
   a escolha vem de members.border e as regras estão em anel.ts. Sem escolha, segue o tom do nível. */
import { useId, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useSeda } from '@/tema/TemaProvider';
import type { Arte } from './arte';
import { anelDe, NOME_DO_TOM, tomDaBorda, TOKENS_DA_AURORA, type TomDoAnel } from './anel';

export { NOME_DO_TOM, tomDaBorda, type TomDoAnel } from './anel';
/* o nome do anel de uma borda (o que aparece em Seu perfil) */
export const nomeDoAnel = (k: number | null | undefined) => NOME_DO_TOM[tomDaBorda(k) ?? 'cobre'];
/* as faixas, para a página das bordas: o nível em que cada tom chega */
export const FAIXAS_DO_ANEL: [TomDoAnel, number][] = [['cobre', 1], ['prata', 4], ['ouro', 7], ['casa', 10]];

const CAMADAS = 5;

/* escolha: members.border (a cor que a pessoa escolheu, bordas/anel.ts); k: o nível */
export function ComBorda({ k, escolha, arte, casa, tamanho, children }: { k?: number | null; escolha?: number | null; arte?: Arte | null; casa?: boolean; tamanho: number; children: ReactNode; parado?: boolean }) {
  const { cores, modo } = useSeda();
  const anel = casa || arte ? ({ tipo: 'tom', tom: 'casa' } as const) : anelDe(escolha, k);
  const id = useId().replace(/:/g, '');
  if (!anel) return <>{children}</>;
  const cor = anel.tipo === 'aurora' ? `url(#aurora${id})` : anel.tipo === 'cor' ? cores[anel.token] : anel.tom === 'casa' ? cores.marca : cores[`anel-${anel.tom}`];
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
        {anel.tipo === 'aurora' ? (
          <Defs>
            <LinearGradient id={`aurora${id}`} x1="0" y1="0" x2="1" y2="1">
              {TOKENS_DA_AURORA.map((t, i) => (
                <Stop key={t} offset={i / (TOKENS_DA_AURORA.length - 1)} stopColor={cores[t]} />
              ))}
            </LinearGradient>
          </Defs>
        ) : null}
        {camadas.map(i => (
          <Circle key={i} cx={c} cy={c} r={r} fill="none" stroke={cor} strokeWidth={fio + (brilho * 2 * i) / CAMADAS} strokeOpacity={forca / i} />
        ))}
        <Circle cx={c} cy={c} r={r} fill="none" stroke={cor} strokeWidth={fio} />
      </Svg>
      {children}
    </View>
  );
}
