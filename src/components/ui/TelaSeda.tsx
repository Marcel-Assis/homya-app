/* A tela de aba na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): a luz do fundo (FundoLuz) atrás de tudo, parada como
   um papel de parede (Gus 04/12: fica fixa na rolagem); no alto, o "homya." com o ponto na cor da casa, o sino e você em botões redondos; a data em
   letras pequenas, a saudação grande e fina, e o conteúdo com margem de 16 px. Embaixo, espaço para o menu de vidro.
   Como a Tela do Suave: guarda a rolagem, volta ao alto no toque da aba aberta e mostra o selo de sem internet.
   Fica fora do index.ts pelo mesmo motivo da Tela (o sino usa as peças de lá). */
import { createContext, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type ScrollView } from 'react-native';
import { Bell, Trophy } from 'lucide-react-native';
import Animated, { cancelAnimation, Easing, useAnimatedRef, withSpring, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useNavigation, useRouter } from 'expo-router';
import { useJogo } from '@/dados/pontos';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { useSino } from '@/components/Sino';
import { VoceTopo } from '@/components/VoceTopo';
import { useSeda } from '@/tema/TemaProvider';
import { ALTURA_DO_CAMPO_EMBAIXO, ALTURA_DO_MENU_COM_FOLGA, ALTURA_DOS_FLUTUANTES, BAIXO_DO_CAMPO_IA, ESPACO_SEDA, MENU_SEDA, MYA, TAMANHO_DO_FLUTUANTE, TAMANHO_DO_MAIS } from '@/tema/seda';
import { MARGEM_DA_MYA, faixaDaMya, guardarLugarDaMya, lugarAoSoltar, posicaoDaMya, useLugarDaMya, type FaixaDaMya, type LugarDaMya } from './lugarDaMya';
import { FONTE } from '@/tema/tokens';

import { FundoLuz } from './FundoLuz';
import { MOV, useMenosMovimento } from './Movimento';
import { AlvoPasseio } from './Passeio';
import { Mya, OLHAR_NO_BALAO, olharAoRolar, olharNaPagina, useMyaAcesa, useOlharDaRolagem } from './mya';
import { SobeComTeclado } from './Teclado';
import { aoPedirTopo, aoRolar, mostrarMais, useMaisEscondido, useRolandoParaBaixo } from './rolagem';
import { tam } from '@/tema/escala';
import { LARGURA_DO_CONTEUDO, useComputador } from '@/tema/largura';

type Props = {
  /* a linha pequena de cima ("QUINTA, 3 DE DEZEMBRO") e o título grande ("Boa noite, Gus.") */
  contexto: string;
  titulo: string;
  children: ReactNode;
  rolagem?: Ref<ComponentRef<typeof ScrollView>>;
  /* ao lado do título, à direita (as setas do mês em Finanças) */
  aoLadoDoTitulo?: ReactNode;
  /* o toque no título (em Finanças, volta ao mês de hoje) */
  aoTocarTitulo?: { rotulo: string; aoTocar: () => void };
  /* a Mya flutuante de toda aba (Gus 10/12/2026: o campo da Mya de baixo saiu, a Mya virou botão acima do +). aoTocar abre o chat;
     sugestoes, aoMais e dica ficaram de quando era campo e não aparecem mais */
  ia?: { sugestoes: string[]; aoTocar: () => void; aoMais?: () => void; dica?: string };
  /* o nome da Mya flutuante no passeio da aba (ui/Passeio.tsx), quando ele a mostra (o Hoje: "hoje.mya") */
  alvoDaMya?: string;
  /* o filtro da aba (AbasSeda), logo abaixo do título (DEC-M-022) */
  abas?: ReactNode;
  /* (o ? e o calendário saíram do alto no redesenho de 10/12/2026: ficam só o sino e a foto, iguais em todas as abas; a Ajuda
     mora no Seu perfil e a agenda abre pelo "Agenda" da lista do Hoje) */
  /* no lugar do campo da IA de baixo, quando a tela não tem campo: um botão fixo (no Grátis, o teste do Plus em Finanças,
     Gus 06/12/2026). Some e volta com o +, como o campo */
  fixo?: ReactNode;
  /* a cada passo da rolagem (para a tela saber o que está à vista) */
  aoRolarTela?: () => void;
  /* o balão da Mya flutuante (Gus 11/12/2026: no lugar do cartão fixo de sugestão): a peça que monta o balão (CartaoSugestaoIA
     jeito="balao") lê useBalaoDaMya para saber se está aberto. Abre ao entrar na aba e fecha na primeira rolagem para baixo */
  balao?: ReactNode;
};

