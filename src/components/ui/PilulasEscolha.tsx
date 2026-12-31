/* As pílulas de escolher com um toque (redesenho etapa 2, Gus 10/12/2026, print 20): todas à vista, quebrando de linha
   (DEC-M-255: rolando para o lado, a última opção ficava escondida), com o rótulo em cima. A escolhida fica invertida, como o botão. Uma pílula pode levar o rosto da pessoa
   (Quem faz, Quem paga, Quem pagou) ou ser só um atalho que abre o resto ("Escolher dia"). Cores só por token da Seda. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export type OpcaoPilula<V extends string> = { v: V; titulo: string; rosto?: { nome: string; uid?: string | null; foto?: string | null; emoji?: string | null } };

export function PilulasEscolha<V extends string>({
  rotulo,
  opcoes,
  valor,
  aoEscolher,
  nota,
}: {
  rotulo: string;
  opcoes: OpcaoPilula<V>[];
  valor: V | null;
  aoEscolher: (v: V) => void;
  nota?: string;
}) {
  const { cores } = useSeda();
  return (
    <View style={s.bloco}>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{rotulo}</Text>
      <View style={s.fileira} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
        {opcoes.map(o => {
          const sel = o.v === valor;
          return (
            <Pressable
              key={o.v}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={`${rotulo}: ${o.titulo}`}
              onPress={() => aoEscolher(o.v)}
              style={({ pressed }) => [
                s.pilula,
                { backgroundColor: sel ? cores.acao : cores.superficie, borderColor: sel ? cores.acao : cores.borda, paddingLeft: o.rosto ? 6 : 16 },
                pressed && { opacity: 0.7 },
              ]}>
              {o.rosto ? <Avatar nome={o.rosto.nome} tamanho={24} uid={o.rosto.uid} foto={o.rosto.foto} emoji={o.rosto.emoji} parado /> : null}
              <Text style={[s.texto, { color: sel ? cores['acao-texto'] : cores.texto }]} numberOfLines={1}>
                {o.titulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {nota ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>{nota}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  bloco: { marginBottom: ESPACO_SEDA[4] },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(14), marginBottom: ESPACO_SEDA[2], marginLeft: 2 },
  fileira: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2] },
  pilula: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingRight: 16 },
  texto: { fontFamily: FONTE.media, fontSize: tam(15) },
  nota: { fontFamily: FONTE.regular, fontSize: tam(13), lineHeight: tam(18), marginTop: ESPACO_SEDA[2], marginLeft: 2 },
});
