/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino (e, na aba Você, a engrenagem dos Ajustes) ou o que a tela pede. Embaixo, espaço para o menu.
   Também é a página dedicada (Gus, 25/10): com `voltar`, o toque recua uma página pelo caminho que a pessoa fez (o menu guarda o
   histórico) e só vai ao endereço de `voltar` quando a página abriu direto (um link, o aviso no celular); `aba` diz qual aba do
   menu fica acesa enquanto ela está aberta. */
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from "react";
import { Pressable, StyleSheet, View, type ScrollView } from "react-native";
import { BlurView } from "expo-blur";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { aoPedirTopo, aoRolar, mostrarMais } from "./rolagem";
import { useNavigation, useRoute, useRouter, type Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnuncioDaTela } from "@/components/Anuncio";
import { SeloRede } from "@/components/SeloRede";
import { Sino } from "@/components/Sino";
import { AjustesTopo } from "@/components/AjustesTopo";
import {
  chavesDo,
  chegouVoltando,
  nomeDoVoltar,
  type Caminho,
} from "@/lib/caminho";

import { Icone } from "./Icone";
import { BotaoComoFunciona } from "./Previa";
import { LuzDoAlto } from "./Sol";
import { useTema } from "@/tema/TemaProvider";
import { Texto } from "./Texto";

/* as abas do menu de baixo (os nomes das rotas) */
export type AbaDoMenu = "index" | "eu" | "compras" | "casa" | "dinheiro";

type Props = {
  titulo: string;
  /* o nome na barra fina que aparece ao rolar (sem ele, o título) */
  tituloBarra?: string;
  contexto?: string;
  cabecalho?: ReactNode;
  direita?: ReactNode;
  /* o ? no alto, que reabre o Como funciona da seção (Gus 02/11) */
  ajuda?: () => void;
  /* a engrenagem dos Ajustes ao lado do sino (só a aba Você, Gus 16/11) */
  ajustes?: boolean;
  voltar?: [string, Href];
  /* a aba onde a página mora (fica acesa no menu); sem ela, vale a lista DENTRO do MenuBrilho */
  aba?: AbaDoMenu;
  children: ReactNode;
  rolagem?: Ref<ComponentRef<typeof ScrollView>>;
};

/* o título de cada página aberta (pela chave da rota), para o voltar dizer de onde a pessoa veio; e o caminho da última vez */
const titulos = new Map<string, string>();
let antes: string[] = [];

