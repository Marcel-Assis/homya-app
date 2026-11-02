/* A prévia da seção (Gus, 31/10): na primeira vez que a pessoa abre uma seção, uma apresentação mostra como ela funciona,
   em até 3 passos que deslizam para os lados (os botões continuam à vista). O exemplo é feito das peças de verdade (Capa,
   Cartao, LinhaItem), com dados de mentira. A última página leva ao primeiro passo da seção ("Criar o primeiro hábito"),
   e "Agora não" fecha. Vista uma vez (na conta e no aparelho), não abre de novo; a Ajuda reabre. As páginas de cada seção
   moram em components/previas.
   Para não parecer a tela da seção (Gus 02/11: um usuário leigo achou que já era a seção), ela é uma janela por cima:
   a seção de verdade aparece escurecida atrás, no alto; a folha tem a alça de arrastar, o título "Como funciona" com o X
   e o passo ("Pessoal · 1 de 3"); a explicação vem antes do exemplo, e o exemplo fica num quadro tracejado com a etiqueta
   "Exemplo", como uma miniatura. Voltar e Próximo lado a lado, como num passo a passo. */
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleHelp, Eye, X } from 'lucide-react-native';

import { useDicas } from '@/dados/dicas';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { Botao } from './Botao';
import { Icone } from './Icone';
import { MOV } from './Movimento';
import { Texto } from './Texto';

export type PaginaDaPrevia = {
  titulo: string;
  texto: string;
  exemplo: ReactNode;
};

type Props = {
  aberta: boolean;
  /* o nome da seção, no alto: "Pessoal", "Dinheiro" */
  secao: string;
  paginas: PaginaDaPrevia[];
  /* o primeiro passo da seção, na última página */
  acao?: { titulo: string; fn: () => void };
  aoFechar: () => void;
};

/* a folha não passa disso no navegador largo, como as janelas */
const LARGURA_MAX = 560;