/* O balão da Mya: aberto = à vista; fechar = o X (só até voltar à aba); tem = a peça avisa que achou uma ideia (a Mya olha para ela) */
/* lado e alinhamento dizem para onde a ponta aponta: a Mya arrastável pode estar em qualquer canto (DEC-M-098) */
type BalaoDaMya = { aberto: boolean; fechar: () => void; avisar: (tem: boolean) => void; lado: 'dir' | 'esq'; alinha: 'cima' | 'baixo' };
const ContextoDoBalao = createContext<BalaoDaMya>({ aberto: false, fechar: () => {}, avisar: () => {}, lado: 'dir', alinha: 'baixo' });
export const useBalaoDaMya = () => useContext(ContextoDoBalao);


export function TelaSeda({ contexto, titulo, children, rolagem, aoLadoDoTitulo, aoTocarTitulo, ia, abas, fixo, aoRolarTela, balao, alvoDaMya }: Props) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const { cores, modo, cor } = useSeda();
  const nav = useNavigation();
  /* no computador (src/tema/largura.ts): o "homya." e a Mya moram no menu da lateral, e o conteúdo fica numa coluna no meio */
  const computador = useComputador();
  const sv = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(rolagem, () => sv.current as unknown as ComponentRef<typeof ScrollView>, [sv]);
  const aoRolarNaTela = useAnimatedScrollHandler(e => {
    scheduleOnRN(aoRolar, e.contentOffset.y);
    scheduleOnRN(olharAoRolar, e.contentOffset.y);
    if (aoRolarTela) scheduleOnRN(aoRolarTela);
  });
  /* o balão abre ao entrar na aba e só fecha de vez no X (ou no "Agora não"); enquanto a pessoa desce a tela ele sai da frente e
     volta quando a rolagem para, ao subir ou perto do alto (Gus 11/12/2026: antes sumia para sempre na primeira rolagem) */
  const [balaoAberto, setBalaoAberto] = useState(true);
  const [temBalao, setTemBalao] = useState(false);
  const rolando = useRolandoParaBaixo();
  /* com um campo em foco (o "Anotar item" de Compras) o balão também sai da frente, como a Mya e o +, e volta ao sair do campo */
  const digitando = useMaisEscondido();
  const balaoAVista = balaoAberto && !rolando && !digitando;
  /* a Mya arrastável (DEC-M-098): a faixa livre vai de baixo da linha do sino até acima do + */
  const lugar = useLugarDaMya();
  const faixa = faixaDaMya(
    height,
    insets.top + ESPACO_SEDA[2] * 2 + 48 + ESPACO_SEDA[4],
    insets.bottom + ALTURA_DO_MENU_COM_FOLGA + TAMANHO_DO_MAIS + ESPACO_SEDA[4],
    TAMANHO_DO_FLUTUANTE,
  );
  const altoDaMya = posicaoDaMya(lugar, width, faixa, TAMANHO_DO_FLUTUANTE).y;
  /* o balão fica ao lado da Mya, do outro lado da tela: com ela na metade de cima, alinhado pelo alto; na de baixo, pelo pé */
  const alinha: 'cima' | 'baixo' = lugar.alto <= 0.5 ? 'cima' : 'baixo';
  const contextoDoBalao = useMemo<BalaoDaMya>(
    () => ({ aberto: balaoAVista, fechar: () => setBalaoAberto(false), avisar: setTemBalao, lado: lugar.lado, alinha }),
    [balaoAVista, lugar.lado, alinha],
  );
  /* com a Mya no alto à direita (o lugar padrão), a linha do título abre espaço para ela não cobrir o que fica ao lado do título (as
     setas do mês em Finanças, os rostos de quem mora na Casa) */
  const myaNoTitulo = !!ia && !computador && lugar.lado === 'dir' && altoDaMya < faixa.min + 120;
  const vaoDaMya = MARGEM_DA_MYA + TAMANHO_DO_FLUTUANTE + ESPACO_SEDA[3];
  const lugarDoBalao = {
    left: lugar.lado === 'esq' ? vaoDaMya : ESPACO_SEDA[4],
    right: lugar.lado === 'esq' ? ESPACO_SEDA[4] : vaoDaMya,
    ...(alinha === 'cima' ? { top: altoDaMya } : { bottom: height - altoDaMya - TAMANHO_DO_FLUTUANTE }),
  };
  useEffect(() => {
    const aoEntrar = () => (mostrarMais(), olharNaPagina(), setBalaoAberto(true));
    if (nav.isFocused()) aoEntrar();
    return nav.addListener('focus', aoEntrar);
  }, [nav]);
  useEffect(
    () =>
      aoPedirTopo(() => {
        if (nav.isFocused()) sv.current?.scrollTo({ y: 0, animated: true });
      }),
    [nav, sv],
  );
  return (
    <View style={[s.tela, { backgroundColor: cores.fundo }]}>
      {/* a luz fica parada atrás da rolagem, como um papel de parede (Gus, 04/12/2026: "não deveria ser fixo?") */}
      <Animated.View pointerEvents="none" style={[s.luz, { height }]}>
        <FundoLuz modo={modo} cor={cor} />
      </Animated.View>
      <SobeComTeclado style={{ flex: 1 }}>
      <Animated.ScrollView
        ref={sv}
        onScroll={aoRolarNaTela}
        scrollEventThrottle={16}
        style={s.tela}
        contentContainerStyle={{
          paddingTop: insets.top + ESPACO_SEDA[2],
          paddingBottom: computador
            ? ESPACO_SEDA[8] * 2 + (fixo ? ALTURA_DO_CAMPO_EMBAIXO : 0)
            : ia
              ? /* a Mya e o + ficam sempre à vista (Gus 11/12/2026): o fim da aba rola até acima do + */
                insets.bottom + ALTURA_DOS_FLUTUANTES + ESPACO_SEDA[4]
              : insets.bottom + MENU_SEDA.altura + 72 + (fixo ? ALTURA_DO_CAMPO_EMBAIXO : 0),
          paddingHorizontal: computador ? ESPACO_SEDA[8] : ESPACO_SEDA[6],
        }}>
        <View style={computador ? s.coluna : undefined}>
        <View style={[s.topo, computador && s.topoComputador]}>
          {computador ? null : (
            <Text style={[s.marca, { color: cores.texto }]} accessibilityRole="header" accessibilityLabel="Homya">
              homya<Text style={{ color: cores.marca }}>.</Text>
            </Text>
          )}
          <View style={s.botoes}>
            <TrofeuDaLiga />
            <SinoSeda />
            <VoceTopo />
          </View>
        </View>
        <Text style={[s.contexto, { color: cores['texto-suave'] }]} numberOfLines={1}>
          {contexto}
        </Text>
        <View style={[s.tituloLinha, myaNoTitulo && { paddingRight: TAMANHO_DO_FLUTUANTE + ESPACO_SEDA[2] }]}>
          <Pressable
            disabled={!aoTocarTitulo}
            onPress={aoTocarTitulo?.aoTocar}
            accessibilityRole={aoTocarTitulo ? 'button' : 'header'}
            accessibilityLabel={aoTocarTitulo ? `${titulo}${contexto ? `, ${contexto}` : ''}. ${aoTocarTitulo.rotulo}` : undefined}
            style={s.tituloToque}>
            <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header" numberOfLines={1}>
              {titulo}
            </Text>
          </Pressable>
          {aoLadoDoTitulo}
        </View>
        {abas ? <View style={s.abas}>{abas}</View> : null}
        <SeloRede />
        <View style={s.conteudo}>{children}</View>
        </View>
      </Animated.ScrollView>
      </SobeComTeclado>
      {/* a Mya flutuante é arrastável e começa em cima à direita; o + fica embaixo à direita (Gus 12/12/2026, DEC-M-098; antes,
          DEC-M-073 e DEC-M-079, ela ficava no canto do polegar junto do +) */}
      {ia && !computador ? (
        <>
          <MyaFlutuante lugar={lugar} faixa={faixa} largura={width} aoTocar={ia.aoTocar} olhaOBalao={balaoAVista && temBalao} alvo={alvoDaMya} />
          {balao ? (
            <ContextoDoBalao.Provider value={contextoDoBalao}>
              <View pointerEvents="box-none" style={[s.balao, lugarDoBalao]}>
                {balao}
              </View>
            </ContextoDoBalao.Provider>
          ) : null}
        </>
      ) : fixo ? (
        <Embaixo baixo={computador ? ESPACO_SEDA[6] : insets.bottom + BAIXO_DO_CAMPO_IA}>
          <View style={[s.fixo, computador && s.coluna]}>{fixo}</View>
        </Embaixo>
      ) : null}
    </View>
  );
}

