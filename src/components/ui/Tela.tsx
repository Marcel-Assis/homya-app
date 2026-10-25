/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino e você, com a sua borda (ou o que a tela pede). Embaixo, espaço para o menu.
   Também é a página dedicada (Gus, 25/10): com `voltar`, o toque recua uma página pelo caminho que a pessoa fez (o menu guarda o
   histórico) e só vai ao endereço de `voltar` quando a página abriu direto (um link, o aviso no celular); `aba` diz qual aba do
   menu fica acesa enquanto ela está aberta. A página dentro da pilha de uma aba (as da Casa: /casa/filmes) que abriu de outra aba
   (o filme pelo Hoje, Minhas anotações pelo Eu) volta para lá e tira a página da pilha, para a aba abrir de novo no começo. */
import { useEffect, useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useNavigation, usePathname, useRouter, type Href } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { deOndeVeio } from '@/lib/caminho';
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
  /* de onde a página veio: o endereço que estava na tela quando ela abriu (ou abriu outro item, como outro filme) */
  const agora = usePathname();
  const aqui = useRef(agora);
  const de = useRef<string | null>(null);
  const params = JSON.stringify(useLocalSearchParams());
  useEffect(() => {
    aqui.current = agora;
    if (voltar) de.current = deOndeVeio(agora);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps
  const recuar = () => {
    const raiz = '/' + aqui.current.split('/')[1];
    const pilha = nav.getState()?.type === 'stack';
    /* veio de outra aba: volta para lá e a pilha desta aba recomeça */
    if (pilha && de.current && de.current !== aqui.current && de.current !== raiz && !de.current.startsWith(raiz + '/')) {
      router.navigate(de.current as Href);
      nav.dispatch({ type: 'POP_TO_TOP' });
      return;
    }
    if (router.canGoBack()) router.back();
    else if (voltar) router.navigate(voltar[1]);
  };
  return (
    <ScrollView ref={rolagem} className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110, paddingHorizontal: 16 }}>
      <View className="min-h-toque flex-row items-center justify-between">
        {voltar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Voltar para ${voltar[0]}`}
            onPress={recuar}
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
