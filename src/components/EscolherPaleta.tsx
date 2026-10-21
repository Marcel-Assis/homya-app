/* As 6 paletas da marca: um quadrado de cantos pequenos por paleta (como o símbolo), metade com a cor do claro e
   metade com a do escuro, e o nome embaixo. A escolhida ganha a borda e o nome em negrito (cor nunca é a única pista). */
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { PALETAS } from '@/tema/tokens';
import { Texto } from './ui/Texto';

export function EscolherPaleta() {
  const { paleta, setPaleta } = useTema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Cor do app" className="flex-row flex-wrap justify-between gap-y-4 px-3 py-4">
      {PALETAS.map(p => {
        const sel = p.id === paleta;
        return (
          <Pressable
            key={p.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={p.nome}
            onPress={() => setPaleta(p.id)}
            className="w-[30%] items-center gap-1.5 sm:w-[15%]">
            <View className={cn('rounded-md border-2 p-[3px]', sel ? 'border-foreground' : 'border-transparent')}>
              <View className="h-11 w-11 flex-row overflow-hidden rounded-sm border border-border">
                <View className="flex-1" style={{ backgroundColor: p.claro }} />
                <View className="flex-1" style={{ backgroundColor: p.escuro }} />
              </View>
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
