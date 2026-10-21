/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino (ou o que a tela pede). Embaixo, espaço para o menu. */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Bell, ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { useAviso } from './Aviso';
import { Icone } from './Icone';
import { Texto } from './Texto';

type Props = { titulo: string; contexto?: string; cabecalho?: ReactNode; direita?: ReactNode; voltar?: [string, Href]; children: ReactNode };

export function Tela({ titulo, contexto, cabecalho, direita, voltar, children }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const aviso = useAviso();
  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110, paddingHorizontal: 16 }}>
      <View className="min-h-toque flex-row items-center justify-between">
        {voltar ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Voltar para ${voltar[0]}`} onPress={() => router.navigate(voltar[1])} className="min-h-toque flex-row items-center">
            <Icone icone={ChevronLeft} cor="destaque" tamanho={22} />
            <Texto tom="destaque">{voltar[0]}</Texto>
          </Pressable>
        ) : (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="flex-1">
            {contexto ?? ''}
          </Texto>
        )}
        {direita ?? (
          <Pressable accessibilityRole="button" accessibilityLabel="Avisos" onPress={() => aviso('Os avisos chegam na fase 1.')} className="min-h-toque min-w-toque items-end justify-center">
            <Icone icone={Bell} tamanho={22} />
          </Pressable>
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
