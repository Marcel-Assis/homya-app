/* A janela da Homya Seda (Gus, 04/12/2026, DEC-M-020): a folha que sobe por cima da tela, no fundo da Seda, com o título grande e fino
   à esquerda e o X num botão redondo de contorno à direita (como o sino e você no alto das abas). Começa no alto toda vez que abre e sobe com o teclado como a Janela (Concluir no iPhone, toque que não fecha o teclado).
   A primeira a usar é a janela Avisos do sino (Gus, 04/12: "a janela de notificações está com o padrão antigo"). */
import { useEffect, useMemo, useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

import { BarraDaJanela, ComBarraDoTeclado, topoNoAndroid } from './Teclado';
import { tam } from '@/tema/escala';
import { useComputador } from '@/tema/largura';
import { JanelaNoMeio } from './NoMeio';

/* fixo: uma faixa que fica parada embaixo, fora da rolagem (a do presente na tela do Plus, Gus 10/12/2026) */
export function JanelaSeda({ aberta, titulo, aoFechar, children, fixo }: { aberta: boolean; titulo: string; aoFechar: () => void; children: ReactNode; fixo?: ReactNode }) {
  const { cores } = useSeda();
  const insets = useSafeAreaInsets();
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (aberta) rolagem.current?.scrollTo({ y: 0, animated: false });
  }, [aberta]);
  /* no computador, a janela abre no meio da tela (NoMeio.tsx) */
  const computador = useComputador();
  const Fora = computador ? JanelaNoMeio : JanelaCheia;
  return (
    <Fora aberta={aberta} aoFechar={aoFechar}>
      <ComBarraDoTeclado>
        <KeyboardAvoidingView behavior="padding" style={[s.folha, { backgroundColor: cores.fundo }]}>
        <View style={[s.topo, { paddingTop: ESPACO_SEDA[4] + topoNoAndroid(insets.top) }]}>
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header" numberOfLines={1}>
            {titulo}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={[s.fechar, { borderColor: cores.borda }]}>
            <X color={cores.texto} size={tam(20)} strokeWidth={2} />
          </Pressable>
        </View>
        <ScrollView ref={rolagem} keyboardShouldPersistTaps="handled" style={contida} contentContainerStyle={[s.conteudo, { paddingBottom: fixo ? ESPACO_SEDA[4] : insets.bottom + ESPACO_SEDA[8] }]}>
          {children}
        </ScrollView>
        {fixo ? <View style={[s.fixo, { borderTopColor: cores.borda, paddingBottom: insets.bottom + ESPACO_SEDA[2] }]}>{fixo}</View> : null}
          <BarraDaJanela />
        </KeyboardAvoidingView>
      </ComBarraDoTeclado>
    </Fora>
  );
}

/* no celular, a folha que cobre a tela */
function JanelaCheia({ aberta, aoFechar, children }: { aberta: boolean; aoFechar: () => void; children: ReactNode }) {
  return (
    <Modal visible={aberta} animationType="slide" presentationStyle="pageSheet" statusBarTranslucent navigationBarTranslucent onRequestClose={aoFechar}>
      {children}
    </Modal>
  );
}

/* A folha curta (Gus 10/12/2026, retornos do teste da Mya: "a tela após clicar na sugestão tem muito espaço vazio, dá pra virar uma
   aba que sobe"): sobe de baixo só da altura do que tem dentro, com a tela de trás escurecida à vista (o mesmo véu do GuiaSeda).
   Fecha no X, tocando fora, arrastando a alça para baixo ou no voltar do Android. topo: o que vai à esquerda do título (a Mya) */
export function FolhaSeda({ aberta, titulo, aoFechar, children, topo }: { aberta: boolean; titulo: string; aoFechar: () => void; children: ReactNode; topo?: ReactNode }) {
  const { cores } = useSeda();
  const insets = useSafeAreaInsets();
  const computador = useComputador();
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  const arrastar = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 60 || g.vy > 0.8) fechar.current();
        },
      }),
    [],
  );
  return (
    <Modal visible={aberta} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={aoFechar}>
      <View style={[s.folhaTela, computador && s.folhaTelaMeio]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={[StyleSheet.absoluteFill, { backgroundColor: cores.veu }]} />
        <View accessibilityViewIsModal style={[s.folhaCurta, computador && s.folhaCurtaMeio, { backgroundColor: cores.superficie, borderColor: cores.borda, paddingBottom: insets.bottom + ESPACO_SEDA[6] }]}>
          {computador ? (
            <View style={s.alcaLugar} />
          ) : (
            <View {...arrastar.panHandlers} style={s.alcaLugar}>
              <View style={[s.alca, { backgroundColor: cores.borda }]} />
            </View>
          )}
          <View style={s.folhaTopo}>
            {topo}
            <Text style={[s.folhaTitulo, { color: cores.texto }]} accessibilityRole="header" numberOfLines={2}>
              {titulo}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={[s.fechar, { borderColor: cores.borda }]}>
              <X color={cores.texto} size={tam(20)} strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={[s.folhaMeio, contida]} contentContainerStyle={s.folhaConteudo}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/* na web, a rolagem da janela não passa para a página de trás */
const contida = Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as object) : undefined;

const s = StyleSheet.create({
  folha: { flex: 1 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingHorizontal: ESPACO_SEDA[6], paddingBottom: ESPACO_SEDA[2] },
  titulo: { flex: 1, fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(0.8), fontFamily: FONTE.leve },
  fechar: { width: 44, height: 44, borderRadius: tam(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fixo: { paddingHorizontal: ESPACO_SEDA[6], paddingTop: ESPACO_SEDA[3], borderTopWidth: StyleSheet.hairlineWidth },
  folhaTela: { flex: 1, justifyContent: 'flex-end' },
  folhaCurta: { width: '100%', maxWidth: 560, maxHeight: '88%', alignSelf: 'center', borderTopLeftRadius: tam(28), borderTopRightRadius: tam(28), borderTopWidth: 1, paddingHorizontal: ESPACO_SEDA[6] },
  folhaTelaMeio: { justifyContent: 'center', padding: 32 },
  folhaCurtaMeio: { borderRadius: tam(28), borderWidth: 1 },
  alcaLugar: { paddingTop: ESPACO_SEDA[3], paddingBottom: ESPACO_SEDA[3], alignItems: 'center' },
  alca: { width: tam(36), height: 5, borderRadius: 3 },
  folhaTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  folhaTitulo: { flex: 1, fontSize: tam(20), lineHeight: tam(26), fontFamily: FONTE.media },
  folhaMeio: { flexGrow: 0 },
  folhaConteudo: { paddingTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[5] },
  conteudo: { paddingHorizontal: ESPACO_SEDA[6], paddingTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[6] },
});
