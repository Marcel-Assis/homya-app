/* Tela de aba: o título grande no alto (como no iPhone), ou um cabeçalho próprio (a chamada fina do Agora), os círculos
   da marca atrás do alto quando a tela pede (brilho), o selo de rede logo abaixo quando faltar internet, e o conteúdo
   com margem de 16 px. À direita do título, só o que a tela pede (o sino e você, nas próximas fases). */
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { Brilho } from './Brilho';
import { Texto } from './Texto';

type Props = { titulo: string; subtitulo?: string; direita?: ReactNode; cabecalho?: ReactNode; brilho?: boolean; children: ReactNode };

export function Tela({ titulo, subtitulo, direita, cabecalho, brilho, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32, paddingHorizontal: 16 }}>
      {brilho ? <Brilho altura={insets.top + 260} /> : null}
      <View className="mb-5 flex-row items-end gap-2">
        <View className="flex-1">
          {cabecalho ?? (
            <>
              <Texto estilo="tituloGrande" accessibilityRole="header">
                {titulo}
              </Texto>
              {subtitulo ? (
                <Texto estilo="detalhe" tom="suave">
                  {subtitulo}
                </Texto>
              ) : null}
            </>
          )}
        </View>
        {direita}
      </View>
      <SeloRede />
      {children}
    </ScrollView>
  );
}
