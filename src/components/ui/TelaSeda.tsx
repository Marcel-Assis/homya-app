/* A tela de aba na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): a luz do fundo (FundoLuz) atrás de tudo, que sobe com a
   rolagem e não desce no puxão do alto; no alto, o "homya." com o ponto na cor da casa, o sino e você em botões redondos; a data em
   letras pequenas, a saudação grande e fina, e o conteúdo com margem de 16 px. Embaixo, espaço para o menu de vidro.
   Como a Tela do Suave: guarda a rolagem, volta ao alto no toque da aba aberta e mostra o selo de sem internet.
   Fica fora do index.ts pelo mesmo motivo da Tela (o sino usa as peças de lá). */
import { useEffect, useImperativeHandle, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type ScrollView } from 'react-native';
import { Bell } from 'lucide-react-native';
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { useSino } from '@/components/Sino';
import { VoceTopo } from '@/components/VoceTopo';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, MENU_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

import { FundoLuz } from './FundoLuz';
import { aoPedirTopo, aoRolar, mostrarMais } from './rolagem';

type Props = {
  /* a linha pequena de cima ("QUINTA, 3 DE DEZEMBRO") e o título grande ("Boa noite, Gus.") */
  contexto: string;
  titulo: string;
  children: ReactNode;
  rolagem?: Ref<ComponentRef<typeof ScrollView>>;
  /* ao lado do título, à direita (as setas do mês no Dinheiro) */
  aoLadoDoTitulo?: ReactNode;
  /* o toque no título (no Dinheiro, volta ao mês de hoje) */
  aoTocarTitulo?: { rotulo: string; aoTocar: () => void };
};

export function TelaSeda({ contexto, titulo, children, rolagem, aoLadoDoTitulo, aoTocarTitulo }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { cores, modo, cor } = useSeda();
  const nav = useNavigation();
  const sv = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(rolagem, () => sv.current as unknown as ComponentRef<typeof ScrollView>, [sv]);
  const y = useSharedValue(0);
  const aoRolarNaTela = useAnimatedScrollHandler(e => {
    y.value = e.contentOffset.y;
    scheduleOnRN(aoRolar, e.contentOffset.y);
  });
  /* a luz sobe com a tela, mas fica parada no puxão do alto (como o fundo do iPhone) */
  const luz = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, y.value) }] }));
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
      <Animated.View pointerEvents="none" style={[s.luz, { height }, luz]}>
        <FundoLuz modo={modo} cor={cor} />
      </Animated.View>
      <Animated.ScrollView
        ref={sv}
        onScroll={aoRolarNaTela}
        scrollEventThrottle={16}
        style={s.tela}
        contentContainerStyle={{
          paddingTop: insets.top + ESPACO_SEDA[2],
          paddingBottom: insets.bottom + MENU_SEDA.altura + 72,
          paddingHorizontal: ESPACO_SEDA[6],
        }}>
        <View style={s.topo}>
          <Text style={[s.marca, { color: cores.texto }]} accessibilityRole="header" accessibilityLabel="Homya">
            homya<Text style={{ color: cores.marca }}>.</Text>
          </Text>
          <View style={s.botoes}>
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
        <SeloRede />
        <View style={s.conteudo}>{children}</View>
      </Animated.ScrollView>
    </View>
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
      <Bell color={cores.texto} size={20} strokeWidth={2.4} />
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
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, marginTop: ESPACO_SEDA[4] },
  marca: { fontSize: 22, fontFamily: FONTE.forte, letterSpacing: -0.5 },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  redondo: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  numero: { position: 'absolute', right: -2, top: -2, minWidth: 18, height: 18, borderRadius: 9, borderWidth: 2, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontSize: 10, fontFamily: FONTE.semi },
  novo: { position: 'absolute', right: 2, top: 2, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  contexto: { marginTop: ESPACO_SEDA[7], fontSize: 12, letterSpacing: 1.8, fontFamily: FONTE.regular },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[1] },
  tituloToque: { flex: 1 },
  titulo: { fontSize: 34, lineHeight: 40, letterSpacing: -1, fontFamily: FONTE.leve },
  conteudo: { marginTop: ESPACO_SEDA[6], gap: ESPACO_SEDA[6] },
});
