/* Aviso curto embaixo da tela, acima do menu, como no WhatsApp: "Excluída · Desfazer". Desfazer no lugar de pedir confirmação.
   Erro de campo nunca vem aqui: fica embaixo do campo (Campo). */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Texto } from './Texto';

type Opcoes = { desfazer?: () => void };
type Atual = { msg: string; desfazer?: () => void; n: number };
const Ctx = createContext<(msg: string, o?: Opcoes) => void>(() => {});

export function AvisoProvider({ children }: { children: ReactNode }) {
  const [atual, setAtual] = useState<Atual | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const mostrar = useCallback((msg: string, o?: Opcoes) => {
    setAtual(a => ({ msg, desfazer: o?.desfazer, n: (a?.n ?? 0) + 1 }));
  }, []);
  useEffect(() => {
    if (!atual) return;
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setAtual(null), atual.desfazer ? 6000 : 3500);
  }, [atual]);

  return (
    <Ctx.Provider value={mostrar}>
      {children}
      {atual ? (
        <View pointerEvents="box-none" className="absolute left-4 right-4" style={{ bottom: insets.bottom + 72 }}>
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
          </View>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

export const useAviso = () => useContext(Ctx);
