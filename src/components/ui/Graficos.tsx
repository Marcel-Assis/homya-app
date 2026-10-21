/* Gráficos de Dinheiro, como no PWA (js/charts.js): a rosca com o total no centro e as barras com a média.
   Cores só por token (grafico-1…5; o "Outros" em cinza). Tocar numa barra mostra o valor dela em cima, sem caixa flutuante. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';
import { Texto } from './Texto';

/* a cor da fatia i (0 a 4) e a do "Outros" */
export const corDaFatia = (cores: Record<string, string>, i: number, outros = false) => (outros ? cores.input : (cores[`grafico-${i + 1}`] ?? cores['grafico-5']));

export function Rosca({ fatias, centro, sub, rotulo, tamanho = 132 }: { fatias: { v: number; cor: string }[]; centro: string; sub?: string; rotulo: string; tamanho?: number }) {
  const R = 54,
    C = 2 * Math.PI * R,
    total = fatias.reduce((s, x) => s + x.v, 0) || 1,
    vao = fatias.length > 1 ? 3 : 0;
  let ini = 0;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={rotulo} style={{ width: tamanho, height: tamanho }} className="items-center justify-center">
      <Svg width={tamanho} height={tamanho} viewBox="0 0 140 140" style={{ position: 'absolute' }}>
        {fatias.map((x, i) => {
          const len = Math.max(0, (x.v / total) * C - vao),
            el = (
              <Circle
                key={i}
                cx={70}
                cy={70}
                r={R}
                fill="none"
                stroke={x.cor}
                strokeWidth={18}
                strokeDasharray={`${len.toFixed(2)} ${C.toFixed(2)}`}
                strokeDashoffset={(-ini).toFixed(2)}
                transform="rotate(-90 70 70)"
              />
            );
          ini += (x.v / total) * C;
          return el;
        })}
      </Svg>
      {/* o texto do centro cabe no furo da rosca: quebra em até 2 linhas */}
      <View style={{ maxWidth: tamanho * 0.56 }} className="items-center">
        <Texto estilo="detalhe" className="text-center font-semi" numberOfLines={2}>
          {centro}
        </Texto>
        {sub ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {sub}
          </Texto>
        ) : null}
      </View>
    </View>
  );
}

type Barra = { rotulo: string; v: number; dica: string };
/* barras com a média tracejada; a barra escolhida (a última, ou a tocada) fica cheia e diz o valor */
export function Barras({ itens, media, rotulo, inicial }: { itens: Barra[]; media?: number; rotulo: string; inicial?: number }) {
  const { cores } = useTema();
  const [sel, setSel] = useState(inicial ?? itens.length - 1);
  const W = 340,
    H = 150,
    topo = 8,
    base = 20,
    ch = H - topo - base,
    n = itens.length || 1,
    slot = W / n,
    bw = Math.min(30, slot * 0.58);
  const max = Math.max(1, ...itens.map(x => x.v)) * 1.08;
  const yMedia = media ? topo + ch - (media / max) * ch : null;
  const atual = itens[sel];
  return (
    <View>
      <Texto estilo="detalhe" tom="suave" className="mb-2" accessibilityLiveRegion="polite">
        {atual?.dica ?? ''}
      </Texto>
      <View accessibilityRole="adjustable" accessibilityLabel={rotulo}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          {itens.map((x, i) => {
            const h = x.v > 0 ? Math.max(3, (x.v / max) * ch) : 0,
              cx = i * slot + slot / 2;
            return h ? (
              <Rect key={i} x={cx - bw / 2} y={topo + ch - h} width={bw} height={h} rx={Math.min(6, bw / 2, h / 2)} fill={cores.destaque} opacity={i === sel ? 1 : 0.35} />
            ) : null;
          })}
          {yMedia != null ? <Line x1={0} x2={W} y1={yMedia} y2={yMedia} stroke={cores['muted-foreground']} strokeWidth={1} strokeDasharray="4 4" /> : null}
          <Line x1={0} x2={W} y1={topo + ch} y2={topo + ch} stroke={cores.border} strokeWidth={1} />
        </Svg>
        {/* os toques e os nomes por cima do desenho, um por barra */}
        <View className="absolute inset-0 flex-row">
          {itens.map((x, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={x.dica} onPress={() => setSel(i)} className="flex-1 items-center justify-end">
              <Texto estilo="detalhe" tom={i === sel ? 'normal' : 'suave'} className={i === sel ? 'text-micro font-semi' : 'text-micro'}>
                {x.rotulo}
              </Texto>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

/* a barra de progresso (o .gbar do PWA): trilho cinza e o que já foi feito na cor do gráfico; completa, no verde de feito (success) */
export function Barra({ pct, rotulo }: { pct: number; rotulo: string }) {
  const { cores } = useTema();
  const p = Math.max(0, Math.min(1, pct || 0));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
      className="h-2 overflow-hidden rounded-full bg-muted">
      <View style={{ width: `${(p * 100).toFixed(1)}%` as `${number}%`, backgroundColor: p >= 1 ? cores.success : cores['grafico-1'] }} className="h-full rounded-full" />
    </View>
  );
}
