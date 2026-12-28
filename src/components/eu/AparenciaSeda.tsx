/* Ajustes › Aparência na Seda (Gus, 10/12/2026, redesenho etapa 2). Desde o enxugamento (Gus 27/12/2026, DEC-M-249) fica só o tema
   (Automático, Escuro ou Claro): o estilo Caderno, a cor da casa, o fundo e o ícone do app saíram, e o app fica no Seda, verde, com o
   fundo e o ícone de sempre (TemaProvider). A escolha vale só neste aparelho. */
import { StyleSheet, Text, View } from 'react-native';

import { FichasSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useSeda, useTema, type PrefModo } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['escuro', 'Escuro'],
  ['claro', 'Claro'],
];

export function AparenciaSeda() {
  const { prefModo, setPrefModo } = useTema();
  const { cores } = useSeda();
  return (
    <View style={s.pagina}>
      <SecaoSeda titulo="Tema">
        <FichasSeda rotulo="Tema" opcoes={MODOS} valor={prefModo} aoMudar={setPrefModo} />
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Automático segue o celular. Vale só neste aparelho.</Text>
      </SecaoSeda>
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { gap: ESPACO_SEDA[6] },
  nota: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20), marginTop: ESPACO_SEDA[2], paddingHorizontal: 2 },
});
