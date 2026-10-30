/* O movimento do app: sutil, curto e com propósito, como no iPhone. Cada animação diz algo (deu certo, abriu, mudou de valor),
   dura de 150 a 300 ms e nunca segura a pessoa: o toque vale na hora, a animação só acompanha.
   Quem pediu menos movimento no aparelho (iPhone: Acessibilidade › Movimento; Android: Remover animações) vê tudo parado:
   o Reanimated pula para o fim sozinho (ReduceMotion.System, o padrão), e o que não é Reanimated pergunta a useMenosMovimento. */
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { cssInterop } from 'nativewind';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { ChevronDown, ChevronRight } from 'lucide-react-native';

import { Icone } from './Icone';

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

/* um Pressable que aperta: o mesmo toque e a mesma classe, com a escala junto (o botão, o + do menu).
   No iPhone e no Android, o NativeWind junta a classe e o style num objeto só; com o estilo animado dentro, o Reanimated
   jogava o objeto inteiro fora e o botão ficava sem forma (sem borda redonda, altura e espaço; o 1º build do TestFlight).
   Por isso a classe vira um style à parte (classeEstilo) e chega ao Pressable animado numa lista, separada da escala. */
const PressableAnimado = Animated.createAnimatedComponent(Pressable);
type PropsDoAperto = PressableProps & { classeEstilo?: StyleProp<ViewStyle> };
const PressableComClasse = cssInterop(
  ({ classeEstilo, style, ...p }: PropsDoAperto) => <PressableAnimado {...p} style={[classeEstilo, style as StyleProp<ViewStyle>]} />,
  { className: 'classeEstilo' },
);

export function Apertavel({ quanto, style, onPressIn, onPressOut, ...p }: PressableProps & { quanto?: number; className?: string }) {
  const a = useAperto(quanto);
  return (
    <PressableComClasse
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

/* trocar o que a seção mostra (Lista · Dia · Mês, Seu · Da casa · Tudo, o mês ao lado): o conteúdo novo entra num fade curto,
   como a troca de aba (Gus 22/10). Muda a chave, o bloco se refaz; o que fica acima (as abas, o filtro) não pisca. */
export function Troca({ chave, children }: { chave: string | number; children: ReactNode }) {
  return (
    <Animated.View key={chave} entering={FadeIn.duration(MOV.normal)}>
      {children}
    </Animated.View>
  );
}

/* o que abre na própria linha (Ver mais, as feitas hoje, as pagas): entra num fade curto */
export function Abre({ children }: { children: ReactNode }) {
  return <Animated.View entering={FadeIn.duration(MOV.normal)}>{children}</Animated.View>;
}

/* as linhas que aparecem ao abrir, dentro de um Grupo: cada uma entra num fade, e o Grupo continua pondo a linha fina entre elas */
export const abrindo = (els: ReactElement[]) => els.map((el, i) => <Abre key={el.key ?? i}>{el}</Abre>);

/* a seta de uma linha que abre: › gira para baixo (ou ⌄ vira para cima, com baixo) quando abre */
export function SetaQueGira({ aberta, baixo, tamanho = 18 }: { aberta: boolean; baixo?: boolean; tamanho?: number }) {
  const fim = baixo ? 180 : 90;
  const giro = useSharedValue(aberta ? fim : 0);
  useEffect(() => {
    giro.value = withTiming(aberta ? fim : 0, { duration: MOV.normal, easing: MOV.saida });
  }, [aberta, fim, giro]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value}deg` }] }));
  return (
    <Animated.View style={estilo}>
      <Icone icone={baixo ? ChevronDown : ChevronRight} cor="muted-foreground" tamanho={tamanho} />
    </Animated.View>
  );
}
