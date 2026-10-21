/* A casa: o emoji num círculo, com a borda que a casa escolheu (bordas/casa.ts). Na liga, no Editar casa e onde a casa aparece. */
import { View } from 'react-native';

import { ComBorda } from '@/components/bordas/Borda';
import { ARTE_CASA } from '@/components/bordas/casa';
import { Texto } from '@/components/ui';
import { emojiDaCasa } from '@/dados/regras/editarCasa';

export function AvatarCasa({ avatar, moldura, tamanho = 36, parado }: { avatar: string | null | undefined; moldura?: string | null; tamanho?: number; parado?: boolean }) {
  return (
    <ComBorda arte={moldura ? ARTE_CASA[moldura] : null} tamanho={tamanho} parado={parado}>
      <View style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} className="items-center justify-center border border-border bg-card" accessibilityElementsHidden importantForAccessibility="no">
        <Texto style={{ fontSize: Math.round(tamanho * 0.52), lineHeight: Math.round(tamanho * 0.66) }}>{emojiDaCasa(avatar)}</Texto>
      </View>
    </ComBorda>
  );
}