export function Previa({ aberta, secao, paginas, acao, aoFechar }: Props) {
  const insets = useSafeAreaInsets();
  const { estilo, cores, modo } = useTema();
  const janela = useWindowDimensions();
  const [largura, setLargura] = useState(Math.min(janela.width, LARGURA_MAX));
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [i, setI] = useState(0);
  const ultima = i === paginas.length - 1;
  const ir = (n: number) => {
    setI(n);
    rolagem.current?.scrollTo({ x: n * largura, animated: true });
  };
  const fechar = () => (setI(0), aoFechar());
  const passo = `${secao} · ${i + 1} de ${paginas.length}`;
  return (
    <Modal visible={aberta} transparent animationType="fade" statusBarTranslucent onRequestClose={fechar}>
      <View className="flex-1 justify-end" style={estilo}>
        {/* o véu: a seção de verdade aparece escurecida atrás (no escuro, o próprio fundo por cima); tocar nele fecha, como nas janelas do iPhone */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o Como funciona"
          onPress={fechar}
          className="absolute inset-0"
          style={modo === 'escuro' ? { backgroundColor: cores.background, opacity: 0.7 } : { backgroundColor: cores.foreground, opacity: 0.45 }}
        />
        {/* a folha sobe ao abrir (só estilo no Animated.View: classe nele some no aparelho, ver CLAUDE.md) */}
        <Animated.View
          entering={SlideInDown.duration(MOV.lento).easing(MOV.saida)}
          accessibilityViewIsModal
          onLayout={e => setLargura(e.nativeEvent.layout.width)}
          style={{
            width: '100%',
            maxWidth: LARGURA_MAX,
            maxHeight: '92%',
            alignSelf: 'center',
            marginTop: insets.top + 64,
          }}>
          <View className={cn('flex-shrink overflow-hidden rounded-t-[28px] border-t border-border', modo === 'escuro' ? 'bg-card' : 'bg-background')} style={{ paddingBottom: insets.bottom + 16 }}>
            {/* a alça e o alto: o título no centro, o passo embaixo dele e o X */}
            <View className="items-center pt-2">
              <View className="h-1.5 w-10 rounded-full bg-border" />
            </View>
            <View className="min-h-[56px] flex-row items-center px-2">
              <View className="w-12" />
              <View className="flex-1 items-center">
                <Texto estilo="botao" accessibilityRole="header" numberOfLines={1}>
                  Como funciona
                </Texto>
                <Texto estilo="detalhe" tom="suave" numberOfLines={1} accessibilityLabel={`Seção ${secao}, passo ${i + 1} de ${paginas.length}`}>
                  {passo}
                </Texto>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={fechar} className="min-h-toque w-12 items-center justify-center">
                <Icone icone={X} tamanho={24} />
              </Pressable>
            </View>

            <ScrollView
              ref={rolagem}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={e => setI(Math.round(e.nativeEvent.contentOffset.x / largura))}
              onScroll={e => {
                const n = Math.round(e.nativeEvent.contentOffset.x / largura);
                if (n !== i) setI(n);
              }}
              scrollEventThrottle={64}
              className="flex-shrink">
              {paginas.map((p, k) => (
                <ScrollView
                  key={p.titulo}
                  style={{ width: largura }}
                  contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 8,
                    paddingBottom: 16,
                  }}
                  accessibilityLabel={`Passo ${k + 1} de ${paginas.length}: ${p.titulo}`}>
                  <Texto estilo="chamada" className="mb-2">
                    {p.titulo}
                  </Texto>
                  <Texto tom="suave" className="mb-4">
                    {p.texto}
                  </Texto>
                  <Palco>{p.exemplo}</Palco>
                </ScrollView>
              ))}
            </ScrollView>

            {/* o pé: os pontos (em qual passo está) e os botões de passo a passo */}
            <View className="border-t border-border px-4 pt-3">
              <View className="mb-3 flex-row justify-center gap-2" accessibilityLabel={`Passo ${i + 1} de ${paginas.length}`}>
                {paginas.map((p, k) => (
                  <Pressable key={p.titulo} accessibilityRole="button" accessibilityLabel={`Ir para o passo ${k + 1}`} onPress={() => ir(k)} hitSlop={10}>
                    <View className={cn('h-2 rounded-full', k === i ? 'w-6 bg-primary' : 'w-2 bg-border')} />
                  </Pressable>
                ))}
              </View>
              {ultima ? (
                <>
                  <Botao titulo={acao?.titulo ?? 'Ir para a seção'} onPress={() => (fechar(), acao?.fn())} />
                  <Botao titulo={acao ? 'Agora não' : 'Voltar'} tipo="texto" onPress={acao ? fechar : () => ir(i - 1)} />
                </>
              ) : (
                <View className="flex-row gap-3">
                  {i > 0 ? <Botao titulo="Voltar" tipo="contorno" className="flex-1" onPress={() => ir(i - 1)} /> : null}
                  <Botao titulo="Próximo" className="flex-1" onPress={() => ir(i + 1)} />
                </View>
              )}
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/* o quadro do exemplo: uma miniatura de borda tracejada, com a etiqueta "Exemplo" no alto; não se toca */
function Palco({ children }: { children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-xl border-2 border-dashed border-input bg-muted p-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View className="mb-3 flex-row items-center gap-1.5 self-start rounded-full bg-background px-2.5 py-1">
        <Icone icone={Eye} tamanho={14} cor="muted-foreground" />
        <Texto estilo="rotulo" tom="suave">
          Exemplo
        </Texto>
      </View>
      <View pointerEvents="none">{children}</View>
    </View>
  );
}

/* abre sozinha na primeira vez que a seção aparece e já fica marcada como vista ao abrir (na conta e no aparelho): fechar o app,
   trocar de aba ou recarregar no meio não faz ela voltar (Gus 02/11: "deveria ser só uma vez"). `abrir` reabre (o ? do alto e a Ajuda) */
export function usePrevia(chave: string) {
  const { mostra, marcar } = useDicas();
  const [manual, setManual] = useState(false);
  const primeira = mostra(chave);
  useEffect(() => {
    if (!primeira) return;
    setManual(true);
    marcar(chave);
  }, [primeira, chave, marcar]);
  return {
    aberta: manual || primeira,
    abrir: () => setManual(true),
    fechar: () => setManual(false),
  };
}

/* o ? no alto da seção: reabre o Como funciona quando a pessoa quiser */
export function BotaoComoFunciona({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Como funciona esta seção" onPress={onPress} hitSlop={4} className="min-h-toque min-w-toque items-end justify-center">
      <Icone icone={CircleHelp} tamanho={22} />
    </Pressable>
  );
}
