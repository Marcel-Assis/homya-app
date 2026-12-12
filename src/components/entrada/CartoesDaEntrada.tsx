/* Os dois cartões do alto da 1ª tela da entrada (Gus 12/12/2026 11:42, print v1-abertura; "vender o Plus com a Finanças"): o que
   todo mundo ganha (a conta paga que a casa toda fica sabendo) e o que o Plus faz com o dinheiro (o Seu plano com o mês em que a
   pessoa fica livre das dívidas, a marca Plus ao lado). São figuras: o leitor de tela lê uma frase só e o toque não faz nada.
   Cartões sólidos e levemente tortos, como dois bilhetes; com menos movimento, ficam retos. */
import { StyleSheet, Text, View } from 'react-native';

import { Anel, useMenosMovimento } from '@/components/ui';
import { Check } from 'lucide-react-native';

import { CartaoVidro, Pilula } from '@/components/ui/Seda';
import { corDoTipo } from '@/dados/regras/hojeSeda';
import { tipoDaConta } from '@/dados/regras/plano';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function CartoesDaEntrada() {
  const { cores } = useSeda();
  const menos = useMenosMovimento();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Exemplo: a luz foi paga e a casa toda ficou sabendo. E, no Plus, o seu plano mostra em que mês você fica livre das dívidas."
      style={s.pilha}>
      <View style={[s.um, !menos && { transform: [{ rotate: '-2deg' }] }]}>
        <CartaoVidro solido>
          {/* a conta paga: a faixa na cor do tipo, o nome e quem pagou, e o check cheio à direita (como nas listas da Seda) */}
          <View style={s.linha}>
            <View style={[s.faixa, { backgroundColor: cores[corDoTipo(tipoDaConta('Luz'))] }]} />
            <View style={s.texto}>
              <Text style={[s.nome, { color: cores.texto }]}>Luz · R$ 180</Text>
              <Text style={[s.sub, { color: cores['texto-suave'] }]}>Ana pagou agora</Text>
            </View>
            <View style={[s.check, { backgroundColor: cores.ok }]}>
              <Check size={tam(16)} color={cores['acao-texto']} strokeWidth={3} />
            </View>
          </View>
        </CartaoVidro>
      </View>
      <View style={[s.dois, !menos && { transform: [{ rotate: '1.5deg' }] }]}>
        <CartaoVidro solido>
          <View style={s.linha}>
            <Anel pct={0.38} meio="38%" rotulo="38% das dívidas pagas" />
            <View style={s.texto}>
              <View style={s.alto}>
                <Text style={[s.rot, { color: cores['texto-suave'] }]}>SEU PLANO</Text>
                <Pilula tom="ok">Plus</Pilula>
              </View>
              <Text style={[s.grande, { color: cores.texto }]}>Livre das dívidas em maio de 2027</Text>
              <Text style={[s.sub, { color: cores['texto-suave'] }]}>pagando R$ 750 por mês, na ordem certa</Text>
            </View>
          </View>
        </CartaoVidro>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  pilha: { gap: ESPACO_SEDA[2] },
  um: { marginRight: 18, marginLeft: 4 },
  dois: { marginLeft: 20, marginRight: 2 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  texto: { flex: 1, gap: 2 },
  faixa: { width: 4, alignSelf: 'stretch', borderRadius: 2, minHeight: 36 },
  nome: { fontFamily: FONTE.semi, fontSize: tam(16) },
  check: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  alto: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rot: { fontFamily: FONTE.media, fontSize: tam(12), letterSpacing: 1.5 },
  grande: { fontFamily: FONTE.semi, fontSize: tam(18), lineHeight: tam(23) },
  sub: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(19) },
});
