/* A cena do alto da entrada (Marcel, 31/12/2026: "a tela inicial também precisa melhorar"): as perguntas que toda casa faz no grupo
   e, em cima de cada uma, o Homya respondendo, com os mesmos cartões dos prints das lojas. Entra uma vez, na ordem da conversa
   (a pergunta, depois a resposta), e para; com "reduzir movimento" já nasce pronta. Mostra quantos pares couberem no espaço que
   sobra entre o título e os botões, de 1 a 3, para os botões nunca saírem da tela.
   É uma figura: o leitor de tela lê uma frase só e o toque não faz nada. */
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { SIMBOLO_H } from '@/components/Logo';
import { MOV } from '@/components/ui/Movimento';
import { CENA_SEDA, coresSeda, ESPACO_SEDA, RAIO_SEDA, type CorSeda, type ModoSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* os cartões são claros nos dois temas, como um aviso que chega por cima da tela */
const papel = coresSeda('claro');

export const CONVERSA_DA_ENTRADA: { pergunta: string; titulo: string; detalhe: string; faixa?: CorSeda }[] = [
  { pergunta: 'Alguém pagou a luz?', titulo: 'Ana pagou: Luz', detalhe: 'R$ 182,40. Uma conta a menos este mês.' },
  { pergunta: 'De quem é a louça hoje?', titulo: 'Lavar a louça', detalhe: 'Rafa hoje, Ana amanhã.', faixa: 'cat-limpeza' },
  { pergunta: 'Acabou o café!', titulo: 'Café, 500 g', detalhe: 'Já está na lista de todos.', faixa: 'cat-compras' },
];
const ALTURA_DO_PAR = tam(112);
const GIRO = ['-1.6deg', '1.3deg', '-1deg'];
/* o tempo entre um par e outro e entre a pergunta e a resposta */
const PASSO_MS = 420;
const RESPOSTA_MS = 240;

export function CenaDaEntrada({ modo, grande }: { modo: ModoSeda; grande?: boolean }) {
  const [altura, setAltura] = useState(0);
  const c = CENA_SEDA[modo];
  const quantos = grande ? 3 : Math.min(3, Math.max(1, Math.floor(altura / ALTURA_DO_PAR)));
  const pares = altura ? CONVERSA_DA_ENTRADA.slice(0, quantos) : [];
  return (
    <View
      style={[s.area, grande && s.areaGrande]}
      onLayout={e => setAltura(e.nativeEvent.layout.height)}
      pointerEvents="none"
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Exemplos: ${CONVERSA_DA_ENTRADA.map(p => `${p.pergunta} ${p.titulo}. ${p.detalhe}`).join(' ')}`}>
      <View style={[s.pilha, grande && s.pilhaGrande]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {pares.map((p, k) => (
          <View key={p.pergunta} style={{ transform: [{ rotate: GIRO[k] }] }}>
            <Animated.View
              entering={FadeInUp.delay(k * PASSO_MS).duration(MOV.normal)}
              style={[s.balao, k % 2 ? s.balaoDireita : s.balaoEsquerda, { backgroundColor: c.balao }]}>
              <Text style={[s.pergunta, { color: c.balaoTexto }]}>{p.pergunta}</Text>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(k * PASSO_MS + RESPOSTA_MS).duration(MOV.lento)} style={s.cartao}>
              {p.faixa ? <View style={[s.faixa, { backgroundColor: papel[p.faixa] }]} /> : <SimboloDoAviso />}
              <View style={s.textos}>
                <Text style={s.titulo}>{p.titulo}</Text>
                <Text style={s.detalhe}>{p.detalhe}</Text>
              </View>
              {p.faixa ? <Bolinha /> : null}
            </Animated.View>
          </View>
        ))}
      </View>
    </View>
  );
}

/* o ícone do app, como aparece no aviso do celular */
function SimboloDoAviso(): ReactNode {
  return (
    <Svg width={tam(44)} height={tam(44)} viewBox="0 0 100 100">
      <Rect width={100} height={100} rx={22} fill={papel.acao} />
      <Path d={SIMBOLO_H} fill={papel['acao-texto']} transform="translate(11 11) scale(0.78)" />
    </Svg>
  );
}
const Bolinha = () => <View style={s.bolinha} />;

const s = StyleSheet.create({
  area: { flex: 1, minHeight: ALTURA_DO_PAR, justifyContent: 'center' },
  areaGrande: { flex: 0, minHeight: ALTURA_DO_PAR * 3 + ESPACO_SEDA[4] * 2 },
  pilha: { gap: ESPACO_SEDA[3], width: '100%', maxWidth: 420, alignSelf: 'center' },
  pilhaGrande: { alignSelf: 'flex-start' },
  balao: { paddingHorizontal: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[2], paddingBottom: ESPACO_SEDA[2] + tam(10), borderRadius: tam(18) },
  balaoEsquerda: { alignSelf: 'flex-start', marginLeft: ESPACO_SEDA[2] },
  balaoDireita: { alignSelf: 'flex-end', marginRight: ESPACO_SEDA[2] },
  pergunta: { fontFamily: FONTE.media, fontSize: tam(16), lineHeight: tam(21) },
  /* o cartão cobre o pé da pergunta: a resposta chega por cima */
  cartao: {
    marginTop: -tam(10), flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3],
    padding: ESPACO_SEDA[3], paddingRight: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.cartao, backgroundColor: papel.superficie,
    boxShadow: `0 10px 24px ${papel.veu.slice(0, 7)}40`,
  },
  faixa: { width: RAIO_SEDA.faixa, height: tam(40), borderRadius: RAIO_SEDA.faixa, marginLeft: ESPACO_SEDA[1] },
  textos: { flex: 1 },
  titulo: { fontFamily: FONTE.semi, fontSize: tam(18), lineHeight: tam(23), color: papel.texto },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(20), color: papel['texto-suave'] },
  bolinha: { width: tam(24), height: tam(24), borderRadius: tam(12), borderWidth: 1.5, borderColor: papel['texto-suave'] },
});
