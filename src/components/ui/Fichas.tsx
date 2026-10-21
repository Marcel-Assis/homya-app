/* Fichas de um toque, em pílula (as sugestões, os dias da semana, o que pesou): uma escolha ou várias. A escolhida fica na cor do
   botão principal e diz "selecionado" ao leitor de tela; mais de 4 opções quebram linha (o segmentado fica para 2 a 4). */
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { Texto } from './Texto';

type Props<T extends string | number> = {
  opcoes: [T, string][];
  /* uma escolha (valor) ou várias (valores) */
  valor?: T | null;
  valores?: T[];
  aoTocar: (v: T) => void;
  rotulo: string;
  className?: string;
};
export function Fichas<T extends string | number>({ opcoes, valor, valores, aoTocar, rotulo, className }: Props<T>) {
  const varias = !!valores;
  return (
    <View accessibilityRole={varias ? undefined : 'radiogroup'} accessibilityLabel={rotulo} className={cn('flex-row flex-wrap gap-2', className)}>
      {opcoes.map(([v, l]) => {
        const sel = varias ? valores!.includes(v) : valor === v;
        return (
          <Pressable
            key={String(v)}
            accessibilityRole={varias ? 'checkbox' : 'radio'}
            accessibilityState={varias ? { checked: sel } : { selected: sel }}
            onPress={() => aoTocar(v)}
            className={cn('min-h-toque justify-center rounded-full border px-4', sel ? 'border-primary bg-primary' : 'border-border bg-card active:bg-accent')}>
            <Texto estilo="detalhe" className={sel ? 'font-semi text-primary-foreground' : 'font-media'}>
              {l}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
