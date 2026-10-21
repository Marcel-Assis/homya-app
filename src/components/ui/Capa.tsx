/* A capa, como a do brand book: um cartão preto (nos dois temas) com o sol nascendo de baixo e o texto branco por cima.
   Uma por tela, no alto, para o que a pessoa precisa ver primeiro. */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';
import { Sol } from './Sol';

export function Capa({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={cn('overflow-hidden rounded-xl border border-border bg-capa p-5', className)}>
      <Sol forma="capa" />
      {children}
    </View>
  );
}
