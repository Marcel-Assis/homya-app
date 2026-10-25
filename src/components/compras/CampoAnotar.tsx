/* O campo "Anotar item" de Compras: escreve e Enter (ou o +), sem janela; o campo continua aberto para o próximo.
   À esquerda do +, um botão opcional (o código de barras, no mercado). Enquanto digita, os frequentes que batem aparecem
   embaixo com a quantidade de costume ("ov" → Ovos · 30 un); um toque põe na lista (shopChipsHtml do PWA). */
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Plus } from 'lucide-react-native';

import { IconeHomya } from '@/components/IconesHomya';
import { Icone, Texto, useDegradeDoMais, type CampoRef } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';

export type Sugestao = { id: string; titulo: string; qtd: string | null };
export function CampoAnotar({
  placeholder,
  rotulo,
  aoAnotar,
  extra,
  sugerir,
}: {
  placeholder: string;
  rotulo: string;
  aoAnotar: (t: string, qtd?: string | null) => void;
  extra?: ReactNode;
  sugerir?: (t: string) => Sugestao[];
}) {
  const { cores } = useTema();
  const mais = useDegradeDoMais();
  const campo = useRef<CampoRef>(null);
  const [texto, setTexto] = useState('');
  const enviar = () => {
    if (!texto.trim()) return;
    aoAnotar(texto);
    setTexto('');
    campo.current?.focus();
  };
  const sug = texto.trim() && sugerir ? sugerir(texto) : [];
  return (
    <View className="mb-6">
      <View className="min-h-[52px] flex-row items-center gap-1 rounded-full border border-input bg-card pl-5 pr-1">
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
          className="h-11 w-11 items-center justify-center rounded-full bg-foreground active:opacity-80 disabled:opacity-40">
          <IconeHomya nome="mais" cor={cores.background} de={mais} tamanho={22} />
        </Pressable>
      </View>
      {sug.length ? (
        <View className="mt-3 flex-row flex-wrap gap-2" accessibilityLabel="Sugestões">
          {sug.map(x => (
            <Pressable
              key={x.id}
              accessibilityRole="button"
              accessibilityLabel={`Pôr ${x.titulo}${x.qtd ? `, ${x.qtd},` : ''} na lista`}
              onPress={() => {
                aoAnotar(x.titulo, x.qtd);
                setTexto('');
                campo.current?.focus();
              }}
              className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border bg-card pl-3 pr-4 active:bg-accent">
              <Icone icone={Plus} tamanho={16} cor="muted-foreground" />
              <Texto estilo="detalhe">{x.titulo}</Texto>
              {x.qtd ? (
                <Texto estilo="detalhe" tom="suave">
                  {x.qtd}
                </Texto>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