/* o botão fixo de baixo sai junto com o + só enquanto um campo tem o foco; a rolagem não o esconde (Gus 11/12/2026) */
function Embaixo({ baixo, children }: { baixo: number; children: ReactNode }) {
  const escondido = useMaisEscondido();
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(escondido ? 0 : 1, { duration: MOV.normal, easing: MOV.saida });
  }, [escondido, v]);
  const anim = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 24 }] }));
  return (
    <Animated.View pointerEvents={escondido ? 'none' : 'box-none'} style={[s.campoBaixo, { bottom: baixo }, anim]}>
      {children}
    </Animated.View>
  );
}

/* A Mya flutuante (Gus 10/12/2026, prints mya-e-mais/mya-tamanho-do-mais): o campo da Mya saiu de baixo e a própria Mya virou um
   botão redondo do tamanho do +. Tem as animações e a aparência que a pessoa escolheu em Sua Mya, e no Grátis fica apagada (o brilho
   segue o plano, como em todo lugar). Fica sempre à vista ao rolar (Gus 11/12/2026); só sai, com o +, enquanto um campo tem o foco.
   É arrastável (Gus 12/12/2026, DEC-M-098): ao soltar, gruda no canto mais perto, na altura em que foi solta (lugarDaMya.ts); o leitor
   de tela tem a ação "Mudar a Mya de lado". O toque abre o chat já pronto para escrever (focoDoChat.ts, chamado pelo aoTocar de cada aba). */
