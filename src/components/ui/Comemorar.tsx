/* O retorno de concluir (Gus 02/11: "conclusões com retorno visual, para a pessoa sentir vontade de concluir mais"):
   - o círculo de feito estoura: um anel que se abre e some, e faíscas curtas em volta (Estouro), com uma vibração leve;
   - fechar o dia (a última do "Para hoje") ganha a comemoração inteira: confetes lisos caindo e o cartão "Dia fechado" no meio,
     com a vibração de sucesso (useComemorar).
   Tudo em cor lisa da família da paleta (sem degradê), curto (até 1,6 s), sem segurar o toque (pointerEvents none) e parado
   com "reduzir movimento" ligado (o Reanimated pula para o fim). Na web, a vibração só existe no Android (navigator.vibrate). */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Check } from "lucide-react-native";

import { useTema } from "@/tema/TemaProvider";
import type { Cor } from "@/tema/tokens";
import { Icone } from "./Icone";
import { MOV, useMenosMovimento } from "./Movimento";
import { Texto } from "./Texto";

/* quanto o app comemora, para escolher entre as opções (só no protótipo): 1 o estouro do círculo, 2 também o anel do dia,
   3 também o dia fechado. Some quando o Gus escolher. */
export const nivelDaComemoracao = (): number => {
  try {
    const v = Number(globalThis.localStorage?.getItem("homya-comemorar"));
    return v >= 0 && v <= 3 ? v || 3 : 3;
  } catch {
    return 3;
  }
};

/* a vibração: leve ao marcar, de sucesso ao fechar o dia */
export function vibrar(tipo: "leve" | "sucesso" = "leve") {
  if (Platform.OS === "web") {
    try {
      (globalThis.navigator as Navigator | undefined)?.vibrate?.(
        tipo === "leve" ? 12 : [14, 60, 22],
      );
    } catch {}
    return;
  }
  (tipo === "leve"
    ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  ).catch(() => {});
}

/* --- o estouro do círculo --- */
const FAISCAS = 8;
const DUR_ESTOURO = 460;

function Faisca({
  i,
  t,
  cor,
}: {
  i: number;
  t: SharedValue<number>;
  cor: string;
}) {
  const ang = (i / FAISCAS) * Math.PI * 2 - Math.PI / 2;
  const estilo = useAnimatedStyle(() => {
    const d = 13 + t.value * 11;
    return {
      opacity: t.value <= 0 || t.value >= 1 ? 0 : 1 - t.value * t.value,
      transform: [
        { translateX: Math.cos(ang) * d },
        { translateY: Math.sin(ang) * d },
        { rotate: `${ang + Math.PI / 2}rad` },
        { scaleY: 1 - t.value * 0.5 },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[st.faisca, { backgroundColor: cor }, estilo]}
    />
  );
}

/* fica atrás do círculo de 24 px, no centro da área de 44 px; vez muda, estoura de novo */
export function Estouro({ vez, cor }: { vez: number; cor?: Cor }) {
  const { cores } = useTema();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!vez) return;
    t.value = 0;
    t.value = withTiming(1, {
      duration: DUR_ESTOURO,
      easing: Easing.out(Easing.quad),
    });
  }, [vez, t]);
  const anel = useAnimatedStyle(() => ({
    opacity: t.value <= 0 || t.value >= 1 ? 0 : 0.55 * (1 - t.value),
    transform: [{ scale: 1 + t.value * 0.95 }],
  }));
  const base = cores[cor ?? "primary"];
  const outras = [base, cores["grafico-2"], base, cores["grafico-3"]];
  return (
    <View pointerEvents="none" style={st.estouro}>
      <Animated.View style={[st.anel, { borderColor: base }, anel]} />
      {Array.from({ length: FAISCAS }, (_, i) => (
        <Faisca key={i} i={i} t={t} cor={outras[i % outras.length]} />
      ))}
    </View>
  );
}

/* --- o dia fechado --- */
type Confete = {
  x: number;
  atraso: number;
  queda: number;
  giro: number;
  w: number;
  h: number;
  cor: number;
  desvio: number;
};
const CONFETES = 28;
const DUR_DIA = 1700;

