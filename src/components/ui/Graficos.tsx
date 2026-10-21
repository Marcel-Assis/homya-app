/* Gráficos de Dinheiro, como no PWA (js/charts.js): a rosca com o total no centro e as barras com a média.
   Cores só por token (grafico-1…5; o "Outros" em cinza). Tocar numa barra mostra o valor dela em cima, sem caixa flutuante. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';

import { semEmojis } from '@/lib/datas';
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

type Barra = { rotulo: string; v: number; dica: string; partes?: { v: number; cor: number }[] };
/* barras com a média tracejada e, quando há, a linha do alvo (cheia, com o nome); a barra escolhida (a última, ou a tocada) fica cheia e
   diz o valor. Com partes, a barra se empilha nas cores do gráfico (o estudo: uma cor por matéria; cor 0 é o "outros") */
export function Barras({ itens, media, alvo, rotulo, inicial }: { itens: Barra[]; media?: number; alvo?: number; rotulo: string; inicial?: number }) {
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
  const max = Math.max(1, alvo || 0, ...itens.map(x => x.v)) * 1.08;
  const yMedia = media ? topo + ch - (media / max) * ch : null;
  const yAlvo = alvo ? topo + ch - (alvo / max) * ch : null;
  const atual = itens[sel];
  return (
    <View>
      <Texto estilo="detalhe" tom="suave" className="mb-2" accessibilityLiveRegion="polite">
        {semEmojis(atual?.dica ?? '')}
      </Texto>
      <View accessibilityRole="adjustable" accessibilityLabel={rotulo}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          {itens.map((x, i) => {
            const h = x.v > 0 ? Math.max(3, (x.v / max) * ch) : 0,
              cx = i * slot + slot / 2;
            if (!h) return null;
            if (x.partes?.length) {
              let y = topo + ch;
              return x.partes.map((p, j) => {
                const hp = (p.v / x.v) * h;
                y -= hp;
                return hp > 0 ? (
                  <Rect key={`${i}-${j}`} x={cx - bw / 2} y={y} width={bw} height={hp} fill={p.cor ? corDaFatia(cores, p.cor - 1) : cores.input} opacity={i === sel ? 1 : 0.45} />
                ) : null;
              });
            }
            return <Rect key={i} x={cx - bw / 2} y={topo + ch - h} width={bw} height={h} rx={Math.min(6, bw / 2, h / 2)} fill={cores.destaque} opacity={i === sel ? 1 : 0.35} />;
          })}
          {yAlvo != null ? <Line x1={0} x2={W} y1={yAlvo} y2={yAlvo} stroke={cores.foreground} strokeWidth={1} opacity={0.6} /> : null}
          {yMedia != null ? <Line x1={0} x2={W} y1={yMedia} y2={yMedia} stroke={cores['muted-foreground']} strokeWidth={1} strokeDasharray="4 4" /> : null}
          <Line x1={0} x2={W} y1={topo + ch} y2={topo + ch} stroke={cores.border} strokeWidth={1} />
        </Svg>
        {/* os toques e os nomes por cima do desenho, um por barra */}
        <View className="absolute inset-0 flex-row">
          {itens.map((x, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={semEmojis(x.dica)} onPress={() => setSel(i)} className="flex-1 items-center justify-end">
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

/* o anel de um hábito (goalRingsHtml do PWA): o trilho fino e o que já foi feito; completo, no verde de feito. No meio, o emoji
   do hábito; embaixo, o valor curto ("1,3 de 2 L"). sobreCapa: as cores da capa preta (o texto e o trilho em branco) */
export function Anel({ pct, meio, rotulo, sobreCapa, tamanho = 64 }: { pct: number; meio?: string; rotulo: string; sobreCapa?: boolean; tamanho?: number }) {
  const { cores } = useTema();
  const p = Math.max(0, Math.min(1, pct || 0)),
    R = 26,
    C = 2 * Math.PI * R,
    trilho = sobreCapa ? cores['capa-texto'] : cores.foreground,
    cheio = p >= 1 ? cores.success : sobreCapa ? cores['capa-texto'] : cores.foreground;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
      style={{ width: tamanho, height: tamanho }}
      className="items-center justify-center">
      <Svg width={tamanho} height={tamanho} viewBox="0 0 64 64" style={{ position: 'absolute' }}>
        <Circle cx={32} cy={32} r={R} fill="none" stroke={trilho} strokeOpacity={0.18} strokeWidth={5} />
        {p > 0 ? (
          <Circle
            cx={32}
            cy={32}
            r={R}
            fill="none"
            stroke={cheio}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${(p * C).toFixed(2)} ${C.toFixed(2)}`}
            transform="rotate(-90 32 32)"
          />
        ) : null}
      </Svg>
      {meio ? <Texto className="text-titulo">{meio}</Texto> : null}
    </View>
  );
}
