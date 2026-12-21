/* O banner da Mya no Grátis (Gus 21/12/2026, DEC-M-208): no lugar do campo da Mya, no mesmo formato e com a mesma borda, oferece a
   Mya e chama para o Plus. Mostra a perda com dado real (PLUS MOSTRA A PERDA, Gus 06/12/2026): o que a Mya faria com uma frase da
   aba e quantas coisas a pessoa anotou à mão no mês. Anotar rápido, no Grátis, é pelo +. Regras em dados/regras/bannerDaMya.ts. */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { useDados } from '@/dados/dados';
import { mesChave } from '@/lib/datas';
import { anotadasNoMes, detalheDoBanner, type AbaDoBanner } from '@/dados/regras/bannerDaMya';
import { MarcaIA } from './MarcaIA';
import { BotaoPilula } from './SedaLista';

export function BannerDaMya({ aba }: { aba: AbaDoBanner }) {
  const { cores } = useSeda();
  const router = useRouter();
  const { dados, eu } = useDados();
  const n = useMemo(() => (eu ? anotadasNoMes(dados, eu, mesChave()) : 0), [dados, eu]);
  const detalhe = detalheDoBanner(aba, n);
  const abrir = () => router.push('/eu/plus');
  return (
    <Pressable
      onPress={abrir}
      accessibilityRole="button"
      accessibilityLabel={`Escreva e a Mya faz por você. ${detalhe} Ver o Plus`}
      style={[s.banner, { backgroundColor: cores.superficie, borderColor: cores['mya-1'] }]}>
      <View style={s.mya}>
        <MarcaIA tamanho={14} />
      </View>
      <View style={s.textos}>
        <Text style={[s.titulo, { color: cores.texto }]}>Escreva e a Mya faz por você</Text>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text>
      </View>
      <BotaoPilula titulo="Ver o Plus" principal aoTocar={abrir} />
    </Pressable>
  );
}

/* o vão de dentro igual ao do CartaoVidro (16) e a Mya na mesma coluna de 36 px do campo da Mya; o texto ao lado, o botão no meio da altura */
const s = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.cartao, borderWidth: 1, paddingVertical: ESPACO_SEDA[4], paddingLeft: ESPACO_SEDA[3], paddingRight: ESPACO_SEDA[4] },
  mya: { width: 36, alignItems: 'center', alignSelf: 'flex-start' },
  textos: { flex: 1, gap: ESPACO_SEDA[1] },
  titulo: { fontSize: tam(16), lineHeight: tam(21), fontFamily: FONTE.semi },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
});
