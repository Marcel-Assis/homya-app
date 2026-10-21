/* A borda do avatar (css/bordas.css do PWA, redesenhada em SVG): um anel da mesma grossura em todas, com as cores de cada uma.
   As que giram (anel, aurora, Estreia…) dão uma volta devagar (8 s ou mais, gosto do Marcel); o halo que respira, o ponto em
   órbita e o enfeite (🍃, ❄️, 👑) aparecem só no avatar grande. Quem pediu menos movimento no aparelho vê tudo parado.
   As cores são arte da borda, iguais nos dois temas (a exceção da regra das cores, como no PWA). */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { Texto } from '@/components/ui/Texto';
import { ARTE, type Arte } from './arte';

const GIRAM = new Set(['ring', 'orgulho', 'aurora', 'duo', 'wave', 'shine', 'blob']);

function useMenosMovimento() {
  const [m, setM] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setM)
      .catch(() => {});
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setM);
    return () => s.remove();
  }, []);
  return m;
}

/* uma volta a cada s segundos (ou o vai e vem do halo) */
function useGiro(ativo: boolean, s: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ativo) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: s * 1000, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [ativo, s, v]);
  return v;
}

/* as paradas do degradê: "transparent" vira a cor vizinha apagada (a cauda do cometa) */
function paradas(c: string[]) {
  const n = Math.max(1, c.length - 1);
  return c.map((cor, i) => {
    const viz = cor === 'transparent' ? c.find(x => x !== 'transparent') || '#ffffff' : cor;
    const hex = viz.length === 9 ? viz.slice(0, 7) : viz;
    const op = cor === 'transparent' ? 0 : viz.length === 9 ? parseInt(viz.slice(7), 16) / 255 : 1;
    return { off: i / n, cor: hex, op };
  });
}

/* arte: o desenho pronto, sem número (as bordas da casa, bordas/casa.ts) */
export function ComBorda({ k, arte, tamanho, children, parado }: { k?: number | null; arte?: Arte | null; tamanho: number; children: ReactNode; parado?: boolean }) {
  const id = useId().replace(/:/g, '');
  const menos = useMenosMovimento();
  const A = arte ?? (k ? ARTE[k] : undefined);
  const grande = tamanho >= 56;
  const mexe = !!A && !parado && !menos;
  const giro = useGiro(mexe && GIRAM.has(A?.t ?? ''), A?.s || 9);
  const orb = useGiro(mexe && A?.t === 'orbit' && grande, 6);
  const pulso = useGiro(mexe && (A?.t === 'pulse' || A?.t === 'glow' || A?.t === 'aurora') && grande, 3);
  if (!A) return <>{children}</>;
  const bw = grande ? 5 : tamanho >= 36 ? 3 : 2,
    vao = 2,
    extra = grande ? 10 : 0,
    S = tamanho + 2 * (vao + bw + extra),
    c = S / 2,
    r = tamanho / 2 + vao + bw / 2;
  const P = paradas(A.c);
  const halo = A.h || A.c.find(x => x !== 'transparent') || '#ffffff';
  const rot = giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rotOrb = orb.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const resp = pulso.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 0.6, 0.25] });
  return (
    <View style={{ width: S, height: S, margin: -(vao + bw + extra) }} className="items-center justify-center">
      {/* o halo atrás (fogueira, pulso, aurora) */}
      {grande && (A.t === 'glow' || A.t === 'pulse' || A.t === 'aurora') ? (
        <Animated.View style={{ position: 'absolute', width: S, height: S, opacity: mexe ? resp : 0.35 }}>
          <Svg width={S} height={S}>
            <Circle cx={c} cy={c} r={r + bw} fill="none" stroke={halo.slice(0, 7)} strokeWidth={extra} strokeOpacity={0.45} />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View style={{ position: 'absolute', width: S, height: S, transform: [{ rotate: GIRAM.has(A.t) && mexe ? rot : '0deg' }] }}>
        <Svg width={S} height={S}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              {P.map((p, i) => (
                <Stop key={i} offset={p.off} stopColor={p.cor} stopOpacity={p.op} />
              ))}
            </LinearGradient>
          </Defs>
          <Circle cx={c} cy={c} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={bw} />
        </Svg>
      </Animated.View>
      {/* o ponto em órbita (Elétron, Órbita, Satélite) */}
      {grande && A.t === 'orbit' ? (
        <Animated.View style={{ position: 'absolute', width: S, height: S, transform: [{ rotate: mexe ? rotOrb : '30deg' }] }}>
          <View style={{ position: 'absolute', left: c - 4, top: c - r - bw - 6, width: 8, height: 8, borderRadius: 4, backgroundColor: halo.slice(0, 7) }} />
        </Animated.View>
      ) : null}
      {children}
      {/* o enfeite, no canto de cima */}
      {grande && A.e ? (
        <Texto className="absolute right-0 top-0 text-rotulo" accessibilityElementsHidden importantForAccessibility="no">
          {A.e}
        </Texto>
      ) : null}
    </View>
  );
}
