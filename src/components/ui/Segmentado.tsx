/* Escolher entre 2 e 4 opções, lado a lado (como o controle segmentado do iPhone). Mais que isso: uma linha que abre uma página. */
import { Pressable, View } from 'react-native';
import { cn } from '@/lib/cn';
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
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} className="flex-row rounded-md bg-muted p-0.5">
      {opcoes.map(([v, nome]) => {
        const sel = v === valor;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            onPress={() => aoMudar(v)}
            className={cn('min-h-toque flex-1 items-center justify-center rounded-sm px-2', sel && 'bg-card')}>
            <Texto estilo="detalhe" className={cn(sel && 'font-semibold')}>
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
