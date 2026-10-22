/* O campo "Anotar item" de Compras: escreve e Enter (ou o +), sem janela; o campo continua aberto para o próximo.
   À esquerda do +, um botão opcional (o código de barras, no mercado). */
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Plus } from 'lucide-react-native';

import { FundoBrilho, Icone, useBrilho, type CampoRef } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

export function CampoAnotar({ placeholder, rotulo, aoAnotar, extra }: { placeholder: string; rotulo: string; aoAnotar: (t: string) => void; extra?: ReactNode }) {
  const { cores } = useTema();
  const brilho = useBrilho();
  const campo = useRef<CampoRef>(null);
  const [texto, setTexto] = useState('');
  const enviar = () => {
    if (!texto.trim()) return;
    aoAnotar(texto);
    setTexto('');
    campo.current?.focus();
  };
  return (
    <View className="mb-6 min-h-[52px] flex-row items-center gap-1 rounded-full border border-input bg-card pl-5 pr-1">
      <TextInput
        ref={campo}
        value={texto}
        onChangeText={setTexto}
        onSubmitEditing={enviar}
        submitBehavior="submit"
        returnKeyType="done"
        placeholder={placeholder}
        placeholderTextColor={cores['muted-foreground']}
        accessibilityLabel={rotulo}
        className="min-h-[50px] min-w-0 flex-1 font-regular text-corpo text-foreground"
      />
      {extra}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pôr na lista"
        disabled={!texto.trim()}
        onPress={enviar}
        className={cn('h-11 w-11 items-center justify-center overflow-hidden rounded-full active:opacity-80 disabled:opacity-40', !brilho.de && 'bg-foreground')}>
        {brilho.de ? <FundoBrilho de={brilho.de} /> : null}
        <View>
          <Icone icone={Plus} tamanho={22} cor={brilho.tinta} />
        </View>
      </Pressable>
    </View>
  );
}
