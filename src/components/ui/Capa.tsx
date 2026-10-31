/* A capa, como a do brand book: um cartão preto (nos dois temas) com o sol nascendo de baixo e o texto branco por cima.
   Uma por tela, no alto, para o que a pessoa precisa ver primeiro. Padrão único (Gus, 31/10): o rótulo em maiúsculas no alto
   (o que é este número), depois o número ou o título, uma frase e, quando há, o desenho (anel ou barra). */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';
import { Sol } from './Sol';
import { Texto } from './Texto';

export function Capa({ children, rotulo, className }: { children: ReactNode; rotulo?: string; className?: string }) {
  return (
    <View className={cn('overflow-hidden rounded-xl border border-border bg-capa p-5', className)}>
      <Sol forma="capa" />
      {rotulo ? (
        <Texto estilo="rotulo" className="mb-3 text-capa-texto opacity-75" numberOfLines={1}>
          {rotulo}
        </Texto>
      ) : null}
      {children}
    </View>
  );
}
