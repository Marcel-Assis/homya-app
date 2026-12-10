/* Boas-vindas › "Deixe com a cara da casa" (Gus 10/12/2026, redesenho etapa 2, print 22: "o tema deve ser sugerido no começo do uso").
   A cor da casa e o tema logo no começo, com uma prévia de como a IA fica na casa: a fala dela, uma sugestão e o campo, com a borda e a
   luz na cor escolhida. As escolhas são as mesmas de Aparência (TemaProvider, só neste aparelho) e se trocam lá depois. */
import { StyleSheet, Text, View } from 'react-native';

import { Mya } from '@/components/ui/mya';
import { CartaoVidro } from '@/components/ui/Seda';
import { FichasSeda } from '@/components/ui/SedaLista';
import { useSeda, useTema, type PrefModo } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { CorDaCasa } from './AparenciaSeda';

const TEMAS: [PrefModo, string][] = [
  ['escuro', 'Escuro'],
  ['claro', 'Claro'],
  ['auto', 'Igual ao celular'],
];

/* a prévia: só desenho (nada se toca), por isso fica escondida do leitor de tela, que já ouve a frase de cima */
function Previa() {
  const { cores } = useSeda();
  const borda = { borderColor: cores.marca };
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <CartaoVidro estilo={s.previa}>
        <View style={s.fala}>
          <Mya tamanho={tam(44)} acesa />
          <View style={[s.balao, { backgroundColor: cores.superficie }]}>
            <Text style={[s.t, { color: cores.texto }]}>Oi! Eu sou a Mya.</Text>
            <Text style={[s.t, { color: cores['texto-suave'] }]}>Assim fico na sua casa.</Text>
          </View>
        </View>
        <View style={[s.sugestao, borda]}>
          <Mya tamanho={tam(24)} acesa parada />
          <Text style={[s.t, s.flex, { color: cores.texto }]}>Roupa de cama atrasou 3 vezes. Revezar?</Text>
          <View style={[s.ver, { backgroundColor: cores.acao }]}>
            <Text style={[s.verT, { color: cores['acao-texto'] }]}>Ver</Text>
          </View>
        </View>
        <View style={[s.campo, borda, { shadowColor: cores.marca }]}>
          <Text style={[s.t, s.flex, { color: cores['texto-suave'] }]}>Peça à Mya...</Text>
          <Mya tamanho={tam(26)} acesa parada />
        </View>
      </CartaoVidro>
    </View>
  );
}

export function CaraDaCasa() {
  const { cores } = useSeda();
  const { prefModo, setPrefModo } = useTema();
  return (
    <View style={s.pagina}>
      <Previa />
      <View>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Cor da casa</Text>
        <CorDaCasa semCartao />
      </View>
      <View>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Tema</Text>
        <FichasSeda rotulo="Tema" opcoes={TEMAS} valor={prefModo} aoMudar={setPrefModo} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { gap: ESPACO_SEDA[6], marginBottom: ESPACO_SEDA[6] },
  previa: { padding: ESPACO_SEDA[4], gap: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.cartao },
  fala: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  balao: { borderRadius: 16, paddingHorizontal: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  sugestao: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], borderWidth: 1, borderRadius: 16, padding: ESPACO_SEDA[3] },
  ver: { borderRadius: 999, paddingHorizontal: ESPACO_SEDA[3], paddingVertical: 6 },
  verT: { fontFamily: FONTE.semi, fontSize: tam(14) },
  campo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], borderWidth: 1.5, borderRadius: 999, paddingHorizontal: ESPACO_SEDA[4], height: 52, marginTop: ESPACO_SEDA[4], shadowOpacity: 0.6, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  t: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(20) },
  flex: { flex: 1 },
  rotulo: { fontFamily: FONTE.regular, fontSize: tam(14), marginBottom: ESPACO_SEDA[2] },
});
