/* Campo de texto: rótulo acima, letra de 17 px (o iPhone dá zoom abaixo de 16), e a frase de erro ou aviso logo embaixo,
   no lugar da dúvida: vermelho = erro, com o que fazer; amarelo = aviso que previne; cinza = a dica de como preencher
   (`dica`, some quando há erro). `direita` põe um toque dentro do campo, à direita (o Mostrar da senha). */
import type { ComponentRef, ReactNode, Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { Texto } from './Texto';
import { useTecladoProps } from './Teclado';

export type CampoRef = ComponentRef<typeof TextInput>;
type Props = TextInputProps & {
  rotulo: string;
  erro?: string | null;
  aviso?: string | null;
  dica?: string;
  direita?: ReactNode;
  ref?: Ref<CampoRef>;
};

export function Campo({ rotulo, erro, aviso, dica, direita, className, ref, ...p }: Props) {
  const { cores } = useTema();
  const teclado = useTecladoProps(p.multiline);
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
          className={cn(
            'min-h-[52px] rounded-full border bg-card outline-none px-5 py-3 font-regular text-corpo text-foreground',
            erro ? 'border-destructive' : 'border-input focus:border-ring',
            direita ? 'pr-28' : null,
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
