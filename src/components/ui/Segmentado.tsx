/* Escolher entre 2 e 4 opções, lado a lado (o controle segmentado do iPhone, em pílula; a escolhida na cor do botão principal). Mais que isso: uma linha que abre uma página.
   A pílula escolhida desliza até a opção tocada, como no iPhone. */
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { MOV } from './Movimento';
import { Texto } from './Texto';

export function Segmentado<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
}: {
  opcoes: [T, string][];
  valor: T;
  aoMudar: (v: T) => void;
  rotulo: string;
}) {
  const { cores } = useTema();
  const [largura, setLargura] = useState(0);
  const i = Math.max(0, opcoes.findIndex(o => o[0] === valor));
  const cada = largura / (opcoes.length || 1);
  const x = useSharedValue(0);
  const medido = useRef(false);
  useEffect(() => {
    if (!cada) return;
    /* na primeira medida, já no lugar; depois, desliza */
    x.value = medido.current ? withSpring(i * cada, MOV.mola) : i * cada;
    medido.current = true;
  }, [i, cada, x, medido]);
  const pilula = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} className="flex-row rounded-full border border-border bg-muted p-1">
      <View pointerEvents="none" className="absolute bottom-1 left-1 right-1 top-1" onLayout={e => setLargura(e.nativeEvent.layout.width)}>
        {cada ? <Animated.View style={[{ width: cada, height: '100%', borderRadius: 999, backgroundColor: cores.foreground }, pilula]} /> : null}
      </View>
      {opcoes.map(([v, nome]) => {
        const sel = v === valor;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            onPress={() => aoMudar(v)}
            className={cn('min-h-[40px] flex-1 items-center justify-center rounded-full px-2', sel && !cada && 'bg-foreground')}>
            <Texto estilo="detalhe" className={cn(sel && 'font-semi text-background')}>
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
