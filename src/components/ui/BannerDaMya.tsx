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
      <View style={s.linha}>
        <MarcaIA tamanho={14} />
        <Text style={[s.titulo, { color: cores.texto }]}>Escreva e a Mya faz por você</Text>
        <BotaoPilula titulo="Ver o Plus" principal aoTocar={abrir} />
      </View>
      <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  banner: { borderRadius: RAIO_SEDA.cartao, borderWidth: 1, paddingVertical: ESPACO_SEDA[3], paddingHorizontal: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  titulo: { flex: 1, fontSize: tam(16), fontFamily: FONTE.semi },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1], marginLeft: tam(28) + ESPACO_SEDA[3] },
});
