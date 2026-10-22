/* Bloco de uma área (Casa, Dinheiro), como os cartões de número do brand book: borda fina, uma linha de degradê
   em cima (frio: índigo → magenta; quente: magenta → laranja, sem o rosa), o rótulo numerado, o número grande e uma linha de detalhe. Toque abre a área. */
import { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { Texto } from './Texto';

type Props = { rotulo: string; valor: string; detalhe?: string; quente?: boolean; aoTocar?: () => void; className?: string };

export function Bloco({ rotulo, valor, detalhe, quente, aoTocar, className }: Props) {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  const [a, b] = quente ? [cores['brilho-2'], cores['brilho-4']] : [cores['brilho-1'], cores['brilho-2']];
  return (
    <Pressable
      accessibilityRole={aoTocar ? 'button' : undefined}
      accessibilityLabel={`${rotulo}: ${valor}${detalhe ? `, ${detalhe}` : ''}`}
      disabled={!aoTocar}
      onPress={aoTocar}
      className={cn('min-h-[112px] overflow-hidden rounded-lg border border-border bg-card px-4 pb-4 pt-4 active:opacity-80', className)}>
      <View className="absolute left-0 right-0 top-0 h-[3px]">
        <Svg width="100%" height={3}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={a} />
              <Stop offset="1" stopColor={b} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height={3} fill={`url(#${id})`} />
        </Svg>
      </View>
      <Texto estilo="rotulo" tom="suave" className="text-micro" numberOfLines={1}>
        {rotulo}
      </Texto>
      {/* dois por linha cabem no celular de 344 px: o número longo (R$ 10.157,71) diminui em vez de cortar */}
      <Texto
        estilo="numero"
        className={cn('mt-2', valor.length <= 8 ? 'text-[24px] leading-[30px]' : valor.length <= 10 ? 'text-[20px] leading-[30px]' : 'text-[18px] leading-[30px]')}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {valor}
      </Texto>
      {detalhe ? (
        <Texto estilo="detalhe" tom="suave" className="mt-0.5 text-[13px] leading-[18px]" numberOfLines={2}>
          {detalhe}
        </Texto>
      ) : null}
    </Pressable>
  );
}

/* dois blocos por linha */
export function Blocos({ children }: { children: React.ReactNode }) {
  return <View className="mb-6 flex-row flex-wrap justify-between gap-y-2.5">{children}</View>;
}
