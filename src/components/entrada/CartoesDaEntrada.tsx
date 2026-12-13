/* O alto da 1ª tela da entrada: quatro perguntas do dia a dia de quem mora junto, cada uma com a resposta numa linha
   (Gus 13/12/2026, DEC-M-140, print v3 entrada-a-primeira-tela; thread "Vender o Homya pelo que se conecta"). O diferencial do
   Homya é que uma coisa ajuda a outra, dito para quem nunca viu o app: contas, tarefas e o dinheiro do mês primeiro (os pontos
   mais fortes), o cardápio por último. É uma figura: o leitor de tela lê uma frase só e o toque não faz nada.
   Antes (12/12, DEC-M-117): dois cartões tortos, a luz paga e o Seu plano com o mês livre das dívidas. */
import { StyleSheet, Text, View } from 'react-native';
import { Bell, Repeat, Utensils, Wallet, type LucideIcon } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export const PERGUNTAS_DA_ENTRADA: [LucideIcon, string, string][] = [
  [Bell, 'Alguém pagou a luz?', 'Todo mundo da casa recebe o aviso.'],
  [Repeat, 'De quem é a vez da louça?', 'O app reveza e lembra cada um.'],
  [Wallet, 'Quanto sobra no mês?', 'A compra do mercado já entra na conta.'],
  [Utensils, 'O que tem pro jantar?', 'As receitas da semana viram a lista.'],
];

export function CartoesDaEntrada() {
  const { cores } = useSeda();
  const frase = PERGUNTAS_DA_ENTRADA.map(([, p, r]) => `${p} ${r}`).join(' ');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={frase} style={s.pilha}>
      {PERGUNTAS_DA_ENTRADA.map(([Icone, pergunta, resposta]) => (
        <View key={pergunta} style={[s.cartao, { backgroundColor: cores.superficie, borderColor: cores.borda, borderTopColor: cores.brilho }]}>
          <View style={[s.bola, { backgroundColor: cores['ok-fundo'], borderColor: cores.ok }]}>
            <Icone size={tam(19)} color={cores.ok} strokeWidth={2} />
          </View>
          <View style={s.texto}>
            <Text style={[s.pergunta, { color: cores.texto }]}>{pergunta}</Text>
            <Text style={[s.resposta, { color: cores['texto-suave'] }]}>{resposta}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  pilha: { gap: ESPACO_SEDA[2] },
  /* como o CartaoVidro sólido, mas mais baixo: as quatro cabem acima dos botões num celular pequeno */
  cartao: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.cartao, borderWidth: 1, padding: ESPACO_SEDA[3] },
  bola: { width: 38, height: 38, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  texto: { flex: 1, gap: 2 },
  pergunta: { fontFamily: FONTE.semi, fontSize: tam(16), lineHeight: tam(21) },
  resposta: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(19) },
});
