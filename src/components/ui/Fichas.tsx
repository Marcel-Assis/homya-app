/* Fichas de um toque, em pílula (as sugestões, os dias da semana, o que pesou): uma escolha ou várias. A escolhida fica na cor do
   botão principal e diz "selecionado" ao leitor de tela. Sempre numa linha só, rolando para o lado de borda a borda (Gus 02/11:
   quebrando linha, a pílula que sobrava ficava sozinha embaixo e parecia quebrada); o segmentado fica para 2 a 4 opções fixas. */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ellipsis, Plus, SlidersHorizontal, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { Icone } from './Icone';
import { Texto } from './Texto';

type Props<T extends string | number> = {
  opcoes: [T, string][];
  /* uma escolha (valor) ou várias (valores) */
  valor?: T | null;
  valores?: T[];
  aoTocar: (v: T) => void;
  rotulo: string;
  className?: string;
  /* dentro de uma pílula do Grupo (o fundo já é o do cartão): a ficha solta fica no fundo da tela, para se ver,
     e quebra de linha, porque ali rolar para o lado cortava a última opção na borda do cartão (DEC-M-255) */
  sobreCartao?: boolean;
};
export function Fichas<T extends string | number>({ opcoes, valor, valores, aoTocar, rotulo, className, sobreCartao }: Props<T>) {
  const varias = !!valores;
  const fichas = opcoes.map(([v, l]) => {
        const sel = varias ? valores!.includes(v) : valor === v;
        return (
          <Pressable
            key={String(v)}
            accessibilityRole={varias ? 'checkbox' : 'radio'}
            accessibilityState={varias ? { checked: sel } : { selected: sel }}
            onPress={() => aoTocar(v)}
            className={cn('min-h-toque shrink-0 justify-center rounded-full border px-4', sel ? 'border-primary bg-secondary' : sobreCartao ? 'border-border bg-background active:bg-accent' : 'border-border bg-card active:bg-accent')}>
            <Texto estilo="detalhe" numberOfLines={1} className={sel ? 'font-semi text-secondary-foreground' : 'font-media'}>
              {l}
            </Texto>
          </Pressable>
        );
      });
  /* de borda a borda da tela (a margem de 16 px vai para dentro da rolagem); dentro de uma pílula do Grupo, fica no cartão e quebra de linha */
  if (sobreCartao)
    return (
      <View accessibilityRole={varias ? undefined : 'radiogroup'} accessibilityLabel={rotulo} className={cn('flex-row flex-wrap gap-2', className)}>
        {fichas}
      </View>
    );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole={varias ? undefined : 'radiogroup'}
      accessibilityLabel={rotulo}
      className={cn('-mx-4 grow-0', className)}
      contentContainerClassName="gap-2 px-4">
      {fichas}
    </ScrollView>
  );
}

/* Filtro de quem (Seu · Da casa · Tudo): fichas pequenas abaixo das abas da seção, para não parecer outra aba (curadoria
   de 22/10, heurística 4). O toque continua com 44 px pela folga em volta. */
export function FiltroFichas<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  mais,
}: {
  opcoes: [T, string][];
  valor: T;
  aoMudar: (v: T) => void;
  rotulo: string;
  /* um + redondo no fim da fileira, para criar mais uma opção (o bolso novo em Finanças); o nome vai no leitor de tela */
  mais?: { rotulo: string; aoTocar: () => void };
}) {
  const fichas = opcoes.map(([v, l]) => {
        const sel = v === valor;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => aoMudar(v)}
            className={cn('h-8 shrink-0 justify-center rounded-full border px-3', sel ? 'border-primary bg-secondary' : 'border-border bg-card active:bg-accent')}>
            <Texto estilo="rotulo" numberOfLines={1} className={cn('normal-case tracking-normal', sel ? 'font-semi text-secondary-foreground' : 'font-media text-foreground')}>
              {l}
            </Texto>
          </Pressable>
        );
      });
  if (mais)
    fichas.push(
      <Pressable
        key="+mais"
        accessibilityRole="button"
        accessibilityLabel={mais.rotulo}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        onPress={mais.aoTocar}
        className="h-8 w-8 items-center justify-center rounded-full border border-border bg-card active:bg-accent">
        <Icone icone={Plus} tamanho={16} cor="destaque" />
      </Pressable>,
    );
  /* sempre numa linha só, rolando para o lado (os bolsos de Finanças: Pessoal · Casa · Empresa… · Tudo; Gus 02/11) */
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={rotulo} className="-mx-4 grow-0" contentContainerClassName="gap-2 px-4 py-1.5">
      {fichas}
    </ScrollView>
  );
}

/* Atalhos de uma linha (Gus 01/11: Análises ficava no fim de Finanças e a seção tinha linha demais): o que se abre de vez em
   quando vira uma ficha com ícone logo abaixo do resumo, em vez de uma linha de menu no fim. Rola para o lado se não couber.
   editar: a última ficha, "Editar", em cinza, abre a escolha de quais atalhos aparecem e em que ordem (Casa, Gus 01/11) */
export function Atalhos({ itens, rotulo, editar, aVista }: { itens: { icone: LucideIcon; titulo: string; valor?: string; aoTocar: () => void }[]; rotulo: string; aVista?: number; editar?: { aoTocar: () => void; rotulo: string } }) {
  /* até aVista à vista e o resto atrás de "Mais" (Gus 16/11, lei de Hick: 4 atalhos e um Mais), que abre ali mesmo */
  const [todos, setTodos] = useState(false);
  const corta = aVista != null && !todos && itens.length > aVista + 1;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={rotulo} className="-mx-4 mb-6" contentContainerClassName="gap-2 px-4">
      {(corta ? itens.slice(0, aVista) : itens).map(a => (
        <Pressable
          key={a.titulo}
          accessibilityRole="button"
          accessibilityLabel={a.valor ? `${a.titulo}, ${a.valor}` : a.titulo}
          onPress={a.aoTocar}
          className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border px-3 active:bg-accent">
          <Icone icone={a.icone} tamanho={18} cor="destaque" />
          <Texto estilo="detalhe" className="font-media">
            {a.titulo}
          </Texto>
          {a.valor ? (
            <Texto estilo="detalhe" tom="suave">
              {a.valor}
            </Texto>
          ) : null}
        </Pressable>
      ))}
      {corta ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mais ${itens.length - aVista!} atalhos`}
          onPress={() => setTodos(true)}
          className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border px-3 active:bg-accent">
          <Icone icone={Ellipsis} tamanho={18} cor="destaque" />
          <Texto estilo="detalhe" className="font-media">
            Mais
          </Texto>
        </Pressable>
      ) : null}
      {editar && !corta ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={editar.rotulo}
          onPress={editar.aoTocar}
          className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border px-3 active:bg-accent">
          <Icone icone={SlidersHorizontal} tamanho={18} cor="muted-foreground" />
          <Texto estilo="detalhe" tom="suave" className="font-media">
            Editar
          </Texto>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
