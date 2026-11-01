/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino e você, com a sua borda (ou o que a tela pede). Embaixo, espaço para o menu.
   Também é a página dedicada (Gus, 25/10): com `voltar`, o toque recua uma página pelo caminho que a pessoa fez (o menu guarda o
   histórico) e só vai ao endereço de `voltar` quando a página abriu direto (um link, o aviso no celular); `aba` diz qual aba do
   menu fica acesa enquanto ela está aberta. */
import { useEffect, useImperativeHandle, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { aoRolar, mostrarMais } from './rolagem';
import { useNavigation, useRoute, useRouter, type Href } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { Sino } from '@/components/Sino';
import { VoceTopo } from '@/components/VoceTopo';
import { chavesDo, chegouVoltando, nomeDoVoltar, type Caminho } from '@/lib/caminho';

import { Icone } from './Icone';
import { LuzDoAlto } from './Sol';
import { Texto } from './Texto';

/* as abas do menu de baixo (os nomes das rotas) */
export type AbaDoMenu = 'index' | 'eu' | 'metas' | 'casa' | 'dinheiro';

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

/* o título de cada página aberta (pela chave da rota), para o voltar dizer de onde a pessoa veio; e o caminho da última vez */
const titulos = new Map<string, string>();
let antes: string[] = [];

export function Tela({ titulo, contexto, cabecalho, direita, voltar, aba, children, rolagem }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const nav = useNavigation();
  const rota = useRoute();
  const sv = useRef<ComponentRef<typeof ScrollView>>(null);
  useImperativeHandle(rolagem, () => sv.current!, []);
  const [deOnde, setDeOnde] = useState(voltar?.[0]);
  useEffect(() => {
    if (aba) nav.setOptions({ aba });
  }, [nav, aba]);
  /* a página dedicada abre no alto quando a pessoa chega nela (como no iPhone) e guarda a rolagem quando ela volta de uma
     página de dentro; a aba guarda sempre. O voltar diz o nome de onde a pessoa veio (‹ Hoje, ‹ Eu, ‹ Treino) */
  useEffect(() => {
    titulos.set(rota.key, titulo);
  }, [rota.key, titulo]);
  useEffect(() => {
    const aoEntrar = () => {
      mostrarMais();
      titulos.set(rota.key, titulo);
      const agora = chavesDo(nav.getState() as Caminho);
      if (voltar && !chegouVoltando(antes, agora)) sv.current?.scrollTo({ y: 0, animated: false });
      antes = agora;
      if (voltar) setDeOnde(nomeDoVoltar(agora, titulos, voltar[0]));
    };
    if (nav.isFocused()) aoEntrar();
    return nav.addListener('focus', aoEntrar);
  }, [nav, rota.key, titulo, voltar?.[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  /* a mesma página com outro item (outro hábito, outra conta): começa no alto */
  const params = JSON.stringify(rota.params ?? null);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else if (voltar) sv.current?.scrollTo({ y: 0, animated: false });
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ScrollView
      ref={sv}
      onScroll={e => aoRolar(e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={32}
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 110 + 72, paddingHorizontal: 16 }}>
      {/* Suave: a luz do alto, atrás do título; rola junto com a tela */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <LuzDoAlto altura={insets.top + 300} />
      </View>
      <View className="min-h-toque flex-row items-center justify-between">
        {voltar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Voltar para ${deOnde ?? voltar[0]}`}
            onPress={() => (router.canGoBack() ? router.back() : router.navigate(voltar[1]))}
            className="min-h-toque flex-row items-center">
            <Icone icone={ChevronLeft} tamanho={22} />
            <Texto className="font-media" numberOfLines={1}>
              {deOnde ?? voltar[0]}
            </Texto>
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
