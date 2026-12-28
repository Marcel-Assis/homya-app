/* O campo da Mya no alto das 5 abas (Gus 13/12/2026, DEC-M-171, prints em project-files/mya-no-topo): uma linha fina logo abaixo do
   título, que rola junto com a tela. Mostra só as sugestões da aba ou da página, uma de cada vez, como quem chama: "Mya, o que falta
   hoje?" (Gus 13/12/2026). Sem convite fixo (Gus 14/12/2026, DEC-M-177); cada aba monta as dela com o que a casa já tem.
   O campo é só da Mya (Gus 21/12/2026, DEC-M-215: "como já definimos a adição rápida pelo +, esse campo pode ser característico da
   Mya"): anotar rápido é pelo +, e o campo deixou de anotar sozinho (o DEC-M-189 ficou para trás). À esquerda, a Mya; o toque no
   campo abre o chat pronto para escrever; o microfone (quando o aparelho transcreve a fala e a aba passa aoFalar) abre o chat já
   ouvindo. No Grátis, no lugar do campo, fica o BannerDaMya (TelaSeda).
   A frase não troca sozinha (Marcel 21/12/2026, DEC-M-221, heurística 8: o texto mexendo no ponto mais visível da tela disputa a atenção):
   muda a cada vez que a aba ou a página abre, e só entram as que cabem numa linha (`frasesDoCampo`).
   Desde 28/12/2026 (Gus, prévia 4b-hoje-previa): cantos de 16 px e o brilho translúcido girando em volta (BordaQueGira), no lugar
   do contorno verde. */

import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mic } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { falaDisponivel } from '@/dados/fala';
import { frasesDoCampo } from '@/dados/regras/myaDasPaginas';
import { MarcaIA } from './MarcaIA';
import { useMenosMovimento } from './Movimento';
import { BordaQueGira } from './Seda';

/* a altura do campo: uma linha, com folga para o toque de 44 px */
export const ALTURA_DO_CAMPO_MYA = 48;
const RAIO_CAMPO = 16;

export function CampoMya({ sugestoes, aoTocar, aoFalar }: { sugestoes: string[]; aoTocar: () => void; aoFalar?: () => void }) {
  const { cores, caderno } = useSeda();
  const menos = useMenosMovimento();
  const [i, setI] = useState(-1);
  const [fala] = useState(falaDisponivel);
  const [t, setT] = useState({ w: 0, h: 0 });
  const frases = frasesDoCampo(sugestoes);
  const n = frases.length;
  /* uma frase nova a cada vez que a tela ganha o foco (abrir a aba ou voltar a ela); com "reduzir movimento", fica a primeira */
  useFocusEffect(useCallback(() => setI(x => (menos ? 0 : x + 1)), [menos]));
  const atual = frases[Math.max(0, i) % n];
  const tamIcone = tam(20);
  return (
    /* no Caderno, uma linha de texto sem caixa: a Mya, a sugestão em cinza e o microfone (DEC-M-243) */
    <View
      onLayout={e => setT({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={[s.campo, caderno ? s.campoCaderno : { backgroundColor: cores.superficie }]}>
      {caderno ? null : <BordaQueGira w={t.w} h={t.h} raio={RAIO_CAMPO} parada={menos} />}
      <Pressable
        onPress={aoTocar}
        accessibilityRole="search"
        accessibilityLabel={`Pedir à Mya. Exemplo: ${frases[0]}`}
        accessibilityHint="Abre a conversa com a Mya"
        style={[s.toque, caderno && s.toqueCaderno]}>
        <MarcaIA tamanho={14} parada={menos} />
        <Text numberOfLines={1} style={[s.texto, { color: cores['texto-suave'] }]}>
          {atual}
        </Text>
      </Pressable>
      {aoFalar && fala ? (
        <Pressable onPress={aoFalar} accessibilityRole="button" accessibilityLabel="Falar com a Mya" hitSlop={4} style={s.mic}>
          <Mic color={cores['texto-suave']} size={tamIcone} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  campo: { minHeight: ALTURA_DO_CAMPO_MYA, borderRadius: RAIO_CAMPO, flexDirection: 'row', alignItems: 'center', paddingRight: ESPACO_SEDA[1] },
  toque: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingLeft: ESPACO_SEDA[3] },
  texto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  campoCaderno: { borderWidth: 0, paddingRight: 0 },
  toqueCaderno: { paddingLeft: 0 },
  mic: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
