/* O campo "Anotar item" de Compras: escreve e Enter (ou o +), sem janela; o campo continua aberto para o próximo.
   À esquerda do +, um botão opcional (o código de barras, no mercado). Enquanto digita, os frequentes que batem aparecem
   embaixo com a quantidade de costume ("ov" → Ovos · 30 un); um toque põe na lista (shopChipsHtml do PWA).
   Com `colar`, o campo aceita uma lista colada com várias linhas (a do WhatsApp): o Enter continua pondo na lista, e quem
   chama separa as linhas (linhasColadas em dados/regras/compras.ts). No celular, o campo aceita as linhas; no navegador, que
   juntaria as linhas numa só, o colar com mais de uma linha vai direto para a lista. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { Plus } from 'lucide-react-native';

import { IconeHomya } from '@/components/IconesHomya';
import { Icone, Texto, useDegradeDoMais, type CampoRef, EntradaDeTexto } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';

const NATIVO = Platform.OS !== 'web';

export type Sugestao = { id: string; titulo: string; qtd: string | null };
export function CampoAnotar({
  placeholder,
  rotulo,
  aoAnotar,
  extra,
  sugerir,
  colar,
}: {
  placeholder: string;
  rotulo: string;
  aoAnotar: (t: string, qtd?: string | null) => void;
  extra?: ReactNode;
  sugerir?: (t: string) => Sugestao[];
  colar?: boolean;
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
  /* no navegador o campo é de uma linha só: a lista colada vai inteira para quem chama, antes de virar uma linha */
  const ultimo = useRef(aoAnotar);
  ultimo.current = aoAnotar;
  useEffect(() => {
    const el = campo.current as unknown as HTMLElement | null;
    if (NATIVO || !colar || !el?.addEventListener) return;
    const colou = (e: ClipboardEvent) => {
      const t = e.clipboardData?.getData('text') ?? '';
      if (!/\n/.test(t.trim())) return;
      e.preventDefault();
      ultimo.current(t);
    };
    el.addEventListener('paste', colou as EventListener);
    return () => el.removeEventListener('paste', colou as EventListener);
  }, [colar]);
  const sug = texto.trim() && sugerir ? sugerir(texto) : [];
  return (
    <View className="mb-6">
      <View className="min-h-[52px] flex-row items-center gap-1 rounded-full border border-input bg-card pl-5 pr-1">
        <EntradaDeTexto
          ref={campo}
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={enviar}
          submitBehavior="submit"
          multiline={NATIVO && colar}
          scrollEnabled={false}
          textAlignVertical="center"
          returnKeyType="done"
          placeholder={placeholder}
          placeholderTextColor={cores.exemplo}
          accessibilityLabel={rotulo}
          className={`min-h-[50px] min-w-0 flex-1 font-regular text-corpo text-foreground${NATIVO && colar ? ' max-h-40 py-3' : ''}`}
        />
        {extra}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pôr na lista"
          disabled={!texto.trim()}
          onPress={enviar}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40">
          <IconeHomya nome="mais" cor={cores['primary-foreground']} de={mais} tamanho={22} />
        </Pressable>
      </View>
      {sug.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityLabel="Sugestões" className="-mx-4 mt-3 grow-0" contentContainerClassName="gap-2 px-4">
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
        </ScrollView>
      ) : null}
    </View>
  );
}
