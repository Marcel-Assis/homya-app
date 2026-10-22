/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino e você, com a sua borda (ou o que a tela pede). Embaixo, espaço para o menu. */
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { Sino } from '@/components/Sino';
import { VoceTopo } from '@/components/VoceTopo';
import { Icone } from './Icone';
import { Texto } from './Texto';

type Props = { titulo: string; contexto?: string; cabecalho?: ReactNode; direita?: ReactNode; voltar?: [string, Href]; children: ReactNode; rolagem?: Ref<ComponentRef<typeof ScrollView>> };

export function Tela({ titulo, contexto, cabecalho, direita, voltar, children, rolagem }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <ScrollView ref={rolagem} className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110, paddingHorizontal: 16 }}>
      <View className="min-h-toque flex-row items-center justify-between">
        {voltar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Voltar para ${voltar[0]}`}
            onPress={() => router.navigate(voltar[1])}
            className="min-h-toque flex-row items-center">
            <Icone icone={ChevronLeft} tamanho={22} />
            <Texto className="font-media">{voltar[0]}</Texto>
          </Pressable>
        ) : (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="flex-1">
            {contexto ?? ''}
          </Texto>
        )}
        {direita ?? (
          <View className="flex-row items-center gap-2">
            <Sino />
            <VoceTopo />
          </View>
        )}
      </View>
      <View className="mb-5">
        {cabecalho ?? (
          <Texto estilo="tituloGrande" accessibilityRole="header">
            {titulo}
          </Texto>
        )}
      </View>
      <SeloRede />
      {children}
    </ScrollView>
  );
}
