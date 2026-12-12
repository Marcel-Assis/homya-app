/* A aba vazia que ensina o primeiro passo com um botão só (Gus 12/12/2026, prints ambientar-abas, 6-telas-vazias-v2), na Seda: um
   ícone, o título, uma frase do que vai aparecer ali, o botão e, com a Mya liberada, a frase para pedir a ela. Some sozinha assim
   que a pessoa cria a primeira coisa (quem decide é a tela). O Vazio (ui/Vazio.tsx) segue nas telas do Suave. */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';

import { useIALiberada } from '@/dados/homya2';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { AlvoPasseio } from './Passeio';
import { BotaoSeda } from './Seda';

type Props = {
  icone: LucideIcon;
  titulo: string;
  texto: string;
  botao: { titulo: string; aoTocar: () => void };
  /* pílulas de exemplo, numa linha só que rola (tocar uma chama aoExemplo) */
  exemplos?: string[];
  aoExemplo?: (e: string) => void;
  /* a frase de exemplo para a Mya; tocar abre o pedido já escrito ('eu': o que ela criar nasce só da pessoa) */
  pedido?: string;
  pedidoDe?: 'eu';
  /* o nome do botão no passeio da aba (ui/Passeio.tsx) */
  alvo?: string;
  children?: ReactNode;
};

export function VazioSeda({ icone: I, titulo, texto, botao, exemplos, aoExemplo, pedido, pedidoDe, alvo }: Props) {
  const { cores } = useSeda();
  const router = useRouter();
  const liberada = useIALiberada();
  return (
    <View style={s.caixa}>
      <I color={cores['texto-suave']} size={tam(32)} strokeWidth={2} />
      <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
        {titulo}
      </Text>
      <Text style={[s.texto, { color: cores['texto-suave'] }]}>{texto}</Text>
      {exemplos?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.exemplos} contentContainerStyle={s.exemplosDentro}>
          {exemplos.map(e => (
            <Pressable
              key={e}
              disabled={!aoExemplo}
              accessibilityRole={aoExemplo ? 'button' : 'text'}
              onPress={() => aoExemplo?.(e)}
              style={({ pressed }) => [s.exemplo, { borderColor: cores.borda }, pressed && { opacity: 0.6 }]}>
              <Text style={[s.exemploTexto, { color: cores.texto }]}>{e}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <AlvoPasseio nome={alvo}>
        <View style={s.botao}>
          <BotaoSeda titulo={botao.titulo} onPress={botao.aoTocar} />
        </View>
      </AlvoPasseio>
      {liberada && pedido ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pedir à Mya: ${pedido}`}
          onPress={() => router.push({ pathname: '/pedir', params: { pedido, vez: String(Date.now()), ...(pedidoDe ? { de: pedidoDe } : {}) } })}
          style={s.pedido}>
          <Text style={[s.pedidoTexto, { color: cores.texto }]}>{`Ou peça à Mya: “${pedido}”`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  caixa: { alignItems: 'center', paddingVertical: ESPACO_SEDA[4], paddingHorizontal: ESPACO_SEDA[2] },
  titulo: { fontSize: tam(17), fontFamily: FONTE.semi, marginTop: ESPACO_SEDA[2], textAlign: 'center' },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1], textAlign: 'center' },
  exemplos: { alignSelf: 'stretch', marginTop: ESPACO_SEDA[4], flexGrow: 0 },
  exemplosDentro: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[1], flexGrow: 1, justifyContent: 'center' },
  exemplo: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center', borderWidth: 1, borderRadius: 999, paddingHorizontal: ESPACO_SEDA[4] },
  exemploTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
  /* o botão do tamanho do texto, no meio (o BotaoSeda estica: a largura vem daqui) */
  botao: { flexDirection: 'row', minWidth: tam(220), marginTop: ESPACO_SEDA[4] },
  pedido: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center', marginTop: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[2] },
  pedidoTexto: { fontSize: tam(14), fontFamily: FONTE.regular, textAlign: 'center' },
});
