/* Os custos de manter a casa, no alto da Casa (Gus 12/12/2026, DEC-M-099): "não quero que a casa seja uma central de contas, o
   financeiro é para isso; ela deverá mostrar apenas os custos dela (puxará do financeiro) pra manter a casa". Só leitura: quanto a casa
   custa no mês (as contas da casa, os gastos divididos, o mercado e o carro, como em Finanças › Casa) e os maiores tipos. Pagar, o
   acerto e as contas ficam em Finanças, aberta pelo toque. Sem custo no mês, o cartão some. */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { totalDoMes } from '@/dados/regras/dinheiro';
import { custosDaCasa } from '@/dados/regras/casaSeda';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function CustosDaCasa({ eu, varios }: { eu: string; varios: boolean }) {
  const d = useDadosDinheiro();
  const { cores } = useSeda();
  const router = useRouter();
  const k = mesChave();
  const hoje = hojeStr();
  const c = useMemo(() => custosDaCasa(totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo').tipos), [d, k, eu, hoje, varios]);
  if (!c.total) return null;
  const mes = nomeMes(k).toLowerCase();
  return (
    <CartaoVidro>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Custo da casa em ${mes}: ${brl(c.total)}. ${c.linhas.map(l => `${l.t} ${brl(l.v)}`).join(', ')}. Ver em Finanças`}
        onPress={() => router.navigate('/financas')}
        style={({ pressed }) => pressed && { opacity: 0.7 }}>
        <View style={s.topo}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]} numberOfLines={1}>{`Custo da casa em ${mes}`}</Text>
          <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
        </View>
        <Text style={[s.total, { color: cores.texto }]}>{brl(c.total)}</Text>
        {c.linhas.map(l => (
          <View key={l.t} style={s.linha}>
            <Text style={[s.tipo, { color: cores['texto-suave'] }]} numberOfLines={1}>{l.t}</Text>
            <Text style={[s.valor, { color: cores.texto }]}>{brl(l.v)}</Text>
          </View>
        ))}
      </Pressable>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  rotulo: { flexShrink: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  total: { fontSize: tam(28), lineHeight: tam(34), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'], marginTop: tam(4), marginBottom: ESPACO_SEDA[2] },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3], minHeight: tam(30) },
  tipo: { flex: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  valor: { fontSize: tam(15), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  naLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque, marginTop: ESPACO_SEDA[4], borderTopWidth: StyleSheet.hairlineWidth },
});

/* o custo do mês numa linha, dentro do cartão principal da Casa (DEC-M-120, Gus 12/12/2026): o total e a seta; o detalhe mora em
   Finanças, aberta pelo toque. Sem custo no mês, a linha some */
export function CustoNaLinha({ eu, varios }: { eu: string; varios: boolean }) {
  const d = useDadosDinheiro();
  const { cores } = useSeda();
  const router = useRouter();
  const k = mesChave();
  const hoje = hojeStr();
  const c = useMemo(() => custosDaCasa(totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo').tipos), [d, k, eu, hoje, varios]);
  if (!c.total) return null;
  const mes = nomeMes(k).toLowerCase();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Custo da casa em ${mes}: ${brl(c.total)}. ${c.linhas.map(l => `${l.t} ${brl(l.v)}`).join(', ')}. Ver em Finanças`}
      onPress={() => router.navigate('/financas')}
      style={({ pressed }) => [s.naLinha, { borderTopColor: cores.linha }, pressed && { opacity: 0.7 }]}>
      <Text style={[s.tipo, { color: cores['texto-suave'] }]} numberOfLines={1}>{`Custo da casa em ${mes}`}</Text>
      <Text style={[s.valor, { color: cores.texto }]}>{brl(c.total)}</Text>
      <ChevronRight color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
    </Pressable>
  );
}
