/* A janela no computador (src/tema/largura.ts): no celular a janela cobre a tela (pageSheet); numa tela larga isso vira uma página
   enorme com o texto lá no canto. No computador ela abre no meio, numa caixa de 600 px, com a tela de trás escurecida à vista;
   fecha no X, no Esc ou clicando fora. */
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useSeda } from '@/tema/TemaProvider';
import { LARGURA_DA_JANELA } from '@/tema/largura';
import { RAIO_SEDA } from '@/tema/seda';

export function JanelaNoMeio({ aberta, aoFechar, children, altura = 'cheia' }: { aberta: boolean; aoFechar: () => void; children: ReactNode; altura?: 'cheia' | 'conteudo' }) {
  const { cores } = useSeda();
  return (
    <Modal visible={aberta} transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={s.tela}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={[StyleSheet.absoluteFill, { backgroundColor: cores.veu }]} />
        <View accessibilityViewIsModal style={[s.caixa, altura === 'cheia' ? s.cheia : s.conteudo, { backgroundColor: cores.fundo, borderColor: cores.borda }]}>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  caixa: { width: '100%', maxWidth: LARGURA_DA_JANELA, borderRadius: RAIO_SEDA.cartao, borderWidth: 1, overflow: 'hidden' },
  cheia: { height: '86%', maxHeight: 900 },
  conteudo: { maxHeight: '86%' },
});
