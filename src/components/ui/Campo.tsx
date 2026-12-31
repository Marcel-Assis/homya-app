/* Campo de texto: rótulo acima, letra de 17 px (o iPhone dá zoom abaixo de 16), e a frase de erro ou aviso logo embaixo,
   no lugar da dúvida: vermelho = erro, com o que fazer; amarelo = aviso que previne; cinza = a dica de como preencher
   (`dica`, some quando há erro). `direita` põe um toque dentro do campo, à direita (o Mostrar da senha). */
import type { ComponentRef, ReactNode, Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/lib/cn';
import type { Mascara } from '@/lib/mascaras';
import { useTema } from '@/tema/TemaProvider';
import { Texto } from './Texto';
import { useMascara, useTecladoProps } from './Teclado';

export type CampoRef = ComponentRef<typeof TextInput>;
type Props = TextInputProps & {
  rotulo: string;
  erro?: string | null;
  aviso?: string | null;
  dica?: string;
  direita?: ReactNode;
  ref?: Ref<CampoRef>;
  /* número com vírgula, tempo, hora ou data: só algarismos, no teclado de números (src/lib/mascaras.ts) */
  mascara?: Mascara;
  /* o valor em destaque (quanto custa, quanto pagou). Sem espaço em cima e embaixo: no iPhone e no Android a letra que não cabe na
     altura do campo é cortada (na web ela só passa da borda), e o "0,00" aparecia pela metade (Marcel 31/12/2026, DEC-M-256) */
  grande?: boolean;
};

export function Campo({ rotulo, erro, aviso, dica, direita, className, ref, mascara, grande, ...p }: Props) {
  const { cores } = useTema();
  const teclado = useTecladoProps(p.multiline);
  const m = useMascara(mascara, p.value, p.onChangeText);
  return (
    <View className="mb-4">
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
        {rotulo}
      </Texto>
      <View className="justify-center">
        <TextInput
          ref={ref}
          accessibilityLabel={rotulo}
          placeholderTextColor={cores.exemplo}
          {...teclado}
          {...p}
          {...m}
          textAlignVertical={p.multiline ? 'top' : p.textAlignVertical}
          className={cn(
            'min-h-[52px] border bg-card outline-none px-5 py-3 font-regular text-campo text-foreground',
            /* o de várias linhas é uma caixa (a pílula cortava o texto) */
            p.multiline ? 'min-h-[120px] rounded-xl' : 'rounded-full',
            erro ? 'border-destructive' : 'border-input focus:border-ring',
            direita ? 'pr-28' : null,
            grande ? 'h-16 py-0 font-semi text-[28px]' : null,
            className,
          )}
        />
        {direita ? <View className="absolute bottom-0 right-1 top-0 justify-center">{direita}</View> : null}
      </View>
      {erro || aviso || dica ? (
        <Texto
          estilo="detalhe"
          tom={erro ? 'atrasado' : aviso ? 'atencao' : 'suave'}
          className="ml-2 mt-1"
          accessibilityLiveRegion={erro || aviso ? 'polite' : undefined}>
          {erro || aviso || dica}
        </Texto>
      ) : null}
    </View>
  );
}
