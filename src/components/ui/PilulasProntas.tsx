/* As pílulas prontas (formulários simples, Gus 12/12/2026, DEC-M-116): numa janela de criar ou mudar, só 1 ou 2 campos ficam à vista;
   o resto vem JÁ escolhido em pílulas, todas à vista, em duas colunas da mesma largura (a que sobra ocupa a linha inteira; Marcel 31/12/2026, DEC-M-256), e cada uma diz o que vai acontecer se a pessoa
   só salvar ("Hoje", "Não repete", "Você paga"). Tocar numa abre só aquela escolha, ali embaixo; escolheu, fecha (quem escolhe chama
   `fechar`). Uma pílula "acende" (contorno da cor da casa) quando o que a pessoa escreveu mudou o valor dela. Cores só por token da Seda. */
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { Abre } from './Movimento';

export type PilulaPronta = {
  id: string;
  /* o nome da escolha, para quem usa leitor de tela ("Quando", "Quem faz") */
  rotulo: string;
  /* o valor de agora, em palavras ("Hoje", "Sem hora") */
  valor: string;
  icone: LucideIcon;
  /* o que a pessoa escreveu mudou este valor */
  acende?: boolean;
  /* a escolha que abre embaixo; `fechar` recolhe depois de escolher */
  conteudo: (fechar: () => void) => ReactNode;
};

export function PilulasProntas({ itens, nota }: { itens: (PilulaPronta | null | false)[]; nota?: string }) {
  const { cores } = useSeda();
  const [aberta, setAberta] = useState<string | null>(null);
  const lista = itens.filter((x): x is PilulaPronta => !!x);
  const atual = lista.find(x => x.id === aberta) ?? null;
  return (
    <View style={s.bloco}>
      <View style={s.fileira}>
        {lista.map(p => {
          const sel = p.id === aberta;
          const cor = sel ? cores['acao-texto'] : cores.texto;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ expanded: sel }}
              accessibilityLabel={`${p.rotulo}: ${p.valor}. Toque para mudar`}
              onPress={() => setAberta(x => (x === p.id ? null : p.id))}
              style={({ pressed }) => [
                s.pilula,
                {
                  backgroundColor: sel ? cores.acao : cores.superficie,
                  borderColor: sel ? cores.acao : p.acende ? cores.marca : cores.borda,
                  borderWidth: p.acende && !sel ? 1.5 : 1,
                },
                pressed && { opacity: 0.7 },
              ]}>
              <p.icone color={sel ? cor : cores['texto-suave']} size={16} strokeWidth={2} />
              <Text style={[s.texto, { color: cor }]} numberOfLines={1}>
                {p.valor}
              </Text>
              {sel ? <ChevronUp color={cor} size={16} strokeWidth={2} /> : <ChevronDown color={cores['texto-suave']} size={16} strokeWidth={2} />}
            </Pressable>
          );
        })}
      </View>
      {atual ? (
        <Abre>
          <View style={[s.abre, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>{atual.conteudo(() => setAberta(null))}</View>
        </Abre>
      ) : nota ? (
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>{nota}</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  bloco: { marginBottom: ESPACO_SEDA[4] },
  fileira: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2] },
  pilula: { flexDirection: 'row', alignItems: 'center', gap: 6, flexGrow: 1, flexBasis: '45%', minWidth: 0, minHeight: 44, borderRadius: RAIO_SEDA.pilula, paddingLeft: 14, paddingRight: 12 },
  texto: { flex: 1, fontFamily: FONTE.media, fontSize: tam(15) },
  abre: { marginTop: ESPACO_SEDA[2], borderRadius: 20, borderWidth: 1, paddingTop: ESPACO_SEDA[3], paddingHorizontal: ESPACO_SEDA[3] },
  nota: { fontFamily: FONTE.regular, fontSize: tam(13), lineHeight: tam(18), marginTop: ESPACO_SEDA[2], marginLeft: 2 },
});
