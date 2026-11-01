/* A configuração em etapas (Gus, 31/10), como as boas-vindas: uma pergunta por página, a barra de quanto falta, o voltar e
   "Pular esta etapa" quando a resposta é opcional. Só para o que tem 4 ou mais decisões feitas uma vez (montar o mês em
   Dinheiro); o que se cria todo dia continua numa janela de um passo. O botão fica no fim dos campos, rolando junto. */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';

import { useTema } from '@/tema/TemaProvider';
import { Botao } from './Botao';
import { Barra } from './Graficos';
import { Icone } from './Icone';
import { Texto } from './Texto';
import { BarraDaJanela, ComBarraDoTeclado } from './Teclado';

type Props = {
  aberta: boolean;
  /* a etapa de agora (0…) e quantas são */
  i: number;
  n: number;
  pergunta: string;
  sub?: string;
  botao: string;
  enviando?: boolean;
  aoContinuar: () => void;
  aoVoltar: () => void;
  aoFechar: () => void;
  /* a etapa opcional: "Pular esta etapa" embaixo do botão */
  aoPular?: () => void;
  /* uma frase de erro que não é de um campo (escolha que falta) */
  erro?: string | null;
  children: ReactNode;
};

export function Etapas({ aberta, i, n, pergunta, sub, botao, enviando, aoContinuar, aoVoltar, aoFechar, aoPular, erro, children }: Props) {
  const insets = useSafeAreaInsets();
  const { estilo } = useTema();
  return (
    <Modal visible={aberta} animationType="slide" presentationStyle="fullScreen" onRequestClose={i ? aoVoltar : aoFechar}>
      <ComBarraDoTeclado>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background" style={estilo}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 16 }}>
          <View className="mb-6 min-h-toque flex-row items-center gap-3">
            {i ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={aoVoltar} className="min-h-toque min-w-[44px] justify-center">
                <Icone icone={ChevronLeft} tamanho={24} />
              </Pressable>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} className="min-h-toque min-w-[44px] justify-center">
                <Icone icone={X} tamanho={24} />
              </Pressable>
            )}
            <View className="flex-1">
              <Barra pct={(i + 1) / n} rotulo={`Passo ${i + 1} de ${n}`} />
            </View>
            <Texto estilo="detalhe" tom="suave">{`${i + 1} de ${n}`}</Texto>
          </View>
          <Texto estilo="chamada" accessibilityRole="header" className="mb-2">
            {pergunta}
          </Texto>
          {sub ? (
            <Texto estilo="detalhe" tom="suave" className="mb-6">
              {sub}
            </Texto>
          ) : (
            <View className="mb-6" />
          )}
          {children}
          {erro ? (
            <Texto estilo="detalhe" tom="atrasado" className="mb-3 px-2" accessibilityLiveRegion="polite">
              {erro}
            </Texto>
          ) : null}
          <Botao titulo={botao} onPress={aoContinuar} enviando={enviando} />
          {aoPular ? <Botao titulo="Pular esta etapa" tipo="texto" onPress={aoPular} /> : null}
        </ScrollView>
        <BarraDaJanela />
      </KeyboardAvoidingView>
      </ComBarraDoTeclado>
    </Modal>
  );
}

/* As etapas dentro de uma janela (a Dieta nova): o mesmo alto (a barra, "N de M", a pergunta) e o mesmo pé (Continuar, Voltar,
   Pular), sem abrir outra tela por cima. Na edição a janela mostra tudo numa página só: quem volta para mudar sabe o que quer. */
export function CabecaDoPasso({ i, n, pergunta, sub }: { i: number; n: number; pergunta: string; sub?: string }) {
  return (
    <View className="mb-5">
      <View className="mb-5 flex-row items-center gap-3">
        <View className="flex-1">
          <Barra pct={(i + 1) / n} rotulo={`Passo ${i + 1} de ${n}`} />
        </View>
        <Texto estilo="detalhe" tom="suave">{`${i + 1} de ${n}`}</Texto>
      </View>
      <Texto estilo="chamada" accessibilityRole="header" className="mb-1">
        {pergunta}
      </Texto>
      {sub ? (
        <Texto estilo="detalhe" tom="suave">
          {sub}
        </Texto>
      ) : null}
    </View>
  );
}

export function PeDoPasso({ botao, aoContinuar, aoVoltar, aoPular }: { botao: string; aoContinuar: () => void; aoVoltar?: () => void; aoPular?: () => void }) {
  return (
    <View className="mt-2">
      <Botao titulo={botao} onPress={aoContinuar} />
      {aoPular ? <Botao titulo="Pular esta etapa" tipo="texto" onPress={aoPular} /> : null}
      {aoVoltar ? <Botao titulo="Voltar" tipo="texto" onPress={aoVoltar} /> : null}
    </View>
  );
}
