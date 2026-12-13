/* Peças da Finanças completa (Gus, 12/12/2026), na Homya Seda:
   - LinhaPorta: uma "porta" para uma parte da aba (O mês, Pra onde foi, Dívidas, Objetivos), na lista do app: faixa de cor à
     esquerda, o nome e uma frase, o número à direita (com uma palavra embaixo) e a seta. O Gus escolheu a lista (opção A, 12/12
     09:56Z) no lugar dos quadrados 2×2, que não combinavam com o resto do app;
   - DeslizarSeda: o controle deslizante (quanto dá para pagar por mês nas dívidas), com o número mudando ao vivo. Arrastar ou
     tocar na trilha muda o valor; o leitor de tela usa "aumentar" e "diminuir" (o passo);
   - EtapasSeda: os 4 traços do "Seu caminho" (o feito em alerta, o resto apagado);
   - VezesSeda: quantas vezes (compra parcelada, lote 1b, Gus 12/12 10:15Z): número livre, com − e + e dá para escrever.
   Cores só de useSeda(); toque com 44 px. */
import { useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, TextInput, View, type LayoutChangeEvent } from 'react-native';
import { ChevronRight, Minus, Plus } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function LinhaPorta({ faixa, titulo, detalhe, valor, abaixo, aoTocar, tomValor }: { faixa: CorSeda; titulo: string; detalhe?: string; valor?: string; abaixo?: string; aoTocar: () => void; tomValor?: Extract<CorSeda, 'ok' | 'alerta' | 'erro'> }) {
  const { cores } = useSeda();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[titulo, detalhe, valor, abaixo].filter(Boolean).join(', ')}
      onPress={aoTocar}
      style={({ pressed }) => [s.porta, pressed && { opacity: 0.6 }]}>
      <View style={[s.faixa, { backgroundColor: cores[faixa] }]} />
      <View style={s.corpo}>
        <Text style={[s.titulo, { color: cores.texto }]} numberOfLines={1}>
          {titulo}
        </Text>
        {detalhe ? (
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {detalhe}
          </Text>
        ) : null}
      </View>
      {valor ? (
        <View style={s.direita}>
          <Text style={[s.valor, { color: cores[tomValor ?? 'texto'] }]}>{valor}</Text>
          {abaixo ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{abaixo}</Text> : null}
        </View>
      ) : null}
      <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
    </Pressable>
  );
}

export function EtapasSeda({ total, atual, rotulo }: { total: number; atual: number; rotulo: string }) {
  const { cores } = useSeda();
  return (
    <View style={s.etapas} accessibilityRole="progressbar" accessibilityLabel={rotulo} accessibilityValue={{ min: 1, max: total, now: atual }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[s.etapa, { backgroundColor: i < atual ? cores.alerta : cores.barra }]} />
      ))}
    </View>
  );
}

export function DeslizarSeda({ valor, min, max, passo, aoMudar, aoSoltar, rotulo, texto }: { valor: number; min: number; max: number; passo: number; aoMudar: (v: number) => void; aoSoltar?: (v: number) => void; rotulo: string; texto: (v: number) => string }) {
  const { cores } = useSeda();
  const [largura, setLargura] = useState(0);
  const ref = useRef({ largura: 0, min, max, passo, ultimo: valor, aoMudar, aoSoltar, x0: 0 });
  ref.current = { ...ref.current, largura, min, max, passo, aoMudar, aoSoltar };
  const deX = (x: number) => {
    const r = ref.current;
    if (!r.largura) return r.ultimo;
    const p = Math.max(0, Math.min(1, x / r.largura));
    return Math.min(r.max, Math.max(r.min, Math.round((r.min + p * (r.max - r.min)) / r.passo) * r.passo));
  };
  const mover = (x: number) => {
    const v = deX(x);
    if (v !== ref.current.ultimo) {
      ref.current.ultimo = v;
      ref.current.aoMudar(v);
    }
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => {
        ref.current.x0 = e.nativeEvent.locationX - e.nativeEvent.pageX;
        mover(e.nativeEvent.locationX);
      },
      onPanResponderMove: e => mover(e.nativeEvent.pageX + ref.current.x0),
      onPanResponderRelease: () => ref.current.aoSoltar?.(ref.current.ultimo),
      onPanResponderTerminate: () => ref.current.aoSoltar?.(ref.current.ultimo),
    }),
  ).current;
  ref.current.ultimo = valor;
  const p = max > min ? (Math.min(max, Math.max(min, valor)) - min) / (max - min) : 0;
  const passar = (d: number) => {
    const v = Math.min(max, Math.max(min, valor + d));
    aoMudar(v);
    aoSoltar?.(v);
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={rotulo}
      accessibilityValue={{ text: texto(valor) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => passar(e.nativeEvent.actionName === 'increment' ? passo : -passo)}
      style={s.deslizar}
      onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}
      {...pan.panHandlers}>
      <View style={[s.trilha, { backgroundColor: cores.barra }]} pointerEvents="none">
        <View style={[s.cheia, { width: `${p * 100}%`, backgroundColor: cores.ok }]} />
      </View>
      <View pointerEvents="none" style={[s.bola, { left: p * largura - BOLA / 2, backgroundColor: cores.acao, borderColor: cores.fundo }]} />
    </View>
  );
}
const BOLA = 28;

