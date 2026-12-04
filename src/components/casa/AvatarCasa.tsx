/* A casa: o emoji num círculo, com a borda que a casa escolheu (bordas/casa.ts). Na liga, no Editar casa e onde a casa aparece. */
import { View } from 'react-native';

import { ComBorda } from '@/components/bordas/Borda';
import { Texto } from '@/components/ui';
import { emojiDaCasa } from '@/dados/regras/editarCasa';

/* a moldura escolhida antes da Seda não muda mais o desenho: toda casa tem o anel de luz na cor da casa (lote 3, Gus 04/12/2026) */
export function AvatarCasa({ avatar, tamanho = 36 }: { avatar: string | null | undefined; moldura?: string | null; tamanho?: number; parado?: boolean }) {
  return (
    <ComBorda casa tamanho={tamanho}>
      <View style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} className="items-center justify-center border border-border bg-card" accessibilityElementsHidden importantForAccessibility="no">
        <Texto style={{ fontSize: Math.round(tamanho * 0.52), lineHeight: Math.round(tamanho * 0.66) }}>{emojiDaCasa(avatar)}</Texto>
      </View>
    </ComBorda>
  );
}
