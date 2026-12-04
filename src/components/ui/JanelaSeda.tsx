/* A janela da Homya Seda (Gus, 04/12/2026, DEC-M-020): a folha que sobe por cima da tela, no fundo da Seda, com o título grande e fino
   à esquerda e o X num botão redondo de contorno à direita (como o sino e você no alto das abas). Começa no alto toda vez que abre.
   A primeira a usar é a janela Avisos do sino (Gus, 04/12: "a janela de notificações está com o padrão antigo"). */
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

export function JanelaSeda({ aberta, titulo, aoFechar, children }: { aberta: boolean; titulo: string; aoFechar: () => void; children: ReactNode }) {
  const { cores } = useSeda();
  const insets = useSafeAreaInsets();
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (aberta) rolagem.current?.scrollTo({ y: 0, animated: false });
  }, [aberta]);
  return (
    <Modal visible={aberta} animationType="slide" presentationStyle="pageSheet" onRequestClose={aoFechar}>
      <View style={[s.folha, { backgroundColor: cores.fundo }]}>
        <View style={[s.topo, { paddingTop: ESPACO_SEDA[4] }]}>
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header" numberOfLines={1}>
            {titulo}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={[s.fechar, { borderColor: cores.borda }]}>
            <X color={cores.texto} size={20} strokeWidth={2} />
          </Pressable>
        </View>
        <ScrollView ref={rolagem} contentContainerStyle={[s.conteudo, { paddingBottom: insets.bottom + ESPACO_SEDA[8] }]}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  folha: { flex: 1 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingHorizontal: ESPACO_SEDA[6], paddingBottom: ESPACO_SEDA[2] },
  titulo: { flex: 1, fontSize: 30, lineHeight: 36, letterSpacing: -0.8, fontFamily: FONTE.leve },
  fechar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  conteudo: { paddingHorizontal: ESPACO_SEDA[6], paddingTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[6] },
});
