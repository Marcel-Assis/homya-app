/* Tela de aba: o título grande no alto (como no iPhone), o selo de rede logo abaixo quando faltar internet, e o conteúdo
   com margem de 16 px. À direita do título, só o que a tela pede (o sino e você, nas próximas fases). */
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { Texto } from './Texto';

export function Tela({ titulo, subtitulo, direita, children }: { titulo: string; subtitulo?: string; direita?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32, paddingHorizontal: 16 }}>
      <View className="mb-4 flex-row items-end gap-2">
        <View className="flex-1">
          <Texto estilo="tituloGrande" accessibilityRole="header">
            {titulo}
          </Texto>
          {subtitulo ? (
            <Texto estilo="detalhe" tom="suave">
              {subtitulo}
            </Texto>
          ) : null}
        </View>
        {direita}
      </View>
      <SeloRede />
      {children}
    </ScrollView>
  );
}