function PecaDeConfete({
  c,
  t,
  altura,
  cor,
}: {
  c: Confete;
  t: SharedValue<number>;
  altura: number;
  cor: string;
}) {
  const estilo = useAnimatedStyle(() => {
    const p = Math.max(
      0,
      Math.min(1, (t.value * DUR_DIA - c.atraso) / c.queda),
    );
    return {
      opacity: p <= 0 || p >= 1 ? 0 : p > 0.75 ? (1 - p) * 4 : 1,
      transform: [
        { translateX: c.desvio * Math.sin(p * Math.PI * 2) },
        { translateY: -40 + p * (altura * 0.7) },
        { rotate: `${c.giro * p}deg` },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        st.confete,
        { left: c.x, width: c.w, height: c.h, backgroundColor: cor },
        estilo,
      ]}
    />
  );
}

function DiaFechado({ vez, aoFim }: { vez: number; aoFim: () => void }) {
  const { cores } = useTema();
  const { width, height } = useWindowDimensions();
  const menos = useMenosMovimento();
  const t = useSharedValue(0);
  const cartao = useSharedValue(0);
  const pecas = useMemo<Confete[]>(
    () =>
      Array.from({ length: CONFETES }, (_, i) => ({
        x: ((i + Math.random() * 0.8) / CONFETES) * width,
        atraso: Math.random() * 260,
        queda: 900 + Math.random() * 450,
        giro: (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360),
        w: 6 + Math.round(Math.random() * 3),
        h: 9 + Math.round(Math.random() * 6),
        cor: i % 4,
        desvio: 6 + Math.random() * 14,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vez, width],
  );
  useEffect(() => {
    t.value = 0;
    t.value = withTiming(1, { duration: DUR_DIA, easing: Easing.linear });
    cartao.value = 0;
    cartao.value = withSequence(
      withSpring(1, MOV.pulo),
      withDelay(900, withTiming(0, { duration: MOV.normal })),
    );
    const fim = setTimeout(aoFim, DUR_DIA + 120);
    return () => clearTimeout(fim);
  }, [vez, t, cartao, aoFim]);
  const estiloCartao = useAnimatedStyle(() => ({
    opacity: Math.min(1, cartao.value * 1.4),
    transform: [{ scale: 0.82 + cartao.value * 0.18 }],
  }));
  const paleta = [
    cores.primary,
    cores["grafico-2"],
    cores["grafico-3"],
    cores["grafico-4"],
  ];
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityLiveRegion="polite"
    >
      {menos
        ? null
        : pecas.map((c, i) => (
            <PecaDeConfete
              key={`${vez}-${i}`}
              c={c}
              t={t}
              altura={height}
              cor={paleta[c.cor]}
            />
          ))}
      <View style={st.meio}>
        <Animated.View style={estiloCartao}>
          <View className="min-w-[220px] items-center gap-2 rounded-3xl border border-border bg-card px-8 py-6 shadow-lg">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-success">
              <Icone icone={Check} tamanho={30} cor="primary-foreground" />
            </View>
            <Texto estilo="titulo">Dia fechado</Texto>
            <Texto estilo="detalhe" tom="suave">
              Você fez tudo o que era para hoje
            </Texto>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const Ctx = createContext<() => void>(() => {});

/* a camada da comemoração, por cima de todo o app (fica em app/_layout.tsx, junto do aviso) */
export function ComemorarProvider({ children }: { children: ReactNode }) {
  const [vez, setVez] = useState(0);
  const n = useRef(0);
  const comemorar = useCallback(() => {
    vibrar("sucesso");
    setVez(++n.current);
  }, []);
  const fim = useCallback(() => setVez(0), []);
  return (
    <Ctx.Provider value={comemorar}>
      {children}
      {vez ? <DiaFechado vez={vez} aoFim={fim} /> : null}
    </Ctx.Provider>
  );
}

/* comemorar o dia fechado (a última do "Para hoje") */
export const useComemorar = () => useContext(Ctx);

const st = StyleSheet.create({
  estouro: {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  anel: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  faisca: { position: "absolute", width: 3, height: 7, borderRadius: 2 },
  confete: { position: "absolute", top: 0, borderRadius: 2 },
  meio: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
