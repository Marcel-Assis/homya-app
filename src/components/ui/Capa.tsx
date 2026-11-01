/* A capa, como a do brand book: um cartão preto (nos dois temas) com o sol nascendo de baixo e o texto branco por cima.
   Uma por tela, no alto, para o que a pessoa precisa ver primeiro. Padrão único (Gus, 31/10): o rótulo em maiúsculas no alto
   (o que é este número), depois o número ou o título, uma frase e, quando há, o desenho (anel ou barra). */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';
import { Texto } from './Texto';

export function Capa({ children, rotulo, className }: { children: ReactNode; rotulo?: string; className?: string }) {
  return (
    <View
      className={cn('rounded-[24px] border border-border bg-capa p-5', className)}
      style={{ shadowColor: '#3C3C6E', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 }}>
      {rotulo ? (
        <Texto estilo="detalhe" tom="suave" className="mb-2" numberOfLines={1}>
          {rotulo}
        </Texto>
      ) : null}
      {children}
    </View>
  );
}
