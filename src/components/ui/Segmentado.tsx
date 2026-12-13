/* Escolher uma opção (pente fino de consistência, Gus 13/12/2026): as mesmas pílulas da PilulasEscolha, numa linha só que rola,
   com a escolhida cheia na cor do botão. Antes era o controle segmentado do iPhone (botões pretos lado a lado), um jeito a mais para a
   mesma coisa. Trocar o que a página mostra não é escolha: é a AbasSeda (abas sublinhadas). O rótulo é só para o leitor de tela;
   o nome visível da pergunta fica com quem chama. */
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function Segmentado<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
}: {
  opcoes: [T, string][];
  valor: T;
  aoMudar: (v: T) => void;
  rotulo: string;
}) {
  const { cores } = useSeda();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fileira} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      {opcoes.map(([v, nome]) => {
        const sel = v === valor;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={`${rotulo}: ${nome}`}
            onPress={() => aoMudar(v)}
            style={({ pressed }) => [s.pilula, { backgroundColor: sel ? cores.acao : cores.superficie, borderColor: sel ? cores.acao : cores.borda }, pressed && { opacity: 0.7 }]}>
            <Text style={[s.texto, { color: sel ? cores['acao-texto'] : cores.texto }]} numberOfLines={1}>
              {nome}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fileira: { gap: ESPACO_SEDA[2], paddingRight: ESPACO_SEDA[4] },
  pilula: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: 16 },
  texto: { fontFamily: FONTE.media, fontSize: tam(15) },
});
