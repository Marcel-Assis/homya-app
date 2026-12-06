/* O guia de uso na Homya Seda (Gus 06/12/2026): a folha que sobe por cima da aba, com a aba escurecida atrás, e explica em poucos
   passos, em linguagem simples, como a aba funciona. No alto, "HOJE · 1 DE 4" e o X; no meio, o título, a explicação e, quando ajuda,
   um exemplo feito das peças de verdade com dados de mentira (num quadro que não se toca); embaixo, os pontos do passo, Pular e
   Próximo (o último botão diz o que fazer, "Começar"). Substitui a Previa do Suave nas abas que já passaram para a Seda. */
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CircleHelp, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { BotaoSeda } from './Seda';

export type PaginaDoGuia = { titulo: string; texto: string; exemplo?: ReactNode };

type Props = {
  aberta: boolean;
  /* o nome da aba no alto ("Hoje"); sem ele, só o rótulo (a novidade de uma página) */
  secao: string;
  paginas: PaginaDoGuia[];
  /* o botão da última página ("Começar", "Entendi") */
  fim?: string;
  aoFechar: () => void;
};

/* a folha não passa disso no navegador largo */
const LARGURA_MAX = 560;

export function GuiaSeda({ aberta, secao, paginas, fim = 'Começar', aoFechar }: Props) {
  const { cores, modo } = useSeda();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const p = paginas[Math.min(i, paginas.length - 1)];
  const ultima = i >= paginas.length - 1;
  const varias = paginas.length > 1;
  const fechar = () => (setI(0), aoFechar());
  const rotulo = varias ? `${secao} · ${i + 1} de ${paginas.length}` : secao;
  return (
    <Modal visible={aberta} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={fechar}>
      <View style={s.tela}>
        {/* o véu: a aba de verdade escurecida atrás; tocar nele fecha */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o guia"
          onPress={fechar}
          style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', opacity: modo === 'escuro' ? 0.6 : 0.4 }]}
        />
        <View accessibilityViewIsModal style={[s.folha, { backgroundColor: cores.superficie, borderColor: cores.borda, paddingBottom: insets.bottom + ESPACO_SEDA[6] }]}>
          <View style={[s.alca, { backgroundColor: cores.borda }]} />
          <View style={s.topo}>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityLabel={varias ? `${secao}, passo ${i + 1} de ${paginas.length}` : secao}>
              {rotulo.toUpperCase()}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={fechar} style={s.fechar}>
              <X color={cores['texto-suave']} size={tam(22)} strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView style={s.meio} contentContainerStyle={s.meioDentro}>
            <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
              {p.titulo}
            </Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>{p.texto}</Text>
            {p.exemplo ? (
              <View style={[s.exemplo, { backgroundColor: cores['superficie-2'] }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {p.exemplo}
              </View>
            ) : null}
          </ScrollView>
          <View style={s.pe}>
            {varias ? (
              <View style={s.pontos} accessibilityLabel={`Passo ${i + 1} de ${paginas.length}`}>
                {paginas.map((x, k) => (
                  <Pressable key={x.titulo} accessibilityRole="button" accessibilityLabel={`Ir para o passo ${k + 1}`} onPress={() => setI(k)} hitSlop={10}>
                    <View style={[s.ponto, { backgroundColor: k === i ? cores.texto : cores.borda, width: k === i ? tam(18) : tam(6) }]} />
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={s.botoes}>
              {i > 0 ? <BotaoSeda titulo="Voltar" contorno onPress={() => setI(i - 1)} /> : !ultima ? <BotaoSeda titulo="Pular" contorno onPress={fechar} /> : null}
              <BotaoSeda titulo={ultima ? fim : 'Próximo'} onPress={ultima ? fechar : () => setI(i + 1)} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* o ? no alto das abas da Seda: abre o guia da aba de novo */
export function BotaoGuia({ onPress }: { onPress: () => void }) {
  const { cores } = useSeda();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Como usar esta tela" onPress={onPress} style={[s.ajuda, { borderColor: cores.borda }]}>
      <CircleHelp color={cores.texto} size={tam(20)} strokeWidth={2} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'flex-end' },
  folha: { width: '100%', maxWidth: LARGURA_MAX, maxHeight: '88%', alignSelf: 'center', borderTopLeftRadius: tam(28), borderTopRightRadius: tam(28), borderTopWidth: 1, paddingHorizontal: ESPACO_SEDA[7], paddingTop: ESPACO_SEDA[3] },
  alca: { width: tam(36), height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: ESPACO_SEDA[2] },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  fechar: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  meio: { flexGrow: 0, flexShrink: 1 },
  meioDentro: { paddingBottom: ESPACO_SEDA[6] },
  titulo: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.4), fontFamily: FONTE.semi, marginBottom: ESPACO_SEDA[2] },
  /* a explicação em letra de leitura (17), não em detalhe: é para ler com calma */
  texto: { fontSize: tam(17), lineHeight: tam(25), fontFamily: FONTE.regular },
  exemplo: { borderRadius: RAIO_SEDA.cartao, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[5] },
  pe: { gap: ESPACO_SEDA[4] },
  pontos: { flexDirection: 'row', gap: tam(6), alignItems: 'center', alignSelf: 'center', minHeight: 20 },
  ponto: { height: tam(6), borderRadius: 3 },
  botoes: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  ajuda: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
