/* As peças do cartão da IA com escolhas (Gus 10/12/2026, print 8-ia-proposta): as pílulas de "Quando", "Quem faz", "Quem paga"…
   e a marca redonda à direita de cada item (marcada entra no Aplicar; desmarcada fica de fora). As regras ficam em
   src/dados/regras/escolhasDoCartao.ts; aqui só a tela. */
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { FichasSeda } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { escolhasDe, valorComum, type CasaDoCartao, type Escolha } from '@/dados/regras/escolhasDoCartao';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

type Args = Record<string, unknown>;

/** Os nomes da casa para as pílulas: o meu e os de quem mora comigo (o servidor confere cada nome ao aplicar). */
export function useCasaDoCartao(): CasaDoCartao {
  const { dados, eu } = useDados();
  return useMemo(() => {
    const meu = dados.membros.find(m => m.user_id === eu)?.display_name?.trim() || 'eu';
    const outros = dados.membros.filter(m => m.user_id !== eu && m.display_name?.trim()).map(m => m.display_name.trim());
    return { eu: meu, outros: [...new Set(outros)].slice(0, 5) };
  }, [dados.membros, eu]);
}

/** As escolhas de um tipo de proposta (nenhuma quando o pacote mistura tipos). */
export function useEscolhas(bloco: string | null, propostas: Args[]) {
  const casa = useCasaDoCartao();
  return useMemo(() => (bloco && propostas.length ? escolhasDe(bloco, casa, propostas) : []), [bloco, propostas, casa]);
}

export function Escolhas({ escolhas, propostas, aoEscolher }: { escolhas: Escolha[]; propostas: Args[]; aoEscolher: (e: Escolha, v: string) => void }) {
  const { cores } = useSeda();
  if (!escolhas.length) return null;
  return (
    <View style={s.grupo}>
      {escolhas.map(e => (
        <View key={e.chave} style={s.escolha}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{e.rotulo}</Text>
          <FichasSeda opcoes={e.opcoes} valor={valorComum(e, propostas)} aoMudar={v => aoEscolher(e, v)} rotulo={e.rotulo} />
        </View>
      ))}
    </View>
  );
}

/** A marca redonda da direita (Seda: o check fica à direita). Cheia = entra no Aplicar. */
export function Marca({ dentro, rotulo, aoTocar, feita }: { dentro: boolean; rotulo: string; aoTocar?: () => void; feita?: boolean }) {
  const { cores } = useSeda();
  const bola = (
    <View
      style={[
        s.bola,
        feita ? { backgroundColor: cores['ok-fundo'] } : dentro ? { backgroundColor: cores.acao } : { borderWidth: 1.5, borderColor: cores.borda },
      ]}>
      {feita ? <Check color={cores.ok} size={tam(16)} strokeWidth={2.6} /> : dentro ? <Check color={cores['acao-texto']} size={tam(16)} strokeWidth={2.6} /> : null}
    </View>
  );
  if (!aoTocar) return <View style={s.toque}>{bola}</View>;
  return (
    <Pressable onPress={aoTocar} accessibilityRole="checkbox" accessibilityState={{ checked: dentro }} accessibilityLabel={rotulo} hitSlop={4} style={s.toque}>
      {bola}
    </Pressable>
  );
}

const s = StyleSheet.create({
  grupo: { gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  escolha: { gap: ESPACO_SEDA[2] },
  rotulo: { fontSize: tam(14), fontFamily: FONTE.regular },
  toque: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center', marginRight: -tam(8) },
  bola: { width: tam(26), height: tam(26), borderRadius: tam(13), alignItems: 'center', justifyContent: 'center' },
});
