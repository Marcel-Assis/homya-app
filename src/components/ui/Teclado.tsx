/* "Concluir" no teclado, para guardar o teclado e continuar vendo o resto da tela (Gus 01/11).
   No iPhone, uma barra fina acima do teclado com "Concluir" à direita, como no Safari e no Lembretes (InputAccessoryView):
   na raiz (as abas). Dentro de um Modal (Janela, Etapas) a barra é um View comum no pé da janela, que aparece com o teclado
   (BarraDaJanela): o InputAccessoryView dentro do Modal chegou junto com o X das janelas parando de fechar no iPhone (Gus 01/11).
   No Android, a tecla de ação do próprio teclado vira "concluir" (o ✓) nos campos de uma linha; no de várias linhas, o Enter continua pulando linha e o voltar
   do sistema guarda o teclado, como em todo app Android. */
import { createContext, useContext, useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
// eslint-disable-next-line sonarjs/deprecation -- o React Native ainda não tem outra barra acima do teclado do iPhone
import { InputAccessoryView, Keyboard, KeyboardAvoidingView, Platform, Pressable, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';

import { aplicarMascara, decimalDosDigitos, noFormatoDecimal, tamanhoDaMascara, tecladoDaMascara, type Mascara } from '@/lib/mascaras';

import { Texto } from './Texto';

/* o InputAccessoryView está marcado como obsoleto, mas o React Native não tem substituto: sem ele o iPhone perde o "Concluir"
   acima do teclado nas abas */
// eslint-disable-next-line sonarjs/deprecation -- ver acima
const BarraNativa = InputAccessoryView;

const RAIZ = 'homya-concluir';
/* null: o campo está numa janela, sem InputAccessoryView */
const Ctx = createContext<string | null>(RAIZ);

/* as props que todo campo de texto recebe; as do campo vêm depois e mandam (returnKeyType="next", "send"…) */
export function useTecladoProps(multiline?: boolean | null): Partial<TextInputProps> {
  const id = useContext(Ctx);
  if (Platform.OS === 'ios') return id ? { inputAccessoryViewID: id } : {};
  if (Platform.OS === 'android' && !multiline) return { returnKeyType: 'done', submitBehavior: 'blurAndSubmit' };
  return {};
}

function Barra({ id }: { id: string }) {
  if (Platform.OS !== 'ios') return null;
  return (
    <BarraNativa nativeID={id}>
      <View className="flex-row items-center justify-end border-t border-border bg-muted px-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Guardar o teclado" onPress={() => Keyboard.dismiss()} className="min-h-toque justify-center px-3">
          <Texto estilo="botao" tom="destaque">
            Concluir
          </Texto>
        </Pressable>
      </View>
    </BarraNativa>
  );
}

/* a barra da raiz (as abas) */
export function BarraDoTeclado() {
  return <Barra id={RAIZ} />;
}

/* dentro de um Modal (Janela, Etapas): os campos ficam sem o InputAccessoryView; a BarraDaJanela, no pé da janela, faz o papel dele */
export function ComBarraDoTeclado({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={null}>{children}</Ctx.Provider>;
}

/* no iPhone, a barra fina com "Concluir" logo acima do teclado, só enquanto ele está aberto. Vai no fim do KeyboardAvoidingView
   da janela, que já sobe o conteúdo até o teclado */
export function BarraDaJanela() {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', () => setAberto(true));
    const b = Keyboard.addListener('keyboardWillHide', () => setAberto(false));
    return () => (a.remove(), b.remove());
  }, []);
  if (Platform.OS !== 'ios' || !aberto) return null;
  return (
    <View className="flex-row items-center justify-end border-t border-border bg-muted px-2">
      <Pressable accessibilityRole="button" accessibilityLabel="Guardar o teclado" onPress={() => Keyboard.dismiss()} className="min-h-toque justify-center px-3">
        <Texto estilo="botao" tom="destaque">
          Concluir
        </Texto>
      </Pressable>
    </View>
  );
}

/* o TextInput solto (fora do Campo: o campo do valor, o de anotar item, a busca) com o Concluir */
export function EntradaDeTexto({ ref, mascara, semContorno, ...p }: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>>; mascara?: Mascara; semContorno?: boolean }) {
  const teclado = useTecladoProps(p.multiline);
  const m = useMascara(mascara, p.value, p.onChangeText);
  /* semContorno: na web, tira o contorno azul do navegador; só para quem mostra o foco de outro jeito (a borda de quem envolve o
     campo, como o Anotar das Compras). Sem isso, o contorno fica: quem navega pelo teclado precisa ver o campo ativo */
  return <TextInput ref={ref} {...teclado} {...p} {...m} style={semContorno ? [SEM_CONTORNO, p.style] : p.style} />;
}

const SEM_CONTORNO = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

/* a máscara de um campo de número (src/lib/mascaras.ts): o teclado de números, o texto já com vírgula, dois-pontos ou barras.
   Vai depois das props do campo e manda nelas (value, onChangeText, keyboardType, maxLength) */
export function useMascara(m: Mascara | undefined, value: string | undefined, aoMudar: ((t: string) => void) | undefined): Partial<TextInputProps> {
  const [livre, setLivre] = useState(false);
  if (!m) return {};
  const atual = value ?? '';
  return {
    value: m === 'decimal' && !livre && atual && noFormatoDecimal(atual) ? decimalDosDigitos(atual) : atual,
    keyboardType: tecladoDaMascara(m),
    inputMode: m === 'decimal' ? 'decimal' : 'numeric',
    maxLength: tamanhoDaMascara(m),
    onChangeText: t => {
      const r = aplicarMascara(m, atual, t, atual ? livre : false);
      if (r.livre !== livre) setLivre(r.livre);
      aoMudar?.(r.texto);
    },
  };
}

/* No Android o app é de ponta a ponta (edge-to-edge, padrão do Expo): a janela não encolhe mais com o teclado, e um
   KeyboardAvoidingView sem "behavior" deixa o campo embaixo do teclado. Por isso todo KeyboardAvoidingView do app usa
   behavior="padding" nas duas plataformas (docs.expo.dev/guides/keyboard-handling). */
/* a tela de aba (Tela, TelaSeda): no Android, a rolagem encolhe com o teclado e o campo tocado fica à vista; no iPhone, nada
   muda (lá o teclado já tem a barra do Concluir e a tela segue como estava) */
export function SobeComTeclado({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  if (Platform.OS !== 'android') return <View style={style}>{children}</View>;
  return (
    <KeyboardAvoidingView behavior="padding" style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}

/* As janelas (Modal) no Android são de ponta a ponta como o app (statusBarTranslucent e navigationBarTranslucent): o topo
   da folha desce a altura da barra de status, senão o título e o X ficam embaixo dela. No iPhone a folha já começa abaixo. */
export const topoNoAndroid = (topo: number) => (Platform.OS === 'android' ? topo : 0);
