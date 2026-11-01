/* A prévia da seção (Gus, 31/10): na primeira vez que a pessoa abre uma seção, uma página inteira mostra como ela fica
   com exemplos, em até 3 páginas que deslizam para os lados (os botões continuam à vista), como as boas-vindas.
   O exemplo é feito das peças de verdade (Capa, Cartao, LinhaItem), com dados de mentira, dentro de um palco com a etiqueta
   "Exemplo": a pessoa vê a tela que vai ter, não um desenho. A última página leva ao primeiro passo da seção ("Criar o
   primeiro hábito"), e "Agora não" fecha. Vista uma vez (pela chave, na conta: vale em todo aparelho), não abre de novo;
   a Ajuda reabre. As páginas de cada seção moram em components/previas. */
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDicas } from '@/dados/dicas';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { Botao } from './Botao';
import { Texto } from './Texto';

export type PaginaDaPrevia = { titulo: string; texto: string; exemplo: ReactNode };

type Props = {
  aberta: boolean;
  /* o nome da seção, no alto: "Eu", "Dinheiro" */
  secao: string;
  paginas: PaginaDaPrevia[];
  /* o primeiro passo da seção, na última página */
  acao?: { titulo: string; fn: () => void };
  aoFechar: () => void;
};

export function Previa({ aberta, secao, paginas, acao, aoFechar }: Props) {
  const insets = useSafeAreaInsets();
  const { estilo } = useTema();
  const { width } = useWindowDimensions();
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [i, setI] = useState(0);
  const ultima = i === paginas.length - 1;
  const ir = (n: number) => {
    setI(n);
    rolagem.current?.scrollTo({ x: n * width, animated: true });
  };
  const fechar = () => (setI(0), aoFechar());
  return (
    <Modal visible={aberta} animationType="slide" presentationStyle="fullScreen" onRequestClose={fechar}>
      <View className="flex-1 bg-background" style={[estilo, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        {/* o alto: o nome da seção e Pular */}
        <View className="min-h-toque flex-row items-center px-4">
          <Texto estilo="rotulo" tom="suave" className="flex-1">
            {`Como funciona · ${secao}`}
          </Texto>
          {!ultima ? (
            <Pressable accessibilityRole="button" onPress={fechar} hitSlop={8} className="min-h-toque justify-center pl-4">
              <Texto estilo="botao" tom="suave">
                Pular
              </Texto>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          ref={rolagem}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
          onScroll={e => {
            const n = Math.round(e.nativeEvent.contentOffset.x / width);
            if (n !== i) setI(n);
          }}
          scrollEventThrottle={64}
          className="flex-1">
          {paginas.map((p, k) => (
            <ScrollView key={p.titulo} style={{ width }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }} accessibilityLabel={`Página ${k + 1} de ${paginas.length}: ${p.titulo}`}>
              <Palco>{p.exemplo}</Palco>
              <Texto estilo="chamada" accessibilityRole="header" className="mb-2 mt-6">
                {p.titulo}
              </Texto>
              <Texto tom="suave">{p.texto}</Texto>
            </ScrollView>
          ))}
        </ScrollView>

        {/* o pé: os pontos (em qual página está) e o botão */}
        <View className="px-4">
          <View className="mb-4 flex-row justify-center gap-2" accessibilityLabel={`Página ${i + 1} de ${paginas.length}`}>
            {paginas.map((p, k) => (
              <Pressable key={p.titulo} accessibilityRole="button" accessibilityLabel={`Ir para a página ${k + 1}`} onPress={() => ir(k)} hitSlop={10}>
                <View className={cn('h-2 rounded-full', k === i ? 'w-6 bg-primary' : 'w-2 bg-border')} />
              </Pressable>
            ))}
          </View>
          {ultima ? (
            <>
              <Botao titulo={acao?.titulo ?? 'Começar'} onPress={() => (fechar(), acao?.fn())} />
              {acao ? <Botao titulo="Agora não" tipo="texto" onPress={fechar} /> : null}
            </>
          ) : (
            <Botao titulo="Continuar" onPress={() => ir(i + 1)} />
          )}
        </View>
      </View>
    </Modal>
  );
}

/* o palco do exemplo: a tela de mentira num quadro de borda fina, com a etiqueta "Exemplo"; não se toca */
function Palco({ children }: { children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-xl border border-border bg-muted p-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View className="mb-3 self-start rounded-full border border-border bg-background px-2.5 py-0.5">
        <Texto estilo="rotulo" tom="suave">
          Exemplo
        </Texto>
      </View>
      <View pointerEvents="none">{children}</View>
    </View>
  );
}

/* abre sozinha na primeira vez que a seção aparece; fechar marca como vista (na conta). `abrir` reabre (a Ajuda) */
export function usePrevia(chave: string) {
  const { mostra, marcar } = useDicas();
  const [manual, setManual] = useState(false);
  const aberta = manual || mostra(chave);
  return {
    aberta,
    abrir: () => setManual(true),
    fechar: () => {
      setManual(false);
      marcar(chave);
    },
  };
}
