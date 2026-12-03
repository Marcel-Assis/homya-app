/* A forma da IA no Homya 2 (Gus, 03/12): uma esfera de vidro escuro com reflexos de prata que reage discretamente ao estado.
   Disponível: movimento suave e constante. Escutando: um anel que se abre, como quem ouve. Processando: o movimento de dentro
   acelera e a iridescência acende. Respondendo: pulsa no ritmo da resposta.
   Feita com camadas de SVG que giram (sem 3D nem imagem pesada), leve em qualquer aparelho. Com "reduzir movimento" ligado, fica
   parada e o estado vai só no nome lido pelo leitor de tela. */
import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { useMenosMovimento } from '@/components/ui';
import { ORBE_H2 as O } from '@/tema/h2';

export type EstadoOrbe = 'disponivel' | 'escutando' | 'processando' | 'respondendo';
export const NOME_DO_ESTADO: Record<EstadoOrbe, string> = {
  disponivel: 'Disponível',
  escutando: 'Escutando',
  processando: 'Processando',
  respondendo: 'Respondendo',
};

/* o ritmo de cada estado: as voltas das duas camadas (ms), o respiro (escala e período) e o quanto a iridescência acende */
const RITMO: Record<EstadoOrbe, { volta: number; contra: number; respiro: number; periodo: number; iris: number }> = {
  disponivel: { volta: 36000, contra: 52000, respiro: 1.025, periodo: 4200, iris: 0.16 },
  escutando: { volta: 24000, contra: 30000, respiro: 1.04, periodo: 1800, iris: 0.28 },
  processando: { volta: 5200, contra: 7400, respiro: 1.02, periodo: 1400, iris: 0.6 },
  respondendo: { volta: 14000, contra: 18000, respiro: 1.07, periodo: 1100, iris: 0.45 },
};

/* o metal líquido: fitas curvas, finas nas pontas e largas no meio, como seda girando dentro do vidro. Cada uma: a onda
   (o quanto a curva sobe e desce, em raios), a grossura (em raios), o ângulo, se é escura e o quanto sai do centro */
const FITAS: [number, number, number, boolean, number][] = [
  [0.8, 0.3, 0, false, -0.35],
  [-0.6, 0.22, 48, false, 0.25],
  [0.9, 0.4, 96, true, -0.1],
  [0.5, 0.16, 140, false, 0.45],
  [-0.8, 0.12, 205, false, -0.5],
  [0.7, 0.3, 262, true, 0.3],
  [-0.4, 0.18, 300, false, 0.05],
];
/* uma fita de lado a lado da esfera: a borda de cima é uma curva em S, a de baixo a mesma curva descida no meio */
const fita = (c: number, R: number, onda: number, g: number, dy: number) => {
  const p = (x: number, y: number) => `${(c + R * x).toFixed(1)} ${(c + R * (y + dy)).toFixed(1)}`;
  return `M ${p(-1.1, 0)} C ${p(-0.4, -onda)} ${p(0.4, onda)} ${p(1.1, 0)} C ${p(0.4, onda + g)} ${p(-0.4, -onda + g)} ${p(-1.1, 0)} Z`;
};

const giro = (dur: number, sentido: 1 | -1) => withRepeat(withTiming(360 * sentido, { duration: dur, easing: Easing.linear }), -1, false);

