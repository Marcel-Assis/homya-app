/* O número grande do cartão principal das abas, com a palavra pequena ao lado: "3 de 6 feitas", "2 de 10 no alvo" (peças iguais, Gus
   14/12/2026, DEC-M-186). O mesmo molde em Hoje, Casa, Compras, Finanças e Pessoal: rótulo em maiúsculas pequenas, este número, a barra
   e uma linha. Sem número (nada no dia, abrindo), a frase entra no lugar com a letra do detalhe, nunca um "0" solto. */
import { StyleSheet, Text, View } from 'react-native';

import { useSeda } from '@/tema/TemaProvider';
import { CADERNO, ESPACO_SEDA, type CorSeda } from '@/tema/seda';
import { Realce } from './Seda';
import { FONTE, NUMERO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function NumeroDoCartao({ valor, unidade, frase, tom = 'texto' }: { valor?: string | null; unidade?: string | null; frase?: string | null; tom?: Extract<CorSeda, 'texto' | 'erro'> }) {
  const { cores, caderno } = useSeda();
  if (!valor) return frase ? <Text style={[s.frase, { color: cores['texto-suave'] }]}>{frase}</Text> : null;
  return (
    <View style={s.linha} accessible accessibilityLiveRegion="polite" accessibilityLabel={[valor, unidade].filter(Boolean).join(' ')}>
      {/* no Caderno o número vira o começo da frase grande, com o marca-texto (DEC-M-243) */}
      {caderno ? <Realce ativo={tom === 'texto'} estilo={[s.numeroCaderno, { color: cores[tom] }]}>{valor}</Realce> : <Text style={[NUMERO_DO_CARTAO, { color: cores[tom] }]}>{valor}</Text>}
      {unidade ? <Text style={[s.unidade, { color: cores['texto-suave'] }]}>{unidade}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[2] },
  unidade: { fontSize: tam(15), fontFamily: FONTE.regular },
  numeroCaderno: { fontSize: tam(32), lineHeight: tam(38), letterSpacing: -tam(0.8), fontFamily: CADERNO.fonteFrase },
  frase: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
});
