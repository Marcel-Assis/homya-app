/* Aviso curto embaixo da tela, acima do menu, como no WhatsApp: "Excluída · Desfazer". Desfazer no lugar de pedir confirmação.
   Sobe um pouco ao aparecer e desce ao sumir (Movimento).
   Erro de campo nunca vem aqui: fica embaixo do campo (Campo). alt: uma segunda saída depois do Desfazer (flash alt do PWA),
   como "Só esta" ao excluir a tarefa que se repete. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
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
  useEffect(() => {
    if (!atual) return;
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setAtual(null), atual.desfazer || atual.alt ? 6000 : 3500);
  }, [atual]);

  return (
    <Ctx.Provider value={mostrar}>
      {children}
      {atual ? (
        <Animated.View
          entering={FadeInDown.duration(MOV.normal).easing(MOV.saida)}
          exiting={FadeOutDown.duration(MOV.rapido)}
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 72 }}>
          <View accessibilityLiveRegion="polite" accessibilityRole="alert" className="flex-row items-center gap-3 rounded-md bg-foreground px-4 py-3">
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
      ) : null}
    </Ctx.Provider>
  );
}

export const useAviso = () => useContext(Ctx);
