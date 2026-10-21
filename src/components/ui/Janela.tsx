/* Janela, como no iPhone: título no centro, voltar à esquerda e X à direita; na janela de um item aberto para mudar,
   "Salvar" no lugar do X. No iPhone, arrastar para baixo fecha (pageSheet). Botão principal no fim dos campos, rolando junto. */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';

import { TemaEscuro, useTema } from '@/tema/TemaProvider';
import { Icone } from './Icone';
import { Texto } from './Texto';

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

function Folha({ aberta, titulo, aoFechar, aoVoltar, aoSalvar, children }: Props) {
  const insets = useSafeAreaInsets();
  const { estilo } = useTema(); // o Modal abre fora da raiz: as cores do tema vão junto
  return (
    <Modal visible={aberta} animationType="slide" presentationStyle="pageSheet" onRequestClose={aoFechar}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background" style={estilo}>
        <View className="min-h-[56px] flex-row items-center border-b border-border px-2">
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
