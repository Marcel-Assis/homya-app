/* O ladrilho: o quadradinho de criar, com o ícone em cima e o nome e um exemplo embaixo (o + do menu, Gus 10/12/2026, e o Novo hábito,
   DEC-M-201). Vem de dois em dois numa grade (GradeLadrilhos). Ícone no tom do texto: na Seda a cor fica em status, categoria e
   morador. `aceso`: o que a pessoa escreveu bate com este (contorno da cor da casa), como a pílula que acende. */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { Apertavel } from './Movimento';

export function Ladrilho({ icone: I, titulo, exemplo, aoTocar, aceso, rotulo }: { icone: LucideIcon; titulo: string; exemplo: string; aoTocar: () => void; aceso?: boolean; rotulo?: string }) {
  const { cores } = useSeda();
  return (
    <Apertavel quanto={0.97} accessibilityRole="button" accessibilityLabel={rotulo ?? `${titulo}. ${exemplo}`} onPress={aoTocar} style={s.ladrilho}>
      <View style={[s.dentro, { backgroundColor: cores.superficie, borderColor: aceso ? cores.marca : cores.borda, borderWidth: aceso ? 1.5 : 1 }]}>
        <I color={cores.texto} size={tam(20)} strokeWidth={(2 * 24) / tam(20)} />
        <View>
          <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
            {titulo}
          </Text>
          <Text style={[s.exemplo, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {exemplo}
          </Text>
        </View>
      </View>
    </Apertavel>
  );
}

export function GradeLadrilhos({ children }: { children: ReactNode }) {
  return <View style={s.grade}>{children}</View>;
}

const s = StyleSheet.create({
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: tam(12), marginBottom: tam(24) },
  ladrilho: { width: '48.4%' },
  dentro: { height: tam(104), padding: tam(14), justifyContent: 'space-between', borderRadius: RAIO_SEDA.cartao },
  nome: { fontFamily: FONTE.media, fontSize: tam(17) },
  exemplo: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
});
