/* O cartão do resultado (estratégia do Plus, Gus 05/12/2026): no Grátis, no fim do conteúdo de uma aba, o que o Plus faria com os
   dados da pessoa, com os números escondidos por uma faixa (o valor nunca é calculado aqui, só o lugar dele). O botão abre os
   planos com o motivo da aba; "Agora não" esconde o cartão daquela aba por 30 dias, neste aparelho. Fora do Grátis, nada. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { useTravas } from '@/components/eu/Plus';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { PLAN_MONEY, PLAN_TRIAL } from '@/dados/regras/planos';
import { cartaoDoResultado, cartaoEscondido, DIAS_SEM_O_CARTAO, type AbaDoResultado, type DadosDoResultado } from '@/dados/regras/resultadoPlus';
import { brl, hojeStr, somarDias } from '@/lib/datas';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function CartaoDoResultado({ aba, dados }: { aba: AbaDoResultado; dados: DadosDoResultado }) {
  const { gratis } = useTravas();
  const { cores } = useSeda();
  const [aberta, setAberta] = useState(false);
  const chave = `homya-plus-cartao-${aba}`;
  const hoje = hojeStr();
  const [ate, setAte] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    ler<string | null>(chave, null).then(setAte);
  }, [chave]);
  if (!gratis || ate === undefined || cartaoEscondido(ate, hoje)) return null;
  const c = cartaoDoResultado(aba, dados);
  const agoraNao = () => {
    const v = somarDias(hoje, DIAS_SEM_O_CARTAO);
    setAte(v);
    gravar(chave, v);
  };
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{c.rotulo}</Text>
      <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
        {c.titulo}
      </Text>
      <View style={s.linhas}>
        {c.linhas.map(l => (
          <View key={l.antes} style={s.linha}>
            <View style={[s.faixa, { backgroundColor: cores.ok }]} />
            <View style={s.texto}>
              <Text style={[s.principal, { color: cores.texto }]} accessibilityLabel={[l.antes, l.oculto ? 'valor no Plus' : '', l.depois ?? ''].filter(Boolean).join(' ')}>
                {l.antes}
                {l.oculto ? ' ' : ''}
                {l.oculto ? <Text style={[s.oculto, { backgroundColor: cores['superficie-2'], color: cores['superficie-2'] }]}>{'R$ 0.000,00'}</Text> : null}
                {l.depois ? ` ${l.depois}` : ''}
              </Text>
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{l.detalhe}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={s.botao}>
        <BotaoSeda titulo={`Experimentar ${PLAN_TRIAL} dias grátis`} onPress={() => setAberta(true)} />
      </View>
      <Text style={[s.preco, { color: cores['texto-suave'] }]}>{`Depois, ${brl(PLAN_MONEY.plus.mes)} por mês. Cancele quando quiser.`}</Text>
      <Pressable accessibilityRole="button" onPress={agoraNao} style={({ pressed }) => [s.agoraNao, pressed && { opacity: 0.6 }]}>
        <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
      </Pressable>
      <JanelaPlanos aberta={aberta} motivo={c.motivo} aoFechar={() => setAberta(false)} />
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.6), fontFamily: FONTE.media },
  titulo: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.6), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  linhas: { gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[5] },
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  faixa: { width: 3, borderRadius: RAIO_SEDA.faixa },
  texto: { flex: 1, gap: tam(2) },
  principal: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  oculto: { borderRadius: tam(6), overflow: 'hidden' },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  botao: { marginTop: ESPACO_SEDA[6] },
  preco: { fontSize: tam(13), fontFamily: FONTE.regular, textAlign: 'center', marginTop: ESPACO_SEDA[3] },
  agoraNao: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  agoraNaoTexto: { fontSize: tam(14), fontFamily: FONTE.media },
});
