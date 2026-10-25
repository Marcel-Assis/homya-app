/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino e você, com a sua borda (ou o que a tela pede). Embaixo, espaço para o menu.
   Também é a página dedicada (Gus, 25/10): com `voltar`, o toque recua uma página pelo caminho que a pessoa fez (o menu guarda o
   histórico) e só vai ao endereço de `voltar` quando a página abriu direto (um link, o aviso no celular); `aba` diz qual aba do
   menu fica acesa enquanto ela está aberta. */
import { useEffect, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigation, useRouter, type Href } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { Sino } from '@/components/Sino';
import { VoceTopo } from '@/components/VoceTopo';
import { Icone } from './Icone';
import { Texto } from './Texto';

/* as abas do menu de baixo (os nomes das rotas) */
export type AbaDoMenu = 'index' | 'eu' | 'casa' | 'dinheiro';

type Props = {
  titulo: string;
  contexto?: string;
  cabecalho?: ReactNode;
  direita?: ReactNode;
  voltar?: [string, Href];
  /* a aba onde a página mora (fica acesa no menu); sem ela, vale a lista DENTRO do MenuBrilho */
  aba?: AbaDoMenu;
  children: ReactNode;
  rolagem?: Ref<ComponentRef<typeof ScrollView>>;
};

export function Tela({ titulo, contexto, cabecalho, direita, voltar, aba, children, rolagem }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const nav = useNavigation();
  useEffect(() => {
    if (aba) nav.setOptions({ aba });
  }, [nav, aba]);
  return (
    <ScrollView ref={rolagem} className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110, paddingHorizontal: 16 }}>
      <View className="min-h-toque flex-row items-center justify-between">
        {voltar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Voltar para ${voltar[0]}`}
            onPress={() => (router.canGoBack() ? router.back() : router.navigate(voltar[1]))}
            className="min-h-toque flex-row items-center">
            <Icone icone={ChevronLeft} tamanho={22} />
            <Texto className="font-media">{voltar[0]}</Texto>
          </Pressable>
        ) : (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="flex-1">
            {contexto ?? ''}
          </Texto>
        )}
        {/* na página dedicada, à direita uma ação só (Editar) ou nada; o sino e você ficam nas abas */}
        {direita ??
          (voltar ? null : (
            <View className="flex-row items-center gap-2">
              <Sino />
              <VoceTopo />
            </View>
          ))}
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