const TAMANHO_DA_MYA = Math.round((TAMANHO_DO_FLUTUANTE * 200) / 112);
type PropsDaMya = { lugar: LugarDaMya; faixa: FaixaDaMya; largura: number; aoTocar: () => void; olhaOBalao: boolean; alvo?: string };
function MyaFlutuante({ lugar, faixa, largura, aoTocar, olhaOBalao, alvo }: PropsDaMya) {
  const escondido = useMaisEscondido();
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(escondido ? 0 : 1, { duration: MOV.normal, easing: MOV.saida });
  }, [escondido, v]);
  const p = posicaoDaMya(lugar, largura, faixa, TAMANHO_DO_FLUTUANTE);
  const x = useSharedValue(p.x);
  const y = useSharedValue(p.y);
  const arrastando = useSharedValue(0);
  /* o lugar guardado (de outra aba, ou lido do aparelho) e a tela girando levam a Mya junto, sem pulo no meio de um arrasto */
  useEffect(() => {
    if (arrastando.value) return;
    x.value = withTiming(p.x, { duration: MOV.normal, easing: MOV.saida });
    y.value = withTiming(p.y, { duration: MOV.normal, easing: MOV.saida });
  }, [p.x, p.y, x, y, arrastando]);
  /* depois de um arrasto, o toque que termina nele não abre o chat */
  const acabouDeArrastar = useRef(false);
  const marcarArrasto = (sim: boolean) => {
    acabouDeArrastar.current = sim;
  };
  const soltarAqui = (l: LugarDaMya) => {
    guardarLugarDaMya(l);
    setTimeout(() => marcarArrasto(false), 250);
  };
  const inicio = useSharedValue({ x: 0, y: 0 });
  const arrasto = usePanGesture({
    activeOffsetX: [-8, 8],
    activeOffsetY: [-8, 8],
    onActivate: () => {
      'worklet';
      arrastando.value = 1;
      inicio.value = { x: x.value, y: y.value };
      scheduleOnRN(marcarArrasto, true);
    },
    onUpdate: e => {
      'worklet';
      x.value = Math.min(largura - TAMANHO_DO_FLUTUANTE, Math.max(0, inicio.value.x + e.translationX));
      y.value = Math.min(faixa.max, Math.max(faixa.min, inicio.value.y + e.translationY));
    },
    onDeactivate: () => {
      'worklet';
      arrastando.value = 0;
      const l = lugarAoSoltar(x.value, y.value, largura, faixa, TAMANHO_DO_FLUTUANTE);
      x.value = withSpring(l.lado === 'esq' ? MARGEM_DA_MYA : largura - MARGEM_DA_MYA - TAMANHO_DO_FLUTUANTE, { damping: 18, stiffness: 180 });
      scheduleOnRN(soltarAqui, l);
    },
  });
  const anim = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateX: x.value }, { translateY: y.value + (1 - v.value) * 24 }, { scale: (0.8 + 0.2 * v.value) * (arrastando.value ? 1.08 : 1) }],
  }));
  /* ela olha para a página e segue a rolagem com os olhos (Gus 11/12/2026, olhar.ts) */
  const daRolagem = useOlharDaRolagem();
  const olhar = olhaOBalao ? OLHAR_NO_BALAO : daRolagem;
  return (
    <Animated.View pointerEvents={escondido ? 'none' : 'box-none'} style={[s.myaFlutuante, anim]}>
      <GestureDetector gesture={arrasto}>
        {/* o recorte do passeio do Hoje segue a Mya onde ela estiver (ui/Passeio.tsx) */}
        <AlvoPasseio nome={alvo}>
        <Pressable
          onPress={() => {
            if (!acabouDeArrastar.current) aoTocar();
          }}
          accessibilityRole="button"
          accessibilityLabel="Falar com a Mya"
          accessibilityHint="Para mudar a Mya de lugar, segure e arraste"
          accessibilityActions={[{ name: 'mudarDeLado', label: 'Mudar a Mya de lado' }]}
          onAccessibilityAction={e => {
            if (e.nativeEvent.actionName === 'mudarDeLado') guardarLugarDaMya({ ...lugar, lado: lugar.lado === 'dir' ? 'esq' : 'dir' });
          }}
          style={({ pressed }) => [s.myaBotao, { transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
          <BrilhoDaMya />
          {/* solta, sem fundo (Gus 10/12/2026 12:59Z), com o corpo da largura do + (o corpo ocupa 112 de 200 do desenho) */}
          <View pointerEvents="none" style={s.myaDesenho}>
            <Mya tamanho={TAMANHO_DA_MYA} olhar={olhar} />
          </View>
        </Pressable>
        </AlvoPasseio>
      </GestureDetector>
    </Animated.View>
  );
}

/* O brilho atrás da Mya flutuante (Gus 11/12/2026): uma luz suave na cor da casa (mya-1..3) que sai um pouco em volta dela, como a
   LuzGirando do chat. São três manchas redondas em degradê que somem nas bordas (sem filtro de desfoque, leve no Android), um pouco
   fora do centro, girando devagar juntas (uma volta a cada MYA.giroS × 2); quem pediu menos movimento vê o brilho parado. No Grátis
   a Mya fica apagada e o brilho não aparece, como em todo lugar. Só enfeite: não muda o toque nem o que o leitor de tela lê. */
const ALCANCE_DO_BRILHO = Math.round(TAMANHO_DO_FLUTUANTE * 0.45); // quanto a luz sai para fora do corpo, em px
const LADO_DO_BRILHO = TAMANHO_DO_FLUTUANTE + 2 * ALCANCE_DO_BRILHO;
function BrilhoDaMya() {
  const { cores, modo } = useSeda();
  const acesa = useMyaAcesa();
  const menos = useMenosMovimento();
  const giro = useSharedValue(0);
  useEffect(() => {
    if (menos || !acesa) return;
    giro.value = 0;
    giro.value = withRepeat(withTiming(1, { duration: MYA.giroS * 2000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(giro);
  }, [menos, acesa, giro]);
  const anim = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value * 360}deg` }] }));
  if (!acesa) return null;
  const forca = MYA.brilhoFlutuante[modo];
  const L = LADO_DO_BRILHO, c = L / 2, d = TAMANHO_DO_FLUTUANTE * 0.14; // o quanto cada mancha sai do centro
  const manchas = [
    { cor: cores['mya-1'], x: c - d, y: c - d * 0.6, r: L * 0.42 },
    { cor: cores['mya-2'], x: c + d, y: c - d * 0.4, r: L * 0.4 },
    { cor: cores['mya-3'], x: c, y: c + d, r: L * 0.4 },
  ];
  return (
    <Animated.View pointerEvents="none" style={[s.brilho, anim]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={L} height={L}>
        <Defs>
          {manchas.map((m, i) => (
            <RadialGradient key={i} id={`brilhoMya${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={m.cor} stopOpacity={forca} />
              <Stop offset="0.45" stopColor={m.cor} stopOpacity={forca * 0.5} />
              <Stop offset="1" stopColor={m.cor} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {manchas.map((m, i) => (
          <Circle key={i} cx={m.x} cy={m.y} r={m.r} fill={`url(#brilhoMya${i})`} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/* o troféu ao lado do sino abre a Liga das casas (Gus 12/12/2026 10:05Z: "a Liga não pode sair, seria interessante ter um ícone de
   troféu no alto do app, do lado de notificações, pra ficar mais visível"; DEC-M-099). Some com a liga desligada */
function TrofeuDaLiga() {
  const { liga } = useJogo();
  const { cores } = useSeda();
  const router = useRouter();
  if (!liga) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Liga das casas" onPress={() => router.push('/casa/liga')} style={[s.redondo, { borderColor: cores.borda }]}>
      <Trophy color={cores.texto} size={tam(20)} strokeWidth={2.4} />
    </Pressable>
  );
}

/* o sino num botão redondo de contorno fino; o número do que espera resposta no canto, invertido */
function SinoSeda() {
  const { abrir, novo, n } = useSino();
  const { cores } = useSeda();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n ? `Avisos: ${n} para você responder` : novo ? 'Avisos: tem novidade' : 'Avisos'}
      onPress={abrir}
      style={[s.redondo, { borderColor: cores.borda }]}>
      <Bell color={cores.texto} size={tam(20)} strokeWidth={2.4} />
      {n ? (
        <View style={[s.numero, { backgroundColor: cores.acao, borderColor: cores.fundo }]}>
          <Text style={[s.numeroTexto, { color: cores['acao-texto'] }]}>{n > 9 ? '9+' : n}</Text>
        </View>
      ) : novo ? (
        <View style={[s.novo, { backgroundColor: cores.marca, borderColor: cores.fundo }]} />
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  luz: { position: 'absolute', top: 0, left: 0, right: 0 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, marginTop: ESPACO_SEDA[2] },
  topoComputador: { justifyContent: 'flex-end' },
  coluna: { width: '100%', maxWidth: LARGURA_DO_CONTEUDO, alignSelf: 'center' },
  /* a Mya arrastável anda por translate a partir do canto de cima à esquerda (lugarDaMya.ts) */
  myaFlutuante: { position: 'absolute', left: 0, top: 0 },
  /* o balão fica do outro lado da Mya, com a ponta apontando para ela (o lugar sai de lugarDoBalao) */
  balao: { position: 'absolute' },
  myaBotao: { width: TAMANHO_DO_FLUTUANTE, height: TAMANHO_DO_FLUTUANTE, borderRadius: TAMANHO_DO_FLUTUANTE / 2, overflow: 'visible' },
  /* o desenho é maior que o corpo (estrela e brilho em volta): o corpo (x 44 a 156, y 62 a 154 em 200) cai em cima do botão */
  brilho: { position: 'absolute', left: -ALCANCE_DO_BRILHO, top: -ALCANCE_DO_BRILHO, width: LADO_DO_BRILHO, height: LADO_DO_BRILHO },
  myaDesenho: { position: 'absolute', left: -TAMANHO_DA_MYA * 0.22, top: -TAMANHO_DA_MYA * 0.31 + (TAMANHO_DO_FLUTUANTE - TAMANHO_DA_MYA * 0.46) / 2 },
  campoBaixo: { position: 'absolute', left: ESPACO_SEDA[4], right: ESPACO_SEDA[4], flexDirection: 'row', alignItems: 'center' },
  fixo: { flex: 1 },
  abas: { marginTop: ESPACO_SEDA[3] },
  marca: { fontSize: tam(22), fontFamily: FONTE.forte, letterSpacing: -tam(0.5) },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  redondo: { width: 44, height: 44, borderRadius: tam(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  numero: { position: 'absolute', right: -tam(2), top: -tam(2), minWidth: tam(18), height: tam(18), borderRadius: tam(9), borderWidth: 2, paddingHorizontal: tam(3), alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontSize: tam(10), fontFamily: FONTE.semi },
  novo: { position: 'absolute', right: tam(2), top: tam(2), width: tam(10), height: tam(10), borderRadius: tam(5), borderWidth: 2 },
  contexto: { marginTop: ESPACO_SEDA[6], fontSize: tam(15), fontFamily: FONTE.regular },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[1] },
  tituloToque: { flex: 1 },
  titulo: { fontSize: tam(34), lineHeight: tam(40), letterSpacing: -tam(1), fontFamily: FONTE.regular },
  conteudo: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[6] },
});
