/* A chave do Quem vê no alto do formulário de criar (Gus, 12/12/2026, DEC-M-124): "A casa | Só eu" grande, de um toque,
   com uma frase embaixo dizendo o que acontece. Antes o Quem vê era uma pílula cortada fora da tela, uma linha lá embaixo ou
   ficava dentro de "Mais detalhes", e coisas pessoais iam para a casa sem a pessoa perceber.
   EscolhaChave é a peça genérica (os bolsos de conta e gasto usam a mesma): até 3 opções dividem a largura; mais que isso,
   viram uma fileira que rola para o lado (regra das pílulas). A escolhida fica invertida, como o botão. Cores só por token da Seda. */
import type { LucideIcon } from 'lucide-react-native';
import { Lock, Users } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { Icone } from './Icone';

export type OpcaoChave<V extends string> = { v: V; titulo: string; icone?: LucideIcon };

export function EscolhaChave<V extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  nota,
  notaIcone,
  compacta,
}: {
  rotulo: string;
  opcoes: OpcaoChave<V>[];
  valor: V;
  aoMudar: (v: V) => void;
  /* o que acontece com a escolha de agora, em palavras simples */
  nota?: string;
  notaIcone?: LucideIcon;
  /* 4 nomes curtos cabem dividindo a largura, sem ícone: nenhum fica escondido na borda (DEC-M-256) */
  compacta?: boolean;
}) {
  const { cores } = useSeda();
  const rola = opcoes.length > 3 && !compacta;
  const botoes = opcoes.map(o => {
    const sel = o.v === valor;
    const Ic = compacta ? undefined : o.icone;
    return (
      <Pressable
        key={o.v}
        accessibilityRole="radio"
        accessibilityState={{ selected: sel }}
        accessibilityLabel={`${rotulo}: ${o.titulo}`}
        onPress={() => aoMudar(o.v)}
        style={({ pressed }) => [s.opcao, rola ? s.opcaoRola : s.opcaoDivide, compacta && s.opcaoCompacta, sel && { backgroundColor: cores.acao }, pressed && { opacity: 0.7 }]}>
        {Ic ? <Icone icone={Ic} tamanho={18} corSeda={sel ? cores['acao-texto'] : cores.texto} /> : null}
        <Text style={[s.texto, { color: sel ? cores['acao-texto'] : cores.texto }, sel && s.textoSel]} numberOfLines={1}>
          {o.titulo}
        </Text>
      </Pressable>
    );
  });
  const NotaIc = notaIcone;
  return (
    <View style={s.bloco}>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{rotulo}</Text>
      <View style={[s.trilho, { backgroundColor: cores.superficie, borderColor: cores.borda }]} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
        {rola ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fileira}>
            {botoes}
          </ScrollView>
        ) : (
          botoes
        )}
      </View>
      {nota ? (
        <View style={s.nota} accessibilityLiveRegion="polite">
          {NotaIc ? <Icone icone={NotaIc} tamanho={15} corSeda={cores['texto-suave']} /> : null}
          <Text style={[s.notaTexto, { color: cores['texto-suave'] }]}>{nota}</Text>
        </View>
      ) : null}
    </View>
  );
}

/* A casa | Só eu. Desde que o Homya é só da casa (Gus, 22/12/2026, DEC-M-228: "no Homya tudo será compartilhado"), não aparece mais:
   tudo nasce da casa. Os formulários ainda passam o valor (sempre "A casa"); a peça fica para não mexer em cada um de uma vez. */
export function ChaveQuemVe(_p: {
  soEu: boolean;
  aoMudar: (soEu: boolean) => void;
  rotulo?: string;
  notaCasa?: string;
  notaEu?: string;
}) {
  return null;
}

/* a chave antiga (antes da DEC-M-228), guardada para quando o Nivo tiver a mesma escolha */
export function ChaveQuemVeAntiga({
  soEu,
  aoMudar,
  rotulo = 'Quem vê',
  notaCasa = 'Todos da casa veem.',
  notaEu = 'Só você vê. A casa não fica sabendo.',
}: {
  soEu: boolean;
  aoMudar: (soEu: boolean) => void;
  rotulo?: string;
  notaCasa?: string;
  notaEu?: string;
}) {
  return (
    <EscolhaChave<'casa' | 'eu'>
      rotulo={rotulo}
      opcoes={[
        { v: 'casa', titulo: 'A casa', icone: Users },
        { v: 'eu', titulo: 'Só eu', icone: Lock },
      ]}
      valor={soEu ? 'eu' : 'casa'}
      aoMudar={v => aoMudar(v === 'eu')}
      nota={soEu ? notaEu : notaCasa}
      notaIcone={soEu ? Lock : Users}
    />
  );
}

/* o botão de criar diz só "Criar": quem vê já está no alto da janela (pente fino de UX, Gus 13/12/2026) */
const s = StyleSheet.create({
  bloco: { marginBottom: ESPACO_SEDA[4] },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(14), marginBottom: ESPACO_SEDA[2], marginLeft: 2 },
  trilho: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  fileira: { gap: 6 },
  opcao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, borderRadius: RAIO_SEDA.pilula },
  opcaoDivide: { flex: 1, paddingHorizontal: 8 },
  opcaoCompacta: { paddingHorizontal: 2 },
  opcaoRola: { paddingHorizontal: 16 },
  texto: { fontFamily: FONTE.media, fontSize: tam(16) },
  textoSel: { fontFamily: FONTE.semi },
  nota: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: ESPACO_SEDA[2], marginLeft: 4 },
  notaTexto: { flex: 1, fontFamily: FONTE.regular, fontSize: tam(13), lineHeight: tam(18) },
});
