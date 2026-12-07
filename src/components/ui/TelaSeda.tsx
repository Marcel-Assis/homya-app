/* A tela de aba na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): a luz do fundo (FundoLuz) atrás de tudo, parada como
   um papel de parede (Gus 04/12: fica fixa na rolagem); no alto, o "homya." com o ponto na cor da casa, o sino e você em botões redondos; a data em
   letras pequenas, a saudação grande e fina, e o conteúdo com margem de 16 px. Embaixo, espaço para o menu de vidro.
   Como a Tela do Suave: guarda a rolagem, volta ao alto no toque da aba aberta e mostra o selo de sem internet.
   Fica fora do index.ts pelo mesmo motivo da Tela (o sino usa as peças de lá). */
import { useEffect, useImperativeHandle, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type ScrollView } from 'react-native';
import { Bell, CalendarDays } from 'lucide-react-native';
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { useSino } from '@/components/Sino';
import { VoceTopo } from '@/components/VoceTopo';
import { useSeda } from '@/tema/TemaProvider';
import { ALTURA_DO_CAMPO_EMBAIXO, BAIXO_DO_CAMPO_IA, BOTAO_AO_LADO_DO_CAMPO, ESPACO_SEDA, MENU_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

import { FundoLuz } from './FundoLuz';
import { BotaoGuia } from './GuiaSeda';
import { MOV } from './Movimento';
import { CampoIA } from './Seda';
import { SobeComTeclado } from './Teclado';
import { aoPedirTopo, aoRolar, mostrarMais, useMaisEscondido } from './rolagem';
import { tam } from '@/tema/escala';
import { useUsoGuardado } from '@/dados/usoIA';
import { contadorDoCampo } from '@/dados/regras/usoIA';
import { mesChave } from '@/lib/datas';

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
  /* o campo da IA do alto (toda aba tem, sem botão de IA): a TelaSeda o põe no lugar certo do topo */
  ia?: { sugestoes: string[]; aoTocar: () => void; botaoAoLado?: boolean };
  /* o filtro da aba (AbasSeda), logo abaixo do título (DEC-M-022) */
  abas?: ReactNode;
  /* o ? do alto: abre o guia de uso da aba (GuiasSeda) */
  ajuda?: () => void;
  /* o calendário do alto (só no Hoje, Gus 07/12/2026): um botão redondo entre o ? e o sino que abre a Semana e o Mês */
  calendario?: () => void;
  /* no lugar do campo da IA de baixo, quando a tela não tem campo: um botão fixo (no Grátis, o teste do Plus em Finanças,
     Gus 06/12/2026). Some e volta com o +, como o campo */
  fixo?: ReactNode;
  /* a cada passo da rolagem (para a tela saber o que está à vista) */
  aoRolarTela?: () => void;
};


