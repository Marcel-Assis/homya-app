/* Aviso curto no alto da tela, logo abaixo da barra de status, como os avisos do iPhone: "Excluída · Desfazer" (Gus 01/11:
   embaixo ele cobria o botão e o que a pessoa acabou de mudar). Desfazer no lugar de pedir confirmação.
   Desce um pouco ao aparecer e sobe ao sumir (Movimento). Arrastar para cima tira o aviso na hora, como no iPhone (Gus 01/11):
   o gesto é do react-native-gesture-handler (a raiz em app/_layout.tsx), que no iPhone ganha do toque do Desfazer quando o dedo
   anda; o sistema de toques do React Native perdia o arrasto para a rolagem da tela embaixo.
   Erro de campo nunca vem aqui: fica embaixo do campo (Campo). alt: uma segunda saída depois do Desfazer (flash alt do PWA),
   como "Só esta" ao excluir a tarefa que se repete. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeOutUp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MOV } from './Movimento';
import { Texto } from './Texto';

/* alt: uma segunda saída no lugar do Desfazer ("Somar", quando o item já está na lista), como o alt do flash do PWA */
type Opcoes = { desfazer?: () => void; alt?: [string, () => void] };
type Atual = { msg: string; desfazer?: () => void; alt?: [string, () => void]; n: number };
const Ctx = createContext<(msg: string, o?: Opcoes) => void>(() => {});

export function AvisoProvider({ children }: { children: ReactNode }) {
  const [atual, setAtual] = useState<Atual | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const mostrar = useCallback((msg: string, o?: Opcoes) => {
    setAtual(a => ({ msg, desfazer: o?.desfazer, alt: o?.alt, n: (a?.n ?? 0) + 1 }));
  }, []);
  const contar = useCallback((a: Atual) => {
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setAtual(null), a.desfazer || a.alt ? 6000 : 3500);
  }, []);
  useEffect(() => {
    if (atual) contar(atual);
  }, [atual, contar]);

  /* arrastar para cima: o aviso segue o dedo; soltou depois de 24 px (ou num gesto rápido para cima), some; senão volta ao
     lugar. Para baixo ele quase não sai do lugar. Só começa depois de 8 px na vertical (o toque no Desfazer continua valendo)
     e desiste se o dedo vai para o lado. Enquanto o dedo está no aviso, o tempo para de correr. */
  const y = useSharedValue(0);
  const n = atual?.n;
  useEffect(() => {
    y.value = 0;
  }, [n, y]);
  const tirar = useCallback(() => {
    if (t.current) clearTimeout(t.current);
    setAtual(null);
  }, []);
  const segurar = useCallback(() => {
    if (t.current) clearTimeout(t.current);
  }, []);
  const soltar = useCallback(() => {
    setAtual(a => {
      if (a) contar(a);
      return a;
    });
  }, [contar]);
  const arrasto = usePanGesture({
    activeOffsetY: [-8, 8],
    failOffsetX: [-24, 24],
    onActivate: () => {
      'worklet';
      scheduleOnRN(segurar);
    },
    onUpdate: e => {
      'worklet';
      y.value = e.translationY < 0 ? e.translationY : e.translationY * 0.15;
    },
    onDeactivate: e => {
      'worklet';
      if (e.translationY < -24 || e.velocityY < -500) {
        y.value = withTiming(-160, { duration: MOV.rapido });
        scheduleOnRN(tirar);
      } else {
        y.value = withTiming(0, { duration: MOV.rapido });
        scheduleOnRN(soltar);
      }
    },
  });
  const segue = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Ctx.Provider value={mostrar}>
      {children}
      {atual ? (
        <Animated.View
          entering={FadeInDown.duration(MOV.normal).easing(MOV.saida)}
          exiting={FadeOutUp.duration(MOV.rapido)}
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 8 }}>
          <GestureDetector gesture={arrasto}>
            <Animated.View style={segue}>
              <View
                accessibilityLiveRegion="polite"
                accessibilityRole="alert"
                accessibilityHint="Arraste para cima para tirar o aviso"
                accessibilityActions={[{ name: 'escape', label: 'Tirar o aviso' }]}
                onAccessibilityAction={e => {
                  if (e.nativeEvent.actionName === 'escape') tirar();
                }}
                className="flex-row items-center gap-3 rounded-[20px] bg-foreground px-4 py-3 shadow-lg">
                <Texto estilo="detalhe" className="flex-1 text-background">
                  {atual.msg}
                </Texto>
                {atual.desfazer ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      atual.desfazer?.();
                      setAtual(null);
                    }}
                    className="min-h-toque justify-center px-2">
                    <Texto estilo="botao" className="text-background underline">
                      Desfazer
                    </Texto>
                  </Pressable>
                ) : null}
                {atual.alt ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      atual.alt?.[1]();
                      setAtual(null);
                    }}
                    className="min-h-toque justify-center px-2">
                    <Texto estilo="botao" className="text-background underline">
                      {atual.alt[0]}
                    </Texto>
                  </Pressable>
                ) : null}
              </View>
            </Animated.View>
          </GestureDetector>
        </Animated.View>
      ) : null}
    </Ctx.Provider>
  );
}

export const useAviso = () => useContext(Ctx);
