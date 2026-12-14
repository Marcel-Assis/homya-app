/* Tela de seção: no alto, uma linha pequena (data ou contexto) ou o voltar, o título grande e fino, como no brand book,
   e o conteúdo com margem de 16 px. À direita da linha de cima, o sino e você, com a sua borda (ou o que a tela pede). Embaixo, espaço para o menu.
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
import { Pressable, StyleSheet, View, useWindowDimensions, type ScrollView } from "react-native";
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
import { useNavigation, usePathname, useRoute, useRouter, type Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LARGURA_DO_CONTEUDO, useComputador } from "@/tema/largura";

import { SeloRede } from "@/components/SeloRede";
import { Sino } from "@/components/Sino";
import { VoceTopo } from "@/components/VoceTopo";
import {
  chavesDo,
  chegouVoltando,
  nomeDoVoltar,
  type Caminho,
} from "@/lib/caminho";

import { Icone } from "./Icone";
import { FundoLuz } from "./FundoLuz";
import { useTema } from "@/tema/TemaProvider";
import { Texto } from "./Texto";
import { SobeComTeclado } from "./Teclado";
import { CampoMya } from "./CampoMya";
import { exemplosDaPagina } from "@/dados/regras/myaDasPaginas";
import { pedirFalaNoChat, pedirFocoNoChat } from "@/dados/focoDoChat";
import { useIALiberada } from "@/dados/homya2";

/* as abas do menu de baixo (os nomes das rotas) */
export type AbaDoMenu = "index" | "eu" | "compras" | "casa" | "financas";

type Props = {
  titulo: string;
  /* o nome na barra fina que aparece ao rolar (sem ele, o título) */
  tituloBarra?: string;
  contexto?: string;
  cabecalho?: ReactNode;
  direita?: ReactNode;
  /* não aparece mais (sem o ? no alto, Gus 13/12/2026); fica para as telas que ainda passam */
  ajuda?: () => void;
  voltar?: [string, Href];
  /* a aba onde a página mora (fica acesa no menu); sem ela, vale a lista DENTRO do MenuBrilho */
  aba?: AbaDoMenu;
  children: ReactNode;
  rolagem?: Ref<ComponentRef<typeof ScrollView>>;
  /* os exemplos do campo da Mya quando a página sabe mais que o caminho (o tipo do hábito, o nome do tipo de dia): DEC-M-180 */
  mya?: string[];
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
  voltar,
  aba,
  children,
  rolagem,
  mya,
}: Props) {
  const insets = useSafeAreaInsets();
  const { cores, modo, corDaCasa } = useTema();
  const { height: altura } = useWindowDimensions();
  /* no computador (src/tema/largura.ts) o conteúdo fica numa coluna no meio e não há menu nem + embaixo */
  const computador = useComputador();
  const router = useRouter();
  const nav = useNavigation();
  const rota = useRoute();
  const sv = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(
    rolagem,
    () => sv.current as unknown as ComponentRef<typeof ScrollView>,
    [sv],
  );
  /* a rolagem, para a barra fina do alto (a luz da Seda fica parada atrás, como nas abas) */
  const y = useSharedValue(0);
  const aoRolarNaTela = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    scheduleOnRN(aoRolar, e.contentOffset.y);
  });
  /* a barra fina do alto (curadoria de espaço, Gus 01/11), como no iPhone: o título grande sobe com a tela e, no lugar dele, uma
     barra de 44 pt com o nome no centro (o toque volta ao alto); nas abas, o sino e você à direita; nas páginas, o voltar */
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
      {/* a luz da Homya Seda (Gus 04/12/2026, lote 1), parada atrás da rolagem como nas abas; no lugar da luz do alto do Suave */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: altura }}
      >
        <FundoLuz modo={modo} cor={corDaCasa} />
      </View>
      <SobeComTeclado style={{ flex: 1 }}>
      <Animated.ScrollView
        ref={sv}
        onScroll={aoRolarNaTela}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: computador ? 64 : insets.bottom + 110 + 72,
          paddingHorizontal: computador ? 32 : 16,
        }}
      >
        <View style={computador ? coluna : undefined}>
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
          {/* na página dedicada, à direita uma ação só (Editar) ou nada; o sino e você ficam nas abas */}
          {/* sem o ? no alto (DEC-M-066; pente fino de consistência, Gus 13/12/2026): o Como funciona abre sozinho na 1ª vez */}
          {direita ??
            (voltar ? null : (
              <View className="flex-row items-center gap-2">
                <Sino />
                <VoceTopo />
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
        <CampoDaPagina proprios={mya} />
        <SeloRede />
        {/* o anúncio do Grátis no alto de toda seção e página, logo abaixo do título (Gus, 01/11): sempre à vista, numa altura fixa */}
        {children}
        </View>
      </Animated.ScrollView>
      </SobeComTeclado>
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
                (voltar ? null : (
                  <View className="flex-row items-center gap-1">
                    <Sino />
                    <VoceTopo />
                  </View>
                ))}
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const coluna = { width: "100%", maxWidth: LARGURA_DO_CONTEUDO, alignSelf: "center" } as const;

/* O campo da Mya nas páginas de dentro (Gus 13/12/2026, DEC-M-171): o mesmo das abas, logo abaixo do título, com os exemplos da página
   (regras/myaDasPaginas.ts). Página fora da lista fica sem campo. O toque abre o chat pronto para escrever (no Grátis o chat mostra o
   convite do Plus); o microfone, só com a Mya liberada, abre o chat já ouvindo. */
function CampoDaPagina({ proprios }: { proprios?: string[] }) {
  const caminho = usePathname();
  const router = useRouter();
  const comIA = useIALiberada();
  const daPagina = exemplosDaPagina(caminho);
  if (!daPagina) return null;
  const exemplos = proprios?.length ? proprios : daPagina;
  return (
    <View className="mb-4">
      <CampoMya
        sugestoes={exemplos}
        aoTocar={() => (pedirFocoNoChat(), router.push("/pedir"))}
        aoFalar={comIA ? () => (pedirFalaNoChat(), router.push("/pedir")) : undefined}
      />
    </View>
  );
}
