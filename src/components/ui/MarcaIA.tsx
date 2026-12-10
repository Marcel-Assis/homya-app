/* A marca da IA do Homya (Gus 10/12/2026): o brilho (Sparkles do Lucide) e o rótulo, na cor da marca da casa. Peça única para todo lugar
   que diz "isto é da IA" (a tela do Plus primeiro), para o desenho da Mya, quando for aprovado, trocar só aqui. */
import { StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function MarcaIA({ rotulo = 'IA do Homya', tamanho = 18 }: { rotulo?: string; tamanho?: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.linha}>
      <Sparkles color={cores.marca} size={tam(tamanho)} strokeWidth={(2 * 24) / tam(tamanho)} />
      {rotulo ? <Text style={[s.texto, { color: cores.marca }]}>{rotulo}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  texto: { fontSize: tam(14), fontFamily: FONTE.media },
});
