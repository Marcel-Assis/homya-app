/* A cor de destaque (Gus 01/11): um círculo por cor, no tom do tema aberto, com o nome embaixo. A escolhida ganha o anel
   e o nome em negrito (cor nunca é a única pista). */
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { PALETAS } from '@/tema/tokens';
import { Texto } from './ui/Texto';

export function EscolherPaleta() {
  const { paleta, setPaleta, modo } = useTema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Cor de destaque" className="flex-row flex-wrap px-2 py-3">
      {PALETAS.map(p => {
        const sel = p.id === paleta;
        return (
          <Pressable
            key={p.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={p.nome}
            onPress={() => setPaleta(p.id)}
            className="w-1/3 items-center gap-1.5 py-1">
            <View className={cn('rounded-full border-2 p-[3px]', sel ? 'border-foreground' : 'border-transparent')}>
              <View className="h-11 w-11 rounded-full" style={{ backgroundColor: p[modo] }} />
            </View>
            <Texto estilo="detalhe" tom={sel ? 'normal' : 'suave'} className={cn('text-center', sel && 'font-semi')} numberOfLines={1}>
              {p.nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