export function TelaSeda({ contexto, titulo, children, rolagem, aoLadoDoTitulo, aoTocarTitulo, ia, abas, ajuda, calendario, fixo, aoRolarTela }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { cores, modo, cor } = useSeda();
  const nav = useNavigation();
  const sv = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(rolagem, () => sv.current as unknown as ComponentRef<typeof ScrollView>, [sv]);
  const aoRolarNaTela = useAnimatedScrollHandler(e => {
    scheduleOnRN(aoRolar, e.contentOffset.y);
    if (aoRolarTela) scheduleOnRN(aoRolarTela);
  });
  useEffect(() => {
    const aoEntrar = () => mostrarMais();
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
          paddingBottom: insets.bottom + MENU_SEDA.altura + 72 + ((ia && !ia.botaoAoLado) || fixo ? ALTURA_DO_CAMPO_EMBAIXO : 0),
          paddingHorizontal: ESPACO_SEDA[6],
        }}>
        <View style={s.topo}>
          <Text style={[s.marca, { color: cores.texto }]} accessibilityRole="header" accessibilityLabel="Homya">
            homya<Text style={{ color: cores.marca }}>.</Text>
          </Text>
          <View style={s.botoes}>
            {ajuda ? <BotaoGuia onPress={ajuda} /> : null}
            {calendario ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Calendário: a semana e o mês" onPress={calendario} style={[s.redondo, { borderColor: cores.borda }]}>
                <CalendarDays color={cores.texto} size={tam(20)} strokeWidth={2} />
              </Pressable>
            ) : null}
            <SinoSeda />
            <VoceTopo />
          </View>
        </View>
        <Text style={[s.contexto, { color: cores['texto-suave'] }]} numberOfLines={1}>
          {contexto.toUpperCase()}
        </Text>
        <View style={s.tituloLinha}>
          <Pressable
            disabled={!aoTocarTitulo}
            onPress={aoTocarTitulo?.aoTocar}
            accessibilityRole={aoTocarTitulo ? 'button' : 'header'}
            accessibilityLabel={aoTocarTitulo ? `${titulo}. ${aoTocarTitulo.rotulo}` : undefined}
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
      </Animated.ScrollView>
      </SobeComTeclado>
      {/* o campo da IA fica parado logo acima do menu, perto do polegar (Gus, 05/12/2026, DEC-M-032); o + sobe para cima dele.
          Em Compras, o carrinho fica ao lado do campo, na mesma linha, para os dois não cobrirem o "Anotar item" (Gus 06/12/2026) */}
      {ia ? (
        <Embaixo baixo={insets.bottom + BAIXO_DO_CAMPO_IA} direita={ia.botaoAoLado}>
          <CampoIAComContador ia={ia} />
        </Embaixo>
      ) : fixo ? (
        <Embaixo baixo={insets.bottom + BAIXO_DO_CAMPO_IA}>
          <View style={s.fixo}>{fixo}</View>
        </Embaixo>
      ) : null}
    </View>
  );
}

/* o campo da IA de baixo (ou o botão fixo) some junto com o + ao rolar para baixo e volta com ele (ao subir ou quando a rolagem para) */
function Embaixo({ baixo, direita, children }: { baixo: number; direita?: boolean; children: ReactNode }) {
  const escondido = useMaisEscondido();
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(escondido ? 0 : 1, { duration: MOV.normal, easing: MOV.saida });
  }, [escondido, v]);
  const anim = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 24 }] }));
  return (
    <Animated.View pointerEvents={escondido ? 'none' : 'box-none'} style={[s.campoBaixo, { bottom: baixo }, direita && { right: ESPACO_SEDA[4] + BOTAO_AO_LADO_DO_CAMPO + ESPACO_SEDA[2] }, anim]}>
      {children}
    </Animated.View>
  );
}

/* o campo de baixo com quantos pedidos da IA restam no mês (o último número que o servidor mandou, guardado no aparelho) */
function CampoIAComContador({ ia }: { ia: NonNullable<Props['ia']> }) {
  const uso = useUsoGuardado();
  return <CampoIA compacto solido sugestoes={ia.sugestoes} aoTocar={ia.aoTocar} contador={contadorDoCampo(uso, mesChave())} />;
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
  campoBaixo: { position: 'absolute', left: ESPACO_SEDA[4], right: ESPACO_SEDA[4], flexDirection: 'row', alignItems: 'center' },
  fixo: { flex: 1 },
  abas: { marginTop: ESPACO_SEDA[3] },
  marca: { fontSize: tam(22), fontFamily: FONTE.forte, letterSpacing: -tam(0.5) },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  redondo: { width: 44, height: 44, borderRadius: tam(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  numero: { position: 'absolute', right: -tam(2), top: -tam(2), minWidth: tam(18), height: tam(18), borderRadius: tam(9), borderWidth: 2, paddingHorizontal: tam(3), alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontSize: tam(10), fontFamily: FONTE.semi },
  novo: { position: 'absolute', right: tam(2), top: tam(2), width: tam(10), height: tam(10), borderRadius: tam(5), borderWidth: 2 },
  contexto: { marginTop: ESPACO_SEDA[6], fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[1] },
  tituloToque: { flex: 1 },
  titulo: { fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(1), fontFamily: FONTE.leve },
  conteudo: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[6] },
});
