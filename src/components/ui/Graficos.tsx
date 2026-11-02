/* Gráficos de Dinheiro, como no PWA (js/charts.js): a rosca com o total no centro e as barras com a média.
   Cores só por token (grafico-1…5; o "Outros" em cinza). Tocar numa barra mostra o valor dela em cima, sem caixa flutuante. */
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";

import { cn } from "@/lib/cn";
import { semEmojis } from "@/lib/datas";
import { useTema } from "@/tema/TemaProvider";
import { degradeDe, type Cor } from "@/tema/tokens";
import { nivelDaComemoracao } from "./Comemorar";
import { MOV, useAte } from "./Movimento";
import { Texto } from "./Texto";

const CirculoAnimado = Animated.createAnimatedComponent(Circle);

/* a cor da fatia i (0 a 4) e a do "Outros" */
export const corDaFatia = (
  cores: Record<string, string>,
  i: number,
  outros = false,
) => (outros ? cores.input : (cores[`grafico-${i + 1}`] ?? cores["grafico-5"]));

export function Rosca({
  fatias,
  centro,
  sub,
  rotulo,
  tamanho = 132,
}: {
  fatias: { v: number; cor: string; deg?: [string, string] }[];
  centro: string;
  sub?: string;
  rotulo: string;
  tamanho?: number;
}) {
  const id = "r" + useId().replace(/:/g, "");
  const R = 54,
    C = 2 * Math.PI * R,
    total = fatias.reduce((s, x) => s + x.v, 0) || 1,
    vao = fatias.length > 1 ? 3 : 0;
  let ini = 0;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={rotulo}
      style={{ width: tamanho, height: tamanho }}
      className="items-center justify-center"
    >
      <Svg
        width={tamanho}
        height={tamanho}
        viewBox="0 0 140 140"
        style={{ position: "absolute" }}
      >
        {fatias.map((x, i) =>
          x.deg ? (
            <Degrade key={`d${i}`} id={`${id}${i}`} cores={x.deg} />
          ) : null,
        )}
        {fatias.map((x, i) => {
          const len = Math.max(0, (x.v / total) * C - vao),
            el = (
              <Circle
                key={i}
                cx={70}
                cy={70}
                r={R}
                fill="none"
                stroke={x.deg ? `url(#${id}${i})` : x.cor}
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
      {/* no furo da rosca, só o número grande (o total, ou a maior fatia); o nome fica ao lado ou na legenda */}
      <View style={{ maxWidth: tamanho * 0.6 }} className="items-center">
        {/* o valor em reais (R$ 1.091) diminui pelo tamanho para caber no furo (na web, adjustsFontSizeToFit não vale e cortava em "R$ 7…") */}
        <Texto
          estilo="numero"
          className={
            centro.length > 8
              ? "text-center text-[14px] leading-[18px]"
              : centro.length > 6
                ? "text-center text-[16px] leading-[22px]"
                : centro.length > 4
                  ? "text-center text-[20px] leading-[26px]"
                  : "text-center"
          }
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {centro}
        </Texto>
        {sub ? (
          <Texto
            estilo="detalhe"
            tom="suave"
            className="text-center text-micro"
            numberOfLines={1}
          >
            {sub}
          </Texto>
        ) : null}
      </View>
    </View>
  );
}

/* o degradê da marca dentro de um desenho (fill ou stroke = url(#id)); de baixo para cima nas barras em pé */
function Degrade({
  id,
  cores: [a, b],
  emPe,
}: {
  id: string;
  cores: [string, string];
  emPe?: boolean;
}) {
  return (
    <Defs>
      <LinearGradient
        id={id}
        x1="0"
        y1={emPe ? "1" : "0"}
        x2={emPe ? "0" : "1"}
        y2="0"
      >
        <Stop offset="0" stopColor={a} />
        <Stop offset="1" stopColor={b} />
      </LinearGradient>
    </Defs>
  );
}

type Barra = {
  rotulo: string;
  v: number;
  dica: string;
  partes?: { v: number; cor: number }[];
};
/* barras com a média tracejada e, quando há, a linha do alvo (cheia, com o nome); a barra escolhida (a última, ou a tocada) fica cheia e
   diz o valor. Com partes, a barra se empilha nas cores do gráfico (o estudo: uma cor por matéria; cor 0 é o "outros") */
/* aviso: a frase de antes do primeiro toque (a dica da barra escolhida aparece só depois de tocar) */
export function Barras({
  itens,
  media,
  alvo,
  rotulo,
  inicial,
  aviso,
}: {
  itens: Barra[];
  media?: number;
  alvo?: number;
  rotulo: string;
  inicial?: number;
  aviso?: string;
}) {
  const { cores } = useTema();
  /* a escolha vale para estas barras: trocou o período ou o filtro (outros rótulos ou outro início), volta para o início delas */
  const comeco =
    inicial != null && inicial >= 0 && inicial < itens.length
      ? inicial
      : itens.length - 1;
  const assin = `${comeco}|${itens.map((x) => x.rotulo).join(",")}`;
  const [esc, setEsc] = useState({ assin, i: comeco, tocou: false });
  const sel = esc.assin === assin ? esc.i : comeco;
  const tocou = esc.assin === assin && esc.tocou;
  const setSel = (i: number) => setEsc({ assin, i, tocou: true });
  const W = 340,
    H = 150,
    topo = 8,
    base = 20,
    ch = H - topo - base,
    n = itens.length || 1,
    slot = W / n,
    bw = Math.min(30, slot * 0.58);
  const max = Math.max(1, alvo || 0, ...itens.map((x) => x.v)) * 1.08;
  const yMedia = media ? topo + ch - (media / max) * ch : null;
  const yAlvo = alvo ? topo + ch - (alvo / max) * ch : null;
  const atual = itens[sel];
  const gid = "b" + useId().replace(/:/g, "");
  return (
    <View>
      <Texto
        estilo="detalhe"
        tom="suave"
        className="mb-2"
        accessibilityLiveRegion="polite"
      >
        {aviso && !tocou ? aviso : semEmojis(atual?.dica ?? "")}
      </Texto>
      <View accessibilityRole="adjustable" accessibilityLabel={rotulo}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          <Degrade id={gid} cores={degradeDe(cores)} emPe />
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
                  <Rect
                    key={`${i}-${j}`}
                    x={cx - bw / 2}
                    y={y}
                    width={bw}
                    height={hp}
                    fill={p.cor ? corDaFatia(cores, p.cor - 1) : cores.input}
                    opacity={i === sel ? 1 : 0.45}
                  />
                ) : null;
              });
            }
            return (
              <Rect
                key={i}
                x={cx - bw / 2}
                y={topo + ch - h}
                width={bw}
                height={h}
                rx={Math.min(6, bw / 2, h / 2)}
                fill={`url(#${gid})`}
                opacity={i === sel ? 1 : 0.35}
              />
            );
          })}
          {yAlvo != null ? (
            <Line
              x1={0}
              x2={W}
              y1={yAlvo}
              y2={yAlvo}
              stroke={cores.foreground}
              strokeWidth={1}
              opacity={0.6}
            />
          ) : null}
          {yMedia != null ? (
            <Line
              x1={0}
              x2={W}
              y1={yMedia}
              y2={yMedia}
              stroke={cores["muted-foreground"]}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          ) : null}
          <Line
            x1={0}
            x2={W}
            y1={topo + ch}
            y2={topo + ch}
            stroke={cores.border}
            strokeWidth={1}
          />
        </Svg>
        {/* os toques e os nomes por cima do desenho, um por barra */}
        <View className="absolute inset-0 flex-row">
          {itens.map((x, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={semEmojis(x.dica)}
              onPress={() => setSel(i)}
              className="flex-1 items-center justify-end"
            >
              <Texto
                estilo="detalhe"
                tom={i === sel ? "normal" : "suave"}
                className={i === sel ? "text-micro font-semi" : "text-micro"}
              >
                {x.rotulo}
              </Texto>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

/* o preço ao longo do tempo (priceChart do PWA): a linha no degradê da marca, a área clara embaixo, a média tracejada e os
   pontos; o menor preço no verde de feito e o maior no vermelho, com o nome escrito (cor nunca sozinha). Tocar num ponto diz
   o dia e o valor em cima. neutro (o peso, Gus 31/10): o menor e o maior só escritos, sem verde e vermelho, porque subir pode ser o
   alvo; dica: a frase de cima no lugar da do preço */
export function PrecoNoTempo({
  pontos,
  fmt,
  rotulo,
  neutro,
  dica = "Toque num ponto para ver o dia e o preço.",
}: {
  pontos: { dia: string; v: number; rotulo: string }[];
  fmt: (v: number) => string;
  rotulo: string;
  neutro?: boolean;
  dica?: string;
}) {
  const { cores } = useTema();
  const gid = "p" + useId().replace(/:/g, "");
  const [sel, setSel] = useState<number | null>(null);
  const n = pontos.length;
  const W = 340,
    H = 180,
    L = 8,
    R = 8,
    T = 26,
    B = 22,
    pw = W - L - R,
    ph = H - T - B;
  const vals = pontos.map((p) => p.v);
  let lo = Math.min(...vals),
    hi = Math.max(...vals);
  if (lo === hi) [lo, hi] = [lo * 0.9, hi * 1.1 || 1];
  else [lo, hi] = [lo - (hi - lo) * 0.25, hi + (hi - lo) * 0.25];
  lo = Math.max(0, lo);
  const t = (d: string) =>
    Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const t0 = n ? t(pontos[0].dia) : 0,
    t1 = n ? t(pontos[n - 1].dia) : 0;
  const X = (i: number) =>
    n === 1
      ? L + pw / 2
      : t1 === t0
        ? L + (pw * i) / (n - 1)
        : L + (pw * (t(pontos[i].dia) - t0)) / (t1 - t0);
  const Y = (v: number) => T + ph * (1 - (v - lo) / (hi - lo));
  const iMin = vals.indexOf(Math.min(...vals)),
    iMax = vals.lastIndexOf(Math.max(...vals)),
    media = vals.reduce((a, b) => a + b, 0) / (n || 1);
  const linha = pontos
    .map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`)
    .join(" ");
  const area =
    n > 1
      ? `${linha} L${X(n - 1).toFixed(1)},${T + ph} L${X(0).toFixed(1)},${T + ph} Z`
      : "";
  const [a, b] = degradeDe(cores);
  const marca = (i: number, txt: string, cor: string, acima: boolean) => (
    <SvgText
      x={Math.min(Math.max(X(i), L + 34), W - R - 34)}
      y={Y(vals[i]) + (acima ? -11 : 19)}
      fill={cor}
      fontSize={11}
      fontWeight="600"
      textAnchor="middle"
    >
      {txt}
    </SvgText>
  );
  const atual = sel != null ? pontos[sel] : null;
  return (
    <View>
      <Texto
        estilo="detalhe"
        tom="suave"
        className="mb-2"
        accessibilityLiveRegion="polite"
      >
        {atual ? atual.rotulo : n > 1 ? dica : " "}
      </Texto>
      <View accessible accessibilityRole="image" accessibilityLabel={rotulo}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          <Defs>
            <LinearGradient id={`${gid}l`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={a} />
              <Stop offset="1" stopColor={b} />
            </LinearGradient>
            <LinearGradient id={`${gid}a`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={b} stopOpacity={0.22} />
              <Stop offset="1" stopColor={b} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Line
            x1={L}
            x2={W - R}
            y1={T + ph}
            y2={T + ph}
            stroke={cores.border}
            strokeWidth={1}
          />
          {n > 1 ? (
            <Line
              x1={L}
              x2={W - R}
              y1={Y(media)}
              y2={Y(media)}
              stroke={cores["muted-foreground"]}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          ) : null}
          {area ? <Path d={area} fill={`url(#${gid}a)`} /> : null}
          {n > 1 ? (
            <Path
              d={linha}
              fill="none"
              stroke={`url(#${gid}l)`}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}
          {pontos.map((p, i) => {
            const cor = neutro
              ? b
              : n > 1 && iMin !== iMax && i === iMin
                ? cores.success
                : n > 1 && iMin !== iMax && i === iMax
                  ? cores.destructive
                  : b;
            const cheio = i === n - 1 || i === sel;
            return (
              <Circle
                key={i}
                cx={X(i)}
                cy={Y(p.v)}
                r={cheio || cor !== b ? 5.5 : 4}
                fill={cheio ? cor : cores.card}
                stroke={cor}
                strokeWidth={2.2}
              />
            );
          })}
          {n > 1 && iMin !== iMax ? (
            <>
              {marca(
                iMin,
                `menor ${fmt(vals[iMin])}`,
                neutro ? cores["muted-foreground"] : cores.success,
                false,
              )}
              {marca(
                iMax,
                `maior ${fmt(vals[iMax])}`,
                neutro ? cores["muted-foreground"] : cores.destructive,
                true,
              )}
            </>
          ) : n ? (
            marca(n - 1, fmt(vals[n - 1]), cores.foreground, true)
          ) : null}
          {n ? (
            <SvgText
              x={L}
              y={H - 4}
              fill={cores["muted-foreground"]}
              fontSize={11}
              textAnchor="start"
            >
              {pontos[0].dia.slice(8, 10) + "/" + pontos[0].dia.slice(5, 7)}
            </SvgText>
          ) : null}
          {n > 1 ? (
            <SvgText
              x={W - R}
              y={H - 4}
              fill={cores["muted-foreground"]}
              fontSize={11}
              textAnchor="end"
            >
              {pontos[n - 1].dia.slice(8, 10) +
                "/" +
                pontos[n - 1].dia.slice(5, 7)}
            </SvgText>
          ) : null}
        </Svg>
        {/* os toques por cima do desenho, um por ponto */}
        {n > 1 ? (
          <View className="absolute inset-0">
            {pontos.map((p, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={p.rotulo}
                onPress={() => setSel(i)}
                className="absolute bottom-0 top-0 w-11"
                style={{ left: `${(X(i) / W) * 100}%`, marginLeft: -22 }}
              />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/* a barra de progresso (o .gbar do PWA): trilho cinza e o que já foi feito na cor do gráfico; completa, no verde de feito (success) */
/* sobreCapa: o trilho em branco translúcido, para a capa preta. Ao abrir e quando o valor muda, enche até o ponto (Movimento) */
/* marca: onde deveria estar hoje (o ritmo, como a linha do Strides), um traço fino que passa da barra em cima e embaixo */
export function Barra({
  pct,
  rotulo,
  cor = "grafico-1",
  sobreCapa,
  marca,
}: {
  pct: number;
  rotulo: string;
  cor?: Cor;
  sobreCapa?: boolean;
  marca?: number | null;
}) {
  const { cores } = useTema();
  const p = Math.max(0, Math.min(1, pct || 0));
  /* a parte cheia é uma faixa lisa na cor (Suave, sem degradê), com a largura em % do trilho. Antes, um desenho por dentro
     com a largura medida em pixels: no iPhone, ele ficava vazio ou curto (Gus, 01/11: a meta em 69% com a barra quase vazia) */
  const v = useAte(p);
  const largura = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(1, v.value)) * 100}%`,
  }));
  const barra = (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
      style={
        sobreCapa ? { backgroundColor: cores["capa-texto"] + "2e" } : undefined
      }
      className={cn(
        "h-2 overflow-hidden rounded-full",
        !sobreCapa && "bg-muted",
      )}
    >
      {/* completa, no verde de feito; até lá, na cor da barra */}
      <Animated.View
        style={[
          {
            height: "100%",
            borderRadius: 999,
            backgroundColor: p >= 1 ? cores.success : cores[cor],
          },
          largura,
        ]}
      />
    </View>
  );
  /* o traço do ritmo só quando diz algo: no começo da meta ele ficava colado na ponta e parecia a barra (Gus, 01/11) */
  if (marca == null || p >= 1 || marca < 0.02) return barra;
  const m = Math.max(0, Math.min(1, marca));
  return (
    <View className="justify-center">
      {barra}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: `${m * 100}%`,
          top: -3,
          bottom: -3,
          width: 2,
          marginLeft: -1,
          borderRadius: 1,
          backgroundColor: sobreCapa ? cores["capa-texto"] : cores.foreground,
        }}
      />
    </View>
  );
}

/* o traço de um anel, do alto no sentido do relógio: enche até o ponto ao abrir e quando o valor muda (o Anel, os anéis do Eu) */
export function ArcoQueEnche({
  c,
  r,
  pct,
  stroke,
  largura,
}: {
  c: number;
  r: number;
  pct: number;
  stroke: string;
  largura: number;
}) {
  const C = 2 * Math.PI * r;
  const v = useAte(pct);
  const traco = useAnimatedProps(() => ({
    strokeDashoffset: C * (1 - v.value),
  }));
  return (
    <CirculoAnimado
      cx={c}
      cy={c}
      r={r}
      fill="none"
      stroke={stroke}
      strokeWidth={largura}
      strokeLinecap="round"
      strokeDasharray={`${C.toFixed(2)} ${C.toFixed(2)}`}
      animatedProps={traco}
      transform={`rotate(-90 ${c} ${c})`}
    />
  );
}

/* o anel de um hábito (goalRingsHtml do PWA): o trilho fino e o que já foi feito; completo, no verde de feito. No meio, o emoji
   do hábito; embaixo, o valor curto ("1,3 de 2 L"). O traço enche até o ponto ao abrir e quando muda. sobreCapa: as cores da capa preta (o texto e o trilho em branco) */
export function Anel({
  pct,
  meio,
  rotulo,
  sobreCapa,
  tamanho = 64,
}: {
  pct: number;
  meio?: string;
  rotulo: string;
  sobreCapa?: boolean;
  tamanho?: number;
}) {
  const { cores } = useTema();
  const p = Math.max(0, Math.min(1, pct || 0)),
    R = 26,
    trilho = sobreCapa ? cores["capa-texto"] : cores.foreground,
    id = "a" + useId().replace(/:/g, ""),
    cheio = p >= 1 ? cores.success : `url(#${id})`;
  /* o anel que sobe (marcou uma do dia) dá um pulinho junto com o arco que enche */
  const pulo = useSharedValue(1);
  const antes = useRef(p);
  useEffect(() => {
    if (p > antes.current && nivelDaComemoracao() >= 2)
      pulo.value = withSequence(
        withTiming(1.1, { duration: MOV.rapido }),
        withSpring(1, MOV.pulo),
      );
    antes.current = p;
  }, [p, pulo]);
  const estiloPulo = useAnimatedStyle(() => ({
    transform: [{ scale: pulo.value }],
  }));
  return (
    <Animated.View style={estiloPulo}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={rotulo}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}
        style={{ width: tamanho, height: tamanho }}
        className="items-center justify-center"
      >
        <Svg
          width={tamanho}
          height={tamanho}
          viewBox="0 0 64 64"
          style={{ position: "absolute" }}
        >
          <Degrade id={id} cores={degradeDe(cores)} />
          <Circle
            cx={32}
            cy={32}
            r={R}
            fill="none"
            stroke={trilho}
            strokeOpacity={0.18}
            strokeWidth={5}
          />
          {p > 0 ? (
            <ArcoQueEnche c={32} r={R} pct={p} stroke={cheio} largura={5} />
          ) : null}
        </Svg>
        {meio ? <Texto className="text-titulo">{meio}</Texto> : null}
      </View>
    </Animated.View>
  );
}

/* a barra dividida (o "Para onde foi" do Extrato): cada parte no degradê da sua cor de gráfico, o "Outros" em cinza, e a legenda
   embaixo com o nome e o valor de cada uma. Até 5 partes (quem chama junta o resto em Outros). */
export function BarraDividida({
  partes,
  rotulo,
}: {
  partes: { nome: string; v: number; valor: string }[];
  rotulo: string;
}) {
  const { cores } = useTema();
  const id = "b" + useId().replace(/:/g, "");
  const tot = partes.reduce((s, p) => s + Math.max(0, p.v), 0);
  if (!(tot > 0)) return null;
  let x = 0;
  return (
    <View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${rotulo}: ${partes.map((p) => `${semEmojis(p.nome)} ${p.valor}`).join(", ")}`}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
        >
          {partes.map((p, i) => {
            const outros =
              p.nome === "Outros" &&
              i === partes.length - 1 &&
              partes.length > 1;
            const w = (Math.max(0, p.v) / tot) * 100,
              x0 = x;
            x += w;
            return outros ? (
              <Rect
                key={i}
                x={x0}
                width={Math.max(0, w - 0.6)}
                height={10}
                fill={cores.input}
              />
            ) : (
              <Fragment key={i}>
                <Degrade
                  id={`${id}${i}`}
                  cores={degradeDe(
                    cores,
                    `grafico-${Math.min(i, 4) + 1}` as Cor,
                  )}
                />
                <Rect
                  x={x0}
                  width={Math.max(0, w - 0.6)}
                  height={10}
                  fill={`url(#${id}${i})`}
                />
              </Fragment>
            );
          })}
        </Svg>
      </View>
      <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
        {partes.map((p, i) => (
          <View key={i} className="flex-row items-center gap-1.5">
            <View
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: corDaFatia(
                  cores,
                  Math.min(i, 4),
                  p.nome === "Outros" &&
                    i === partes.length - 1 &&
                    partes.length > 1,
                ),
              }}
            />
            <Texto
              estilo="detalhe"
              tom="suave"
            >{`${semEmojis(p.nome)} ${p.valor}`}</Texto>
          </View>
        ))}
      </View>
    </View>
  );
}
