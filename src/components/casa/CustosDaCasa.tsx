/* Os custos de manter a casa, no alto da Casa (Gus 12/12/2026, DEC-M-099): "não quero que a casa seja uma central de contas, o
   financeiro é para isso; ela deverá mostrar apenas os custos dela (puxará do financeiro) pra manter a casa". Só leitura: quanto a casa
   custa no mês (as contas da casa, os gastos divididos, o mercado e o carro, como em Finanças › Casa) e os maiores tipos. Pagar, o
   acerto e as contas ficam em Finanças, aberta pelo toque. Desde a DEC-M-120 é uma linha dentro do cartão principal (CustoNaLinha). */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { useDadosDinheiro } from '@/dados/dinheiro';
import { totalDoMes } from '@/dados/regras/dinheiro';
import { custosDaCasa, partesDoCusto } from '@/dados/regras/casaSeda';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const s = StyleSheet.create({
  tipo: { fontSize: tam(15), fontFamily: FONTE.regular },
  partes: { fontSize: tam(13), fontFamily: FONTE.regular, marginTop: 2 },
  textos: { flex: 1 },
  valor: { fontSize: tam(15), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  naLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque, marginTop: ESPACO_SEDA[4], borderTopWidth: StyleSheet.hairlineWidth },
});

/* o custo do mês numa linha, dentro do cartão principal da Casa (DEC-M-120, Gus 12/12/2026): o total e a seta; o detalhe mora em
   Finanças, aberta pelo toque. Sem custo no mês, a linha some */
/* o custo do mês em frase, para o bloco "Custo da casa" da Casa (DEC-M-240): o mesmo número da linha abaixo */
export function useCustoDaCasa(eu: string, varios: boolean): { frase: string; detalhe: string | null } | null {
  const d = useDadosDinheiro();
  const k = mesChave();
  const hoje = hojeStr();
  const c = useMemo(() => custosDaCasa(totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo').tipos), [d, k, eu, hoje, varios]);
  const saiu = useMemo(() => custosDaCasa(totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo', true).tipos).total, [d, k, eu, hoje, varios]);
  if (!c.total) return null;
  const partes = c.total - saiu > 0.5 ? partesDoCusto(saiu, c.total) : null;
  return { frase: `${brl(c.total)} em ${nomeMes(k).toLowerCase()}`, detalhe: partes ?? (c.linhas.slice(0, 3).map(l => l.t.replace(/[^\p{L}\p{N} ]/gu, '').trim().toLowerCase()).filter(Boolean).join(', ') || null) };
}

export function CustoNaLinha({ eu, varios }: { eu: string; varios: boolean }) {
  const d = useDadosDinheiro();
  const { cores } = useSeda();
  const router = useRouter();
  const k = mesChave();
  const hoje = hojeStr();
  const c = useMemo(() => custosDaCasa(totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo').tipos), [d, k, eu, hoje, varios]);
  /* o que já saiu, o mesmo número do "Para onde foi" de Finanças; o resto ainda vai sair (contas a pagar, mercado previsto): DEC-M-180 */
  const saiu = useMemo(() => custosDaCasa(totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo', true).tipos).total, [d, k, eu, hoje, varios]);
  if (!c.total) return null;
  const mes = nomeMes(k).toLowerCase();
  const partes = c.total - saiu > 0.5 ? partesDoCusto(saiu, c.total) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Custo da casa em ${mes}: ${brl(c.total)}${partes ? `, ${partes}` : ''}. ${c.linhas.map(l => `${l.t} ${brl(l.v)}`).join(', ')}. Ver em Finanças`}
      onPress={() => router.navigate('/financas')}
      style={({ pressed }) => [s.naLinha, { borderTopColor: cores.linha }, pressed && { opacity: 0.7 }]}>
      <View style={s.textos}>
        <Text style={[s.tipo, { color: cores['texto-suave'] }]} numberOfLines={1}>{`Custo da casa em ${mes}`}</Text>
        {partes ? <Text style={[s.partes, { color: cores['texto-suave'] }]} numberOfLines={1}>{partes}</Text> : null}
      </View>
      <Text style={[s.valor, { color: cores.texto }]}>{brl(c.total)}</Text>
      <ChevronRight color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
    </Pressable>
  );
}