export function VezesSeda({ valor, aoMudar, min = 1, max, rotulo = 'Vezes' }: { valor: number; aoMudar: (n: number) => void; min?: number; max: number; rotulo?: string }) {
  const { cores } = useSeda();
  const [txt, setTxt] = useState<string | null>(null);
  const muda = (n: number) => aoMudar(Math.max(min, Math.min(max, Math.round(n) || min)));
  const botao = (sinal: -1 | 1) => {
    const Ic = sinal < 0 ? Minus : Plus;
    const fora = sinal < 0 ? valor <= min : valor >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sinal < 0 ? 'Menos uma vez' : 'Mais uma vez'}
        accessibilityState={{ disabled: fora }}
        disabled={fora}
        onPress={() => (setTxt(null), muda(valor + sinal))}
        style={({ pressed }) => [s.vezBotao, { borderColor: cores['texto-suave'] }, (pressed || fora) && { opacity: fora ? 0.35 : 0.6 }]}>
        <Ic size={20} strokeWidth={2} color={cores.texto} />
      </Pressable>
    );
  };
  return (
    <View style={[s.vezes, { borderColor: cores.borda, backgroundColor: cores['superficie-2'] }]}>
      {botao(-1)}
      <View style={s.vezMeio}>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{rotulo}</Text>
        <View style={s.vezLinha}>
          <TextInput
            accessibilityLabel={`${rotulo}: ${valor}`}
            value={txt ?? String(valor)}
            onChangeText={x => {
              const so = x.replace(/\D/g, '').slice(0, 3);
              setTxt(so);
              if (so) muda(+so);
            }}
            onBlur={() => setTxt(null)}
            keyboardType="number-pad"
            selectTextOnFocus
            style={[s.vezNum, { color: cores.texto, width: tam(16) * Math.max(1, (txt ?? String(valor)).length) + tam(4) }]}
          />
          <Text style={[s.vezNum, { color: cores.texto }]}>x</Text>
        </View>
      </View>
      {botao(1)}
    </View>
  );
}

const s = StyleSheet.create({
  vezes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: RAIO_SEDA.cartao, padding: ESPACO_SEDA[3] },
  vezBotao: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  vezMeio: { flex: 1, alignItems: 'center' },
  vezLinha: { flexDirection: 'row', alignItems: 'baseline' },
  vezNum: { fontSize: tam(26), fontFamily: FONTE.media, fontVariant: ['tabular-nums'], padding: 0, textAlign: 'center' },
  porta: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: tam(64), paddingVertical: ESPACO_SEDA[3] },
  faixa: { width: tam(3), alignSelf: 'stretch', borderRadius: RAIO_SEDA.faixa },
  corpo: { flex: 1, gap: tam(2) },
  titulo: { fontSize: tam(17), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular },
  direita: { alignItems: 'flex-end', gap: tam(2) },
  valor: { fontSize: tam(17), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  etapas: { flexDirection: 'row', gap: tam(6), marginTop: ESPACO_SEDA[3] },
  etapa: { flex: 1, height: tam(5), borderRadius: tam(3) },
  deslizar: { height: 44, justifyContent: 'center', marginHorizontal: BOLA / 2 },
  trilha: { height: tam(6), borderRadius: tam(3), overflow: 'hidden' },
  cheia: { height: tam(6), borderRadius: tam(3) },
  bola: { position: 'absolute', top: (44 - BOLA) / 2, width: BOLA, height: BOLA, borderRadius: BOLA / 2, borderWidth: 3 },
});
