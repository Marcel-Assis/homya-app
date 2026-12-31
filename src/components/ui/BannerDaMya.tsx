/* O banner da Mya no Grátis (Gus 21/12/2026, DEC-M-215; versão "A, cartão ilustrado", escolhida às 08:00Z): no lugar do campo da
   Mya, um cartão com a Mya grande e o brilho dela, e uma conversa desenhada (a dor da aba, o pedido e o que a Mya entrega: "O dinheiro acaba
   antes do mês?" → "põe limite em cada gasto" → "Quanto dá no mercado, no lazer…", DEC-M-267). Embaixo, a perda com dado real (PLUS MOSTRA A PERDA, Gus 06/12/2026): quantas coisas a pessoa anotou à mão no
   mês, e o "Ver o Plus". Anotar rápido, no Grátis, é pelo +. Regras em dados/regras/bannerDaMya.ts. */
import { useId, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { useDados } from '@/dados/dados';
import { mesChave } from '@/lib/datas';
import { anotadasNoMes, exemploDoBanner, perdaDoBanner, type AbaDoBanner } from '@/dados/regras/bannerDaMya';
import { Mya } from './mya';
import { useMenosMovimento } from './Movimento';
import { BotaoPilula } from './SedaLista';

const TAM_DA_MYA = tam(72);

export function BannerDaMya({ aba }: { aba: AbaDoBanner }) {
  const { cores } = useSeda();
  const router = useRouter();
  const menos = useMenosMovimento();
  const id = useId().replace(/:/g, '');
  const { dados, eu } = useDados();
  const n = useMemo(() => (eu ? anotadasNoMes(dados, eu, mesChave()) : 0), [dados, eu]);
  const ex = exemploDoBanner(aba, dados.membros.length);
  const perda = perdaDoBanner(n);
  const abrir = () => router.push('/eu/plus');
  return (
    <Pressable
      onPress={abrir}
      accessibilityRole="button"
      accessibilityLabel={`${ex.dor.replace('\n', ' ')} Peça à Mya: ${ex.frase}. Ela entrega: ${ex.feito}. ${perda} Ver o Plus`}
      style={[s.cartao, { backgroundColor: cores.superficie, borderColor: cores['mya-1'] }]}>
      {/* o brilho da Mya vazando do canto de cima, nas cores dela (as da casa) */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id={`${id}b`} cx="100%" cy="0%" rx="85%" ry="95%">
            <Stop offset="0" stopColor={cores['mya-2']} stopOpacity={0.32} />
            <Stop offset="0.45" stopColor={cores['mya-1']} stopOpacity={0.12} />
            <Stop offset="1" stopColor={cores['mya-1']} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}b)`} />
      </Svg>
      <View style={s.mya} pointerEvents="none">
        <Mya tamanho={TAM_DA_MYA} acesa parada={menos} />
      </View>
      <Text style={[s.titulo, { color: cores.texto }]}>{ex.dor}</Text>
      <View style={s.conversa}>
        <View style={[s.balao, { backgroundColor: cores['superficie-2'], borderColor: cores.borda }]}>
          <Text style={[s.balaoTexto, { color: cores.texto }]}>{ex.frase}</Text>
        </View>
        <View style={[s.feito, { backgroundColor: cores['ok-fundo'] }]}>
          <Check color={cores.ok} size={tam(14)} strokeWidth={2.6} />
          <Text style={[s.feitoTexto, { color: cores.ok }]}>{ex.feito}</Text>
        </View>
      </View>
      <View style={s.baixo}>
        <Text style={[s.perda, { color: cores['texto-suave'] }]}>{perda}</Text>
        <BotaoPilula titulo="Ver o Plus" principal aoTocar={abrir} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  cartao: { borderRadius: RAIO_SEDA.cartao, borderWidth: 1, overflow: 'hidden', padding: ESPACO_SEDA[5] },
  mya: { position: 'absolute', top: ESPACO_SEDA[3], right: ESPACO_SEDA[3] },
  titulo: { fontSize: tam(19), lineHeight: tam(24), fontFamily: FONTE.semi, marginRight: TAM_DA_MYA + ESPACO_SEDA[3] },
  conversa: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[2], alignItems: 'flex-start' },
  balao: { paddingVertical: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[3], borderRadius: tam(16), borderBottomLeftRadius: tam(4), borderWidth: 1 },
  balaoTexto: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  feito: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], paddingVertical: tam(6), paddingHorizontal: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.pilula },
  feitoTexto: { fontSize: tam(14), lineHeight: tam(18), fontFamily: FONTE.semi },
  baixo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[4] },
  perda: { flex: 1, fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
});
