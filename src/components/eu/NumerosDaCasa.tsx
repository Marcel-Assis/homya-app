/* "Na sua casa, hoje": o que a casa da pessoa já anotou e o que o Plus tira disso (Marcel, 31/12/2026, DEC-M-264). Só número de verdade
   (numerosDaCasa, em regras/resultadoPlus.ts), até 3; sem nenhum, a seção não aparece. Só para quem está no Grátis. */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DivisorSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { totalDoMes } from '@/dados/regras/dinheiro';
import { numerosDaCasa } from '@/dados/regras/resultadoPlus';
import { hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function NumerosDaCasa() {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const linhas = useMemo(() => {
    const k = mesChave();
    return numerosDaCasa({
      saiu: totalDoMes(d, k, eu ?? '', hojeStr(), dados.membros.length > 1 ? 'casa' : 'eu', true).saiu,
      mes: nomeMes(k),
      moradores: dados.membros.length,
      conclusoes: dados.conclusoes,
      contas: dados.contas,
      idasComPreco: d.idas.filter(i => i.priced_count > 0).length,
      k,
    });
  }, [d, dados.membros.length, dados.conclusoes, dados.contas, eu]);
  if (!linhas.length) return null;
  return (
    <View>
      <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
        Na sua casa, hoje
      </Text>
      {linhas.map((l, i) => (
        <View key={l.chave} accessible>
          {i ? <DivisorSeda /> : null}
          <View style={s.linha}>
            <Text style={[s.numero, { color: cores.texto }]}>{l.numero}</Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>{l.hoje}</Text>
            <Text style={[s.texto, s.plus, { color: cores.marca }]}>{l.plus}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  titulo: { fontSize: tam(24), lineHeight: tam(30), letterSpacing: -tam(0.5), fontFamily: FONTE.semi, marginBottom: ESPACO_SEDA[1] },
  linha: { paddingVertical: ESPACO_SEDA[4] },
  numero: { fontSize: tam(42), lineHeight: tam(48), letterSpacing: -tam(1.4), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'] },
  texto: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  plus: { fontFamily: FONTE.media },
});
