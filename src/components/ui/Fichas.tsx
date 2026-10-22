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
            className={cn('min-h-toque justify-center rounded-full border px-4', sel ? 'border-primary bg-secondary' : 'border-border bg-card active:bg-accent')}>
            <Texto estilo="detalhe" className={sel ? 'font-semi text-secondary-foreground' : 'font-media'}>
              {l}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Filtro de quem (Seu · Da casa · Tudo): fichas pequenas abaixo das abas da seção, para não parecer outra aba (curadoria
   de 22/10, heurística 4). O toque continua com 44 px pela folga em volta. */
export function FiltroFichas<T extends string>({ opcoes, valor, aoMudar, rotulo }: { opcoes: [T, string][]; valor: T; aoMudar: (v: T) => void; rotulo: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} className="flex-row flex-wrap gap-2">
      {opcoes.map(([v, l]) => {
        const sel = v === valor;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => aoMudar(v)}
            className={cn('h-8 justify-center rounded-full border px-3', sel ? 'border-primary bg-secondary' : 'border-border bg-card active:bg-accent')}>
            <Texto estilo="rotulo" className={cn('normal-case tracking-normal', sel ? 'font-semi text-secondary-foreground' : 'font-media text-foreground')}>
              {l}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
