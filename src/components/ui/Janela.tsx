/* Janela, como no iPhone: título no centro, voltar à esquerda e X à direita; na janela de um item aberto para mudar,
   "Salvar" no lugar do X. No iPhone, arrastar para baixo fecha (pageSheet). Botão principal no fim dos campos, rolando junto. */
import { createContext, useContext, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';

import { TemaEscuro, useTema } from '@/tema/TemaProvider';
import { Icone } from './Icone';
import { Texto } from './Texto';
import { BarraDaJanela, ComBarraDoTeclado, topoNoAndroid } from './Teclado';
import { useComputador } from '@/tema/largura';
import { JanelaNoMeio } from './NoMeio';

type Props = {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  aoVoltar?: () => void;
  /* no lugar do X: "Salvar" faz o mesmo toque de fechar, salvando */
  aoSalvar?: () => void;
  /* sempre no escuro (a página Homya Plus), com a paleta da pessoa */
  escuro?: boolean;
  children: ReactNode;
};

export function Janela({ aberta, titulo, aoFechar, aoVoltar, aoSalvar, escuro, children }: Props) {
  if (escuro)
    return (
      <TemaEscuro>
        <Folha aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={aoVoltar} aoSalvar={aoSalvar}>
          {children}
        </Folha>
      </TemaEscuro>
    );
  return (
    <Folha aberta={aberta} titulo={titulo} aoFechar={aoFechar} aoVoltar={aoVoltar} aoSalvar={aoSalvar}>
      {children}
    </Folha>
  );
}

/* a página que troca dentro da janela sem mudar o título (o exercício do Treino) também começa no alto: useNoTopo(chave) */
const Topo = createContext<() => void>(() => {});
export function useNoTopo(chave: unknown) {
  const irAoTopo = useContext(Topo);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else irAoTopo();
  }, [chave, irAoTopo]);
}

function Folha({ aberta, titulo, aoFechar, aoVoltar, aoSalvar, children }: Props) {
  const insets = useSafeAreaInsets();
  const { estilo } = useTema(); // o Modal abre fora da raiz: as cores do tema vão junto
  /* toda janela, e cada página dentro dela (o título muda), começa no alto: nada herda a rolagem da anterior */
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const irAoTopo = useRef(() => rolagem.current?.scrollTo({ y: 0, animated: false })).current;
  useEffect(() => {
    if (aberta) irAoTopo();
  }, [aberta, titulo, irAoTopo]);
  /* no computador, a janela abre no meio da tela (NoMeio.tsx) */
  const computador = useComputador();
  const Fora = computador ? JanelaNoMeio : JanelaCheia;
  return (
    <Fora aberta={aberta} aoFechar={aoFechar}>
      <ComBarraDoTeclado>
      <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background" style={estilo}>
        <View className="min-h-[56px] flex-row items-center border-b border-border px-2" style={{ paddingTop: topoNoAndroid(insets.top) }}>
          <View className="w-24 items-start">
            {aoVoltar ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={aoVoltar} className="min-h-toque min-w-toque items-center justify-center">
                <Icone icone={ChevronLeft} tamanho={26} />
              </Pressable>
            ) : null}
          </View>
          <Texto estilo="botao" className="flex-1 text-center" numberOfLines={1} accessibilityRole="header">
            {titulo}
          </Texto>
          <View className="w-24 items-end">
            {aoSalvar ? (
              <Pressable accessibilityRole="button" onPress={aoSalvar} className="min-h-toque justify-center px-3">
                <Texto estilo="botao">Salvar</Texto>
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} className="min-h-toque min-w-toque items-center justify-center">
                <Icone icone={X} tamanho={24} />
              </Pressable>
            )}
          </View>
        </View>
        <ScrollView ref={rolagem} keyboardShouldPersistTaps="handled" style={contida} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
          <Topo.Provider value={irAoTopo}>{children}</Topo.Provider>
        </ScrollView>
        <BarraDaJanela />
      </KeyboardAvoidingView>
      </ComBarraDoTeclado>
    </Fora>
  );
}

/* no celular, a folha que cobre a tela */
function JanelaCheia({ aberta, aoFechar, children }: { aberta: boolean; aoFechar: () => void; children: ReactNode }) {
  return (
    <Modal visible={aberta} animationType="slide" presentationStyle="pageSheet" statusBarTranslucent navigationBarTranslucent onRequestClose={aoFechar}>
      {children}
    </Modal>
  );
}

/* no navegador, rolar além do fim da janela não rola a tela de trás (ao fechar, ela continua onde estava) */
const contida = Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as object) : undefined;
