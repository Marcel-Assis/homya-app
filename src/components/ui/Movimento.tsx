/* O movimento do app: sutil, curto e com propósito, como no iPhone. Cada animação diz algo (deu certo, abriu, mudou de valor),
   dura de 150 a 300 ms e nunca segura a pessoa: o toque vale na hora, a animação só acompanha.
   Quem pediu menos movimento no aparelho (iPhone: Acessibilidade › Movimento; Android: Remover animações) vê tudo parado:
   o Reanimated pula para o fim sozinho (ReduceMotion.System, o padrão), e o que não é Reanimated pergunta a useMenosMovimento. */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, type PressableProps } from 'react-native';
import { cssInterop } from 'nativewind';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

/* durações e molas de todo o app: mudar aqui muda em todas as telas */
export const MOV = {
  rapido: 150, // o aperto do toque, o ✓ que aparece
  normal: 220, // o aviso que sobe, as opções que abrem
  lento: 320, // a barra e o anel que enchem
  saida: Easing.out(Easing.cubic),
  /* mola sem quique visível, como a do iPhone ao soltar um botão */
  mola: { damping: 20, stiffness: 320, mass: 0.6 },
  /* um quique pequeno: o círculo de feito e o ícone da aba que abre */
  pulo: { damping: 11, stiffness: 340, mass: 0.6 },
} as const;

/* "reduzir movimento" do aparelho, e acompanha a troca com o app aberto */
export function useMenosMovimento() {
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

/* um valor de 0 a 1 que vai até o alvo com ease-out (a barra, o anel); começa do zero ao abrir a tela */
export function useAte(alvo: number, dur: number = MOV.lento) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withTiming(alvo, { duration: dur, easing: MOV.saida });
  }, [alvo, dur, v]);
  return v;
}

/* o aperto do toque: encolhe um pouco ao encostar e volta com mola ao soltar (o botão, o + do menu) */
export function useAperto(quanto = 0.97) {
  const e = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: e.value }] }));
  return {
    estilo,
    aoEncostar: () => {
      e.value = withTiming(quanto, { duration: MOV.rapido, easing: MOV.saida });
    },
    aoSoltar: () => {
      e.value = withSpring(1, MOV.mola);
    },
  };
}

/* um Pressable que aperta: o mesmo toque e a mesma classe, com a escala junto (o botão, o + do menu) */
const PressableAnimado = Animated.createAnimatedComponent(Pressable);
cssInterop(PressableAnimado, { className: 'style' });

export function Apertavel({ quanto, style, onPressIn, onPressOut, ...p }: PressableProps & { quanto?: number; className?: string }) {
  const a = useAperto(quanto);
  return (
    <PressableAnimado
      {...p}
      style={[style as object, a.estilo]}
      onPressIn={e => {
        a.aoEncostar();
        onPressIn?.(e);
      }}
      onPressOut={e => {
        a.aoSoltar();
        onPressOut?.(e);
      }}
    />
  );
}
