/* "Concluir" no teclado, para guardar o teclado e continuar vendo o resto da tela (Gus 01/11).
   No iPhone, uma barra fina acima do teclado com "Concluir" à direita, como no Safari e no Lembretes (InputAccessoryView):
   cada Modal tem a dele (useTecladoProps lê o id da janela onde o campo está). No Android, a tecla de ação do próprio
   teclado vira "concluir" (o ✓) nos campos de uma linha; no de várias linhas, o Enter continua pulando linha e o voltar
   do sistema guarda o teclado, como em todo app Android. */
import { createContext, useContext, useId, type ComponentRef, type ReactNode, type Ref } from 'react';
import { InputAccessoryView, Keyboard, Platform, Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { Texto } from './Texto';

const RAIZ = 'homya-concluir';
const Ctx = createContext(RAIZ);

/* as props que todo campo de texto recebe; as do campo vêm depois e mandam (returnKeyType="next", "send"…) */
export function useTecladoProps(multiline?: boolean | null): Partial<TextInputProps> {
  const id = useContext(Ctx);
  if (Platform.OS === 'ios') return { inputAccessoryViewID: id };
  if (Platform.OS === 'android' && !multiline) return { returnKeyType: 'done', submitBehavior: 'blurAndSubmit' };
  return {};
}

function Barra({ id }: { id: string }) {
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={id}>
      <View className="flex-row items-center justify-end border-t border-border bg-muted px-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Guardar o teclado" onPress={() => Keyboard.dismiss()} className="min-h-toque justify-center px-3">
          <Texto estilo="botao" tom="destaque">
            Concluir
          </Texto>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

/* a barra da raiz (as abas) */
export function BarraDoTeclado() {
  return <Barra id={RAIZ} />;
}

/* dentro de um Modal (Janela, Etapas): a barra vive no Modal, com um id só dele */
export function ComBarraDoTeclado({ children }: { children: ReactNode }) {
  const id = `homya-concluir-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Ctx.Provider value={id}>
      {children}
      <Barra id={id} />
    </Ctx.Provider>
  );
}

/* o TextInput solto (fora do Campo: o campo do valor, o de anotar item, a busca) com o Concluir */
export function EntradaDeTexto({ ref, ...p }: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const teclado = useTecladoProps(p.multiline);
  return <TextInput ref={ref} {...teclado} {...p} />;
}
