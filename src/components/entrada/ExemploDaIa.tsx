/* A tela inicial na Homya Seda (lote 8, Gus 04/12/2026, prints v38-entrada): um exemplo do que a IA faz, sem nome de ninguém
   (Gus: "a pessoa pode ter outro nome"). Um pedido em balão à direita e o cartão de vidro com o que fica pronto para aplicar. */
import { StyleSheet, Text, View } from 'react-native';

import { CartaoVidro, Pilula } from '@/components/ui';
import { RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { useSeda } from '@/tema/TemaProvider';

export function ExemploDaIa() {
  const { cores } = useSeda();
  return (
    <View accessible accessibilityLabel="Exemplo: você pede para dividir o aluguel meio a meio e o Homya prepara a conta de 1.200 reais para cada um, com aviso quando alguém pagar.">
      <View style={[s.balao, { backgroundColor: cores['superficie-2'] }]}>
        <Text style={[s.balaoTexto, { color: cores.texto }]}>Dividir o aluguel meio a meio</Text>
      </View>
      <CartaoVidro estilo={s.cartao}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>PRONTO PARA APLICAR</Text>
        <View style={s.linha}>
          <Text style={[s.valor, { color: cores.texto }]}>R$ 1.200</Text>
          <Pilula tom="ok">cada um</Pilula>
        </View>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Aluguel de R$ 2.400 todo dia 5, e todos avisados quando alguém pagar.</Text>
      </CartaoVidro>
    </View>
  );
}

const s = StyleSheet.create({
  balao: { alignSelf: 'flex-end', maxWidth: '85%', borderRadius: RAIO_SEDA.cartao, borderBottomRightRadius: tam(6), paddingHorizontal: tam(14), paddingVertical: tam(10), marginBottom: tam(10) },
  balaoTexto: { fontFamily: FONTE.regular, fontSize: tam(16), lineHeight: tam(22) },
  cartao: { padding: tam(16) },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(11), letterSpacing: 1.4, marginBottom: tam(6) },
  linha: { flexDirection: 'row', alignItems: 'center', gap: tam(8) },
  valor: { fontFamily: FONTE.leve, fontSize: tam(30), lineHeight: tam(36) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20), marginTop: tam(4) },
});
