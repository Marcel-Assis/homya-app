/* Escolher entre 2 e 4 opções, lado a lado (o controle segmentado do iPhone, em pílula; a escolhida na cor do botão principal). Mais que isso: uma linha que abre uma página. */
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
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} className="flex-row rounded-full border border-border bg-muted p-1">
      {opcoes.map(([v, nome]) => {
        const sel = v === valor;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            onPress={() => aoMudar(v)}
            className={cn('min-h-[40px] flex-1 items-center justify-center rounded-full px-2', sel && 'bg-primary')}>
            <Texto estilo="detalhe" className={cn(sel && 'font-semi text-primary-foreground')}>
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