/* o fundo do tema a 80%: a barra fina deixa ver, desfocado, o que rola por baixo (#RRGGBB → #RRGGBBCC) */
const translucido = (cor: string) => (/^#[0-9a-f]{6}$/i.test(cor) ? `${cor}CC` : cor);

export function Tela({
  titulo,
  tituloBarra,
  contexto,
  cabecalho,
  direita,
  ajuda,
  ajustes,
  voltar,
  aba,
  children,
  rolagem,
}: Props) {
  const insets = useSafeAreaInsets();
  const { cores, modo } = useTema();
  const router = useRouter();
  const nav = useNavigation();
  const rota = useRoute();
  const sv = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(
    rolagem,
    () => sv.current as unknown as ComponentRef<typeof ScrollView>,
    [sv],
  );
  /* a luz do alto sobe junto com a tela, mas não desce quando a pessoa puxa o alto para baixo (Gus 01/11): fica parada atrás,
     como o fundo do iPhone, e só o conteúdo estica */
  const y = useSharedValue(0);
  const aoRolarNaTela = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    scheduleOnRN(aoRolar, e.contentOffset.y);
  });
  const luz = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(0, y.value) }],
  }));
  /* a barra fina do alto (curadoria de espaço, Gus 01/11), como no iPhone: o título grande sobe com a tela e, no lugar dele, uma
     barra de 44 pt com o nome no centro (o toque volta ao alto); nas abas, o sino à direita; nas páginas, o voltar */
  const [barra, setBarra] = useState(false);
  const barraVisivel = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [56, 84], [0, 1], Extrapolation.CLAMP),
  }));
  useAnimatedReaction(
    () => y.value > 70,
    (v, antes) => {
      if (v !== antes) scheduleOnRN(setBarra, v);
    },
  );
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
      if (voltar && !chegouVoltando(antes, agora))
        sv.current?.scrollTo({ y: 0, animated: false });
      antes = agora;
      if (voltar) setDeOnde(nomeDoVoltar(agora, titulos, voltar[0]));
    };
    if (nav.isFocused()) aoEntrar();
    return nav.addListener("focus", aoEntrar);
  }, [nav, rota.key, titulo, voltar?.[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  /* tocou na aba que já está aberta: a tela à vista sobe até o alto */
  useEffect(
    () =>
      aoPedirTopo(() => {
        if (nav.isFocused()) sv.current?.scrollTo({ y: 0, animated: true });
      }),
    [nav, sv],
  );
  /* a mesma página com outro item (outro hábito, outra conta): começa no alto */
  const params = JSON.stringify(rota.params ?? null);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else if (voltar) sv.current?.scrollTo({ y: 0, animated: false });
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View className="flex-1 bg-background">
      {/* Suave: a luz do alto, atrás do título; fora da rolagem, para não descer com o puxão do alto */}
      <Animated.View
        pointerEvents="none"
        style={[{ position: "absolute", top: 0, left: 0, right: 0 }, luz]}
      >
        <LuzDoAlto altura={insets.top + 300} />
      </Animated.View>
      <Animated.ScrollView
        ref={sv}
        onScroll={aoRolarNaTela}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 110 + 72,
          paddingHorizontal: 16,
        }}
      >
        <View className="min-h-toque flex-row items-center justify-between">
          {voltar ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Voltar para ${deOnde ?? voltar[0]}`}
              onPress={() =>
                router.canGoBack() ? router.back() : router.navigate(voltar[1])
              }
              className="min-h-toque flex-row items-center"
            >
              <Icone icone={ChevronLeft} tamanho={22} />
              <Texto className="font-media" numberOfLines={1}>
                {deOnde ?? voltar[0]}
              </Texto>
            </Pressable>
          ) : (
            <Texto
              estilo="detalhe"
              tom="suave"
              numberOfLines={1}
              className="flex-1"
            >
              {contexto ?? ""}
            </Texto>
          )}
          {/* na página dedicada, à direita uma ação só (Editar) ou nada; o sino fica nas abas */}
          {direita ??
            (voltar ? (
              ajuda ? <BotaoComoFunciona onPress={ajuda} /> : null
            ) : (
              <View className="flex-row items-center gap-2">
                {ajuda ? <BotaoComoFunciona onPress={ajuda} /> : null}
                <Sino />
                {ajustes ? <AjustesTopo /> : null}
              </View>
            ))}
        </View>
        <View className="mb-4">
          {cabecalho ?? (
            <Texto estilo="tituloGrande" accessibilityRole="header">
              {titulo}
            </Texto>
          )}
        </View>
        <SeloRede />
        {/* o anúncio do Grátis no alto de toda seção e página, logo abaixo do título (Gus, 01/11): sempre à vista, numa altura fixa */}
        <AnuncioDaTela rota={rota.name} />
        {children}
      </Animated.ScrollView>
      {/* o estilo animado num Animated.View sem classe (com cssInterop, o Reanimated o descarta no aparelho); a cor vem da View de dentro */}
      <Animated.View
        pointerEvents={barra ? "auto" : "none"}
        accessibilityElementsHidden={!barra}
        importantForAccessibility={barra ? "auto" : "no-hide-descendants"}
        style={[
          { position: "absolute", top: 0, left: 0, right: 0 },
          barraVisivel,
        ]}
      >
        {/* Suave, como a barra do iPhone: o fundo do tema translúcido, com o que rola desfocado por baixo, e um fio fino
            embaixo (antes era um bloco liso do fundo, que no escuro virava uma faixa marinho por cima do brilho e dos cartões) */}
        <View
          style={{
            paddingTop: insets.top,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: cores.border,
            overflow: "hidden",
          }}
        >
          <BlurView
            intensity={40}
            tint={modo === "escuro" ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: translucido(cores.background) }]}
          />
          <View className="h-11 flex-row items-center px-2">
            <View className="flex-1 flex-row items-center">
              {voltar ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Voltar para ${deOnde ?? voltar[0]}`}
                  onPress={() =>
                    router.canGoBack()
                      ? router.back()
                      : router.navigate(voltar[1])
                  }
                  className="min-h-toque min-w-toque justify-center"
                >
                  <Icone icone={ChevronLeft} tamanho={22} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${tituloBarra ?? titulo}, voltar ao alto`}
              onPress={() => sv.current?.scrollTo({ y: 0, animated: true })}
              className="min-h-toque max-w-[60%] justify-center px-2"
            >
              <Texto className="font-semi" numberOfLines={1}>
                {tituloBarra ?? titulo}
              </Texto>
            </Pressable>
            <View className="flex-1 flex-row items-center justify-end">
              {direita ??
                (voltar ? (
                  ajuda ? <BotaoComoFunciona onPress={ajuda} /> : null
                ) : (
                  <View className="flex-row items-center gap-1">
                    {ajuda ? <BotaoComoFunciona onPress={ajuda} /> : null}
                    <Sino />
                    {ajustes ? <AjustesTopo /> : null}
                  </View>
                ))}
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
