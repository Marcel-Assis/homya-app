/* As 6 paletas do Homya: um círculo por cor, com o nome embaixo; a escolhida tem o ✓ (cor nunca é a única pista). */
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { PALETAS } from '@/tema/tokens';
import { Texto } from './ui/Texto';

export function EscolherPaleta() {
  const { paleta, setPaleta, modo, cores } = useTema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Cor do app" className="flex-row flex-wrap justify-between gap-y-3 px-3 py-4">
      {PALETAS.map(p => {
        const sel = p.id === paleta;
        const cor = p[modo];
        return (
          <Pressable
            key={p.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={p.nome}
            onPress={() => setPaleta(p.id)}
            className="w-[30%] items-center gap-1 sm:w-[15%]">
            <View className={cn('h-11 w-11 items-center justify-center rounded-full border-2', sel ? 'border-foreground' : 'border-transparent')}>
              <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: cor }}>
                {sel ? <Check color={cores['primary-foreground']} size={18} strokeWidth={3} /> : null}
              </View>
            </View>
            <Texto estilo="detalhe" tom={sel ? 'normal' : 'suave'} className={cn('text-center', sel && 'font-semibold')} numberOfLines={1}>
              {p.nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
