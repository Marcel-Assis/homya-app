/* A barra de sete dias no alto do Hoje (Gus 21/12/2026, print 1-hoje aprovado). As regras moram em src/dados/regras/barraDeDias.ts.
   Uma fileira de páginas de sete dias que desliza para o lado (hoje no meio da página do meio); tocar num dia escolhe; o mês, à
   esquerda, abre o calendário (a agenda do mês); "Voltar a hoje" à direita só aparece fora do dia real. O dia escolhido fica cheio
   (o botão invertido da Seda) e o dia real só com o contorno; o pontinho diz que o dia tem algo. Cores só por token da Seda. */
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { ChevronDown } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { mesDaBarra, paginaDoDia, rotuloDaBarra, semanaDaBarra, SEMANAS_PARA_O_LADO, tituloDoDia } from '@/dados/regras/barraDeDias';

const PAGINAS = Array.from({ length: SEMANAS_PARA_O_LADO * 2 + 1 }, (_, i) => i - SEMANAS_PARA_O_LADO);

export function BarraDeDias({
  hoje,
  dia,
  aoEscolher,
  temAlgo,
  aoAbrirCalendario,
}: {
  hoje: string;
  dia: string;
  aoEscolher: (d: string) => void;
  /* o dia tem algo (o pontinho) */
  temAlgo: (d: string) => boolean;
  aoAbrirCalendario: () => void;
}) {
  const { cores } = useSeda();
  const sv = useRef<ComponentRef<typeof ScrollView>>(null);
  const [largura, setLargura] = useState(0);
  const [pagina, setPagina] = useState(() => paginaDoDia(hoje, dia));
  const dias = useMemo(() => semanaDaBarra(hoje, pagina), [hoje, pagina]);
  /* o dia mudou por fora (o "Voltar a hoje"): a barra vai até a semana dele */
  useEffect(() => {
    const p = Math.max(-SEMANAS_PARA_O_LADO, Math.min(SEMANAS_PARA_O_LADO, paginaDoDia(hoje, dia)));
    if (largura) sv.current?.scrollTo({ x: (p + SEMANAS_PARA_O_LADO) * largura, animated: true });
    setPagina(p);
    // só quando o dia escolhido ou a largura mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dia, largura, hoje]);
  const aoParar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!largura) return;
    setPagina(Math.round(e.nativeEvent.contentOffset.x / largura) - SEMANAS_PARA_O_LADO);
  };
  const foraDeHoje = dia !== hoje;
  return (
    <View style={s.bloco}>
      <View style={s.linhaMes}>
        <Pressable
          onPress={aoAbrirCalendario}
          accessibilityRole="button"
          accessibilityLabel={`${mesDaBarra(dias)}. Abrir o calendário`}
          hitSlop={4}
          style={({ pressed }) => [s.mes, pressed && { opacity: 0.6 }]}>
          <Text style={[s.mesTexto, { color: cores.texto }]}>{mesDaBarra(dias)}</Text>
          <ChevronDown color={cores.texto} size={tam(16)} strokeWidth={2} />
        </Pressable>
        {foraDeHoje ? (
          <Pressable
            onPress={() => aoEscolher(hoje)}
            accessibilityRole="button"
            accessibilityLabel="Voltar a hoje"
            hitSlop={4}
            style={({ pressed }) => [s.voltar, { borderColor: cores.borda, backgroundColor: cores.superficie }, pressed && { opacity: 0.7 }]}>
            <Text style={[s.voltarTexto, { color: cores.texto }]}>Voltar a hoje</Text>
          </Pressable>
        ) : null}
      </View>
      <View onLayout={e => setLargura(e.nativeEvent.layout.width)}>
        {largura ? (
          <ScrollView
            ref={sv}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: (pagina + SEMANAS_PARA_O_LADO) * largura, y: 0 }}
            onMomentumScrollEnd={aoParar}
            accessibilityLabel="Dias da semana. Deslize para outra semana">
            {PAGINAS.map(k => (
              <View key={k} style={[s.semana, { width: largura }]}>
                {Math.abs(k - pagina) <= 1
                  ? semanaDaBarra(hoje, k).map(d => {
                      const r = rotuloDaBarra(d);
                      const on = d === dia;
                      const real = d === hoje;
                      return (
                        <Pressable
                          key={d}
                          onPress={() => aoEscolher(d)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={`${tituloDoDia(d, hoje)}${temAlgo(d) ? ', tem coisa marcada' : ''}`}
                          style={({ pressed }) => [
                            s.dia,
                            on && { backgroundColor: cores.acao },
                            real && !on && { borderWidth: 1.5, borderColor: cores['texto-suave'] },
                            pressed && !on && { opacity: 0.6 },
                          ]}>
                          <Text style={[s.diaSemana, { color: on ? cores['acao-texto'] : cores['texto-suave'] }]}>{r.semana}</Text>
                          <Text style={[s.diaNumero, { color: on ? cores['acao-texto'] : cores.texto }]}>{r.numero}</Text>
                          <View style={[s.ponto, { backgroundColor: temAlgo(d) ? (on ? cores['acao-texto'] : cores.ok) : 'transparent' }]} />
                        </Pressable>
                      );
                    })
                  : null}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={s.semanaVazia} />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bloco: { marginTop: ESPACO_SEDA[3] },
  /* a linha do mês mais baixa (36 + 4 de folga em cada lado = 44 de toque), para o mês ficar junto dos dias */
  linhaMes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: tam(36), marginBottom: ESPACO_SEDA[1] },
  mes: { flexDirection: 'row', alignItems: 'center', gap: tam(2), minHeight: tam(36) },
  mesTexto: { fontSize: tam(16), fontFamily: FONTE.media },
  voltar: { borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingHorizontal: ESPACO_SEDA[3], minHeight: tam(34), justifyContent: 'center' },
  voltarTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  semana: { flexDirection: 'row', gap: tam(4) },
  semanaVazia: { height: tam(68) },
  dia: { flex: 1, alignItems: 'center', gap: tam(2), paddingTop: tam(7), paddingBottom: tam(8), borderRadius: tam(16), minHeight: ESPACO_SEDA.toque },
  diaSemana: { fontSize: tam(12), fontFamily: FONTE.regular },
  diaNumero: { fontSize: tam(17), fontFamily: FONTE.media },
  ponto: { width: tam(4), height: tam(4), borderRadius: tam(2) },
});
