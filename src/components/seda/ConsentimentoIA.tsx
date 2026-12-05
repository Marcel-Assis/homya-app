/* A janela de consentimento da IA (regra 5.1.2(i) da Apple, Gus 05/12/2026): aparece no Peça ao Homya até a pessoa aceitar.
   Diz quem recebe (Anthropic), o que vai, o que não acontece sem o toque dela, e leva à política. Agora não ou o X voltam. */
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Check, Lock, Send, ShieldCheck } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, JanelaSeda } from '@/components/ui';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const ITENS = [
  {
    Icone: Send,
    titulo: 'O que vai para a IA',
    texto:
      'O que você escreve aqui e um resumo do seu Homya na hora do pedido (o seu dia, tarefas, compras, contas e o que você registrou) vão para a Anthropic, a empresa da IA Claude, nos Estados Unidos.',
  },
  { Icone: ShieldCheck, titulo: 'Só para responder', texto: 'A Anthropic usa isso só para responder ao seu pedido e não treina a IA com os seus dados. Ninguém recebe nada para propaganda.' },
  { Icone: Check, titulo: 'Você decide', texto: 'A IA só propõe. Nada muda no app até você tocar em Aplicar, e depois dá para desfazer.' },
  { Icone: Lock, titulo: 'A conversa é sua', texto: 'A conversa fica só neste aparelho e você apaga quando quiser.' },
] as const;

export function ConsentimentoIA({ aberta, aoAceitar, aoRecusar }: { aberta: boolean; aoAceitar: () => void; aoRecusar: () => void }) {
  const { cores } = useSeda();
  return (
    <JanelaSeda aberta={aberta} titulo="Antes de começar" aoFechar={aoRecusar}>
      <Text style={[s.intro, { color: cores['texto-suave'] }]}>A IA do Homya cria e muda as coisas por frase. Para isso, ela precisa ler parte do seu Homya.</Text>
      <CartaoVidro>
        <View style={s.lista}>
          {ITENS.map(({ Icone, titulo, texto }) => (
            <View key={titulo} style={s.item}>
              <Icone color={cores.texto} size={tam(20)} strokeWidth={2} />
              <View style={s.itemTexto}>
                <Text style={[s.itemTitulo, { color: cores.texto }]}>{titulo}</Text>
                <Text style={[s.itemCorpo, { color: cores['texto-suave'] }]}>{texto}</Text>
              </View>
            </View>
          ))}
        </View>
      </CartaoVidro>
      <Text
        accessibilityRole="link"
        onPress={() => Linking.openURL('https://homya.app/privacidade#ia-do-homya')}
        style={[s.link, { color: cores.texto }]}>
        Ler a política de privacidade
      </Text>
      <View style={s.botoes}>
        <BotaoSeda titulo="Concordo, começar" onPress={aoAceitar} />
        <BotaoSeda titulo="Agora não" contorno onPress={aoRecusar} />
      </View>
    </JanelaSeda>
  );
}

const s = StyleSheet.create({
  intro: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  lista: { gap: ESPACO_SEDA[5] },
  item: { flexDirection: 'row', gap: ESPACO_SEDA[3], alignItems: 'flex-start' },
  itemTexto: { flex: 1, gap: ESPACO_SEDA[1] },
  itemTitulo: { fontSize: tam(17), lineHeight: tam(22), fontFamily: FONTE.regular },
  itemCorpo: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  link: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, textDecorationLine: 'underline', minHeight: 44, textAlignVertical: 'center' },
  botoes: { gap: ESPACO_SEDA[3] },
});
