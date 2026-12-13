/* Janela: o mesmo alto da JanelaSeda (pente fino de consistência, Gus 13/12/2026): o voltar quando há, o nome grande à esquerda e o X
   redondo à direita. Na janela de um item aberto para mudar (aoSalvar), "Salvar" é o botão cheio parado no pé, nunca no alto.
   No iPhone, arrastar para baixo fecha (pageSheet). O botão principal de criar fica no fim dos campos, rolando junto. */
import { createContext, useContext, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';

import { TemaEscuro, useSeda, useTema } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { Botao } from './Botao';
import { BarraDaJanela, ComBarraDoTeclado, topoNoAndroid } from './Teclado';
import { useComputador } from '@/tema/largura';
import { JanelaNoMeio } from './NoMeio';

type Props = {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  aoVoltar?: () => void;
  /* o botão "Salvar" no pé da janela (o X continua no alto e fecha) */
  aoSalvar?: () => void;
  /* sempre no escuro (a página Homya Plus), com a paleta da pessoa */
  escuro?: boolean;
  children: ReactNode;
};

export function Janela({ aberta, titulo, aoFechar, aoVoltar, aoSalvar, escuro, children }: Props) {
  if (escuro)
    return (
      <TemaEscuro>
        <Folha aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={aoVoltar} aoSalvar={aoSalvar}>
          {children}
        </Folha>
      </TemaEscuro>
    );
  return (
    <Folha aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={aoVoltar} aoSalvar={aoSalvar}>
      {children}
    </Folha>
  );
}

/* a página que troca dentro da janela sem mudar o título (o exercício do Treino) também começa no alto: useNoTopo(chave) */
const Topo = createContext<() => void>(() => {});
export function useNoTopo(chave: unknown) {
  const irAoTopo = useContext(Topo);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else irAoTopo();
  }, [chave, irAoTopo]);
}

function Folha({ aberta, titulo, aoFechar, aoVoltar, aoSalvar, children }: Props) {
  const insets = useSafeAreaInsets();
  const { estilo } = useTema(); // o Modal abre fora da raiz: as cores do tema vão junto
  const { cores: sd } = useSeda();
  /* toda janela, e cada página dentro dela (o título muda), começa no alto: nada herda a rolagem da anterior */
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const irAoTopo = useRef(() => rolagem.current?.scrollTo({ y: 0, animated: false })).current;
  useEffect(() => {
    if (aberta) irAoTopo();
  }, [aberta, titulo, irAoTopo]);
  /* no computador, a janela abre no meio da tela (NoMeio.tsx) */
  const computador = useComputador();
  const Fora = computador ? JanelaNoMeio : JanelaCheia;
  return (
    <Fora aberta={aberta} aoFechar={aoFechar}>
      <ComBarraDoTeclado>
      <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background" style={estilo}>
        {/* o alto igual ao da JanelaSeda (pente fino de consistência, Gus 13/12/2026): o voltar (quando há), o nome grande à esquerda e o X
            redondo à direita; nunca "Salvar" no alto: ele é o botão cheio no pé da janela */}
        <View style={[s.topo, { paddingTop: 16 + topoNoAndroid(insets.top) }]}>
          {aoVoltar ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={aoVoltar} style={s.voltar}>
              <ChevronLeft color={sd.texto} size={tam(26)} strokeWidth={2} />
            </Pressable>
          ) : null}
          <Text style={[s.titulo, { color: sd.texto }]} numberOfLines={1} accessibilityRole="header">
            {titulo}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={[s.fechar, { borderColor: sd.borda }]}>
            <X color={sd.texto} size={tam(20)} strokeWidth={2} />
          </Pressable>
        </View>
        <ScrollView ref={rolagem} keyboardShouldPersistTaps="handled" style={contida} contentContainerStyle={{ padding: 16, paddingBottom: aoSalvar ? 24 : insets.bottom + 24 }}>
          <Topo.Provider value={irAoTopo}>{children}</Topo.Provider>
        </ScrollView>
        {aoSalvar ? (
          <View style={[s.pe, { borderTopColor: sd.borda, paddingBottom: insets.bottom + 8 }]}>
            <Botao titulo="Salvar" onPress={aoSalvar} />
          </View>
        ) : null}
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

/* no navegador, rolar além do fim da janela não rola a tela de trás (ao fechar, ela continua onde estava) */
const contida = Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as object) : undefined;

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  voltar: { minWidth: 44, minHeight: 44, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
  titulo: { flex: 1, fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(0.8), fontFamily: FONTE.leve },
  fechar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pe: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
