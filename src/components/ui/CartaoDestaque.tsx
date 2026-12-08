/* O cartão de destaque da Seda: um rótulo pequeno, o número ou resultado grande, uma pílula e uma linha de detalhe.
   Nasceu no exemplo da IA da tela de boas-vindas e vai também nas respostas da IA (Gus 08/12/2026: "queria esse card mais presente
   nas respostas da IA"). Sólido (sem desfoque): dentro de algo que desliza, o vidro borrava o texto no iPhone (Gus 06/12/2026). */
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { CartaoVidro, Pilula, type TomDaPilula } from './Seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { useSeda } from '@/tema/TemaProvider';

export type DadosDoDestaque = { rotulo: string; valor: string; pilula?: string | null; tom?: TomDaPilula; detalhe?: string | null };

export function CartaoDestaque({ d, estilo, leitura }: { d: DadosDoDestaque; estilo?: StyleProp<ViewStyle>; leitura?: string }) {
  const { cores } = useSeda();
  return (
    <View accessible accessibilityLabel={leitura ?? [d.rotulo.toLowerCase(), d.valor, d.pilula, d.detalhe].filter(Boolean).join(', ')}>
      <CartaoVidro solido estilo={[s.cartao, estilo]}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{d.rotulo}</Text>
        <View style={s.linha}>
          <Text style={[s.valor, { color: cores.texto }]} numberOfLines={1} adjustsFontSizeToFit>
            {d.valor}
          </Text>
          {d.pilula ? <Pilula tom={d.tom ?? 'ok'}>{d.pilula}</Pilula> : null}
        </View>
        {d.detalhe ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{d.detalhe}</Text> : null}
      </CartaoVidro>
    </View>
  );
}

const s = StyleSheet.create({
  cartao: { padding: tam(16) },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(11), letterSpacing: 1.4, marginBottom: tam(6) },
  linha: { flexDirection: 'row', alignItems: 'center', gap: tam(8) },
  valor: { flexShrink: 1, fontFamily: FONTE.leve, fontSize: tam(30), lineHeight: tam(36) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20), marginTop: tam(4) },
});