export function Orbe({ estado = 'disponivel', tamanho = 160 }: { estado?: EstadoOrbe; tamanho?: number }) {
  const menos = useMenosMovimento();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = RITMO[estado];
  const a = useSharedValue(0),
    b = useSharedValue(0),
    esc = useSharedValue(1),
    iris = useSharedValue(r.iris),
    anel = useSharedValue(0);

  useEffect(() => {
    iris.value = withTiming(r.iris, { duration: 600 });
    if (menos) {
      [a, b, esc, anel].forEach(v => cancelAnimation(v));
      esc.value = 1;
      anel.value = 0;
      return;
    }
    a.value = a.value % 360;
    b.value = b.value % 360;
    a.value = giro(r.volta, 1);
    b.value = giro(r.contra, -1);
    const meio = r.periodo / 2,
      ease = Easing.inOut(Easing.sin);
    esc.value = withRepeat(withSequence(withTiming(r.respiro, { duration: meio, easing: ease }), withTiming(1, { duration: meio, easing: ease })), -1, false);
    anel.value = 0;
    if (estado === 'escutando') anel.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) }), -1, false);
  }, [estado, menos, r, a, b, esc, iris, anel]);

  const sCorpo = useAnimatedStyle(() => ({ transform: [{ scale: esc.value }] }));
  const sA = useAnimatedStyle(() => ({ transform: [{ rotate: `${a.value}deg` }] }));
  const sB = useAnimatedStyle(() => ({ transform: [{ rotate: `${b.value}deg` }], opacity: iris.value }));
  const sAnel = useAnimatedStyle(() => ({ transform: [{ scale: 0.82 + anel.value * 0.34 }], opacity: anel.value ? 0.5 * (1 - anel.value) : 0 }));

  const S = tamanho,
    c = S / 2,
    R = S * 0.36;
  const camada = { position: 'absolute' as const, left: 0, top: 0, width: S, height: S };
  const corte = (
    <ClipPath id={`c${id}`}>
      <Circle cx={c} cy={c} r={R} />
    </ClipPath>
  );

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Sua IA: ${NOME_DO_ESTADO[estado].toLowerCase()}`} style={{ width: S, height: S }}>
      {/* o halo: a luz que a esfera solta no fundo */}
      <Svg width={S} height={S} style={camada}>
        <Defs>
          <RadialGradient id={`h${id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0.7" stopColor={O.borda} stopOpacity={0.14} />
            <Stop offset="1" stopColor={O.borda} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={c} cy={c} r={c} fill={`url(#h${id})`} />
      </Svg>
      {/* o anel de quem escuta */}
      <Animated.View style={[camada, sAnel]} pointerEvents="none">
        <Svg width={S} height={S}>
          <Circle cx={c} cy={c} r={R + 2} stroke={O.borda} strokeWidth={1} fill="none" />
        </Svg>
      </Animated.View>
      <Animated.View style={[camada, sCorpo]}>
        {/* o corpo de vidro: escuro no meio e claro na borda, como o vidro contra a luz */}
        <Svg width={S} height={S} style={camada}>
          <Defs>
            <RadialGradient id={`v${id}`} cx="50%" cy="56%" r="50%">
              <Stop offset="0" stopColor={O.nucleo} stopOpacity={1} />
              <Stop offset="0.8" stopColor={O.corpo} stopOpacity={1} />
              <Stop offset="0.97" stopColor={O.nevoa} stopOpacity={0.55} />
              <Stop offset="1" stopColor={O.borda} stopOpacity={0.8} />
            </RadialGradient>
          </Defs>
          <Circle cx={c} cy={c} r={R} fill={`url(#v${id})`} />
        </Svg>
        {/* o metal líquido de dentro: faixas claras e escuras de bordas macias, que giram devagar */}
        <Animated.View style={[camada, sA]}>
          <Svg width={S} height={S}>
            <Defs>
              {corte}
              <LinearGradient id={`p${id}`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={O.borda} stopOpacity={0} />
                <Stop offset="0.45" stopColor={O.brilho} stopOpacity={0.6} />
                <Stop offset="0.7" stopColor={O.borda} stopOpacity={0.3} />
                <Stop offset="1" stopColor={O.borda} stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id={`e${id}`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={O.nucleo} stopOpacity={0} />
                <Stop offset="0.5" stopColor={O.nucleo} stopOpacity={0.9} />
                <Stop offset="1" stopColor={O.nucleo} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <G clipPath={`url(#c${id})`}>
              {FITAS.map(([onda, grossura, ang, escura, dy], k) => (
                <Path key={k} d={fita(c, R, onda, grossura, dy)} fill={`url(#${escura ? 'e' : 'p'}${id})`} transform={`rotate(${ang} ${c} ${c})`} />
              ))}
            </G>
          </Svg>
        </Animated.View>
        {/* a iridescência, no sentido contrário: quase apagada parada, acende quando a IA trabalha */}
        <Animated.View style={[camada, sB]}>
          <Svg width={S} height={S}>
            <Defs>
              {corte}
              {O.iris.map((cor, k) => (
                <RadialGradient key={cor} id={`i${k}${id}`} cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={cor} stopOpacity={0.9} />
                  <Stop offset="1" stopColor={cor} stopOpacity={0} />
                </RadialGradient>
              ))}
            </Defs>
            <G clipPath={`url(#c${id})`}>
              {O.iris.map((cor, k) => (
                <Ellipse key={cor} cx={c + R * 0.5 * Math.cos(k * 2.1)} cy={c + R * 0.5 * Math.sin(k * 2.1)} rx={R * 0.75} ry={R * 0.2} fill={`url(#i${k}${id})`} transform={`rotate(${30 + k * 60} ${c + R * 0.5 * Math.cos(k * 2.1)} ${c + R * 0.5 * Math.sin(k * 2.1)})`} />
              ))}
            </G>
          </Svg>
        </Animated.View>
        {/* o reflexo de cima, um eco embaixo e a borda fina de prata: o que faz parecer vidro */}
        <Svg width={S} height={S} style={camada}>
          <Defs>
            <RadialGradient id={`r${id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={O.brilho} stopOpacity={0.85} />
              <Stop offset="1" stopColor={O.brilho} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={c - R * 0.3} cy={c - R * 0.52} rx={R * 0.36} ry={R * 0.14} fill={`url(#r${id})`} transform={`rotate(-24 ${c - R * 0.3} ${c - R * 0.52})`} />
          <Ellipse cx={c + R * 0.28} cy={c + R * 0.62} rx={R * 0.3} ry={R * 0.08} fill={`url(#r${id})`} opacity={0.35} transform={`rotate(-20 ${c + R * 0.28} ${c + R * 0.62})`} />
          <Circle cx={c} cy={c} r={R - 0.5} stroke={O.borda} strokeOpacity={0.5} strokeWidth={1} fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}
