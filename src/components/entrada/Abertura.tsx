/* A abertura antes de entrar (Gus, 05/12/2026, boas-vindas inspiradas no Bevel; prints em project-files/boas-vindas-bevel):
   cinco cartões que deslizam, um por assunto da casa, com "Continuar" e os pontos embaixo e "Já tenho conta" para quem só quer entrar.
   As tarefas vêm primeiro (Gus: "tarefas da casa é o principal, junto com dinheiro"), depois contas, compras, o orçamento e a IA.
   Aparece uma vez por aparelho (ABERTURA_VISTA) e nunca para quem já entrou aqui. Os nomes dos exemplos são de mentira (Bia e Léo). */
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';

import { Botao, CartaoVidro, LinhaAgenda, Texto } from '@/components/ui';
import { ExemploDaIa } from '@/components/entrada/ExemploDaIa';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export const ABERTURA_VISTA = 'homya-abertura-vista';
const nada = () => {};

function Linhas({ children, leitura }: { children: ReactNode; leitura: string }) {
  /* o exemplo é uma figura: o leitor de tela lê uma frase só, e o toque não faz nada */
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={leitura} pointerEvents="none" style={{ gap: ESPACO_SEDA[2] }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ gap: ESPACO_SEDA[2] }}>
        {children}
      </View>
    </View>
  );
}

function Orcamento() {
  const { cores } = useSeda();
  const partes: [number, string, string][] = [
    [48, cores['cat-casa'], 'Casa 48%'],
    [22, cores['cat-compras'], 'Mercado 22%'],
    [14, cores['cat-servicos'], 'Serviços 14%'],
    [16, cores.barra, ''],
  ];
  return (
    <Linhas leitura="Exemplo: sobra do mês de 1.240 reais, com o que foi para casa, mercado e serviços; o acerto do mês entre duas pessoas; mercado de 860 reais; 7 de 9 contas pagas.">
      <CartaoVidro solido>
        <View style={{ padding: ESPACO_SEDA[4] }}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Sobra do mês</Text>
          <Text style={[s.grande, { color: cores.texto }]}>R$ 1.240</Text>
          <View style={s.barra}>
            {partes.map(([n, c], k) => (
              <View key={k} style={{ flex: n, backgroundColor: c, borderRadius: 4 }} />
            ))}
          </View>
          <View style={s.legenda}>
            {partes
              .filter(p => p[2])
              .map(([, , l]) => (
                <Text key={l} style={[s.rotulo, { color: cores['texto-suave'] }]}>
                  {l}
                </Text>
              ))}
          </View>
        </View>
      </CartaoVidro>
      <LinhaAgenda semana="" dia="DEZ" categoria="cat-servicos" nome="Acerto de dezembro" detalhe="Bia passa R$ 86,30 para o Léo" feito={false} aoMarcar={nada} />
      <LinhaAgenda semana="" dia="DEZ" categoria="cat-compras" nome="Mercado" detalhe="R$ 860 · 12% a mais que novembro" feito={false} aoMarcar={nada} />
      <LinhaAgenda semana="" dia="DEZ" categoria="cat-casa" nome="Contas pagas" detalhe="7 de 9 · faltam R$ 175,80" feito={false} aoMarcar={nada} />
    </Linhas>
  );
}

/* o exemplo que troca sozinho e, embaixo, mais pedidos do dia a dia da casa */
/* pedidos que dariam trabalho à mão (Gus 06/12/2026: marcar conta paga com a IA é desnecessário) */
const PEDIDOS = [
  'Lixo terça e sexta, revezando entre a gente',
  'Divida o aluguel e o condomínio meio a meio',
  'Monte o orçamento do mês com a nossa renda',
  'Faça a lista do mercado da semana',
  'Monte uma faxina de sábado',
];
function ComAIa() {
  const { cores } = useSeda();
  return (
    <View style={{ gap: ESPACO_SEDA[4] }}>
      <ExemploDaIa />
      <Linhas leitura={`Outros pedidos: ${PEDIDOS.join('; ')}.`}>
        {PEDIDOS.map(p => (
          <View key={p} style={[s.pedido, { borderColor: cores.borda }]}>
            <Sparkles color={cores['texto-suave']} size={tam(16)} strokeWidth={(2 * 24) / tam(16)} />
            <Text style={[s.rotulo, { color: cores.texto, flex: 1 }]} numberOfLines={1}>
              {p}
            </Text>
          </View>
        ))}
      </Linhas>
    </View>
  );
}

type Cartao = { titulo: string; sub: string; figura: ReactNode; ia?: boolean };
/* a IA abre para todos no lançamento (Gus 05/12, com a tela de consentimento e cota de pedidos); falso esconde o cartão dela */
export const IA_NA_ABERTURA = true;
const TODOS_OS_CARTOES: Cartao[] = [
  {
    titulo: 'As tarefas da casa, divididas sem briga.',
    sub: 'Cada tarefa tem dia e a vez de alguém. O Homya reveza sozinho e lembra quem é o próximo.',
    figura: (
      <Linhas leitura="Exemplo: lavar a louça hoje, vez do Léo; tirar o lixo terça e sexta, vez da Bia; limpar o banheiro no sábado, revezando; regar as plantas, feito.">
        <LinhaAgenda semana="" dia="21h" categoria="cat-casa" nome="Lavar a louça" detalhe="vez do Léo" morador={{ iniciais: 'L', n: 2 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="TER" dia="19h" categoria="cat-limpeza" nome="Tirar o lixo" detalhe="ter e sex · vez da Bia" morador={{ iniciais: 'B', n: 1 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="SÁB" dia="" categoria="cat-compras" nome="Limpar o banheiro" detalhe="revezando" feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="QUA" dia="" categoria="cat-servicos" nome="Lavar roupa" detalhe="vez do Léo" morador={{ iniciais: 'L', n: 2 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="SÁB" dia="10h" categoria="cat-limpeza" nome="Varrer a casa" detalhe="vez da Bia" morador={{ iniciais: 'B', n: 1 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="" dia="9h" categoria="cat-servicos" nome="Regar as plantas" detalhe="feito pelo Léo" feito aoMarcar={nada} />
        <LinhaAgenda semana="" dia="8h" categoria="cat-casa" nome="Dar comida ao gato" detalhe="feito pela Bia" feito aoMarcar={nada} />
      </Linhas>
    ),
  },
  {
    titulo: 'Quem paga o quê, sem perguntar.',
    sub: 'Cada conta da casa tem dono e dia. Quando alguém paga, todo mundo fica sabendo.',
    figura: (
      <Linhas leitura="Exemplo: luz de 182 reais e 40 centavos, paga pelo Léo; internet vence amanhã, quem paga é a Bia; aluguel e condomínio divididos em dois; água paga pela Bia; streaming do Léo.">
        <LinhaAgenda semana="DEZ" dia="10" categoria="cat-casa" nome="Luz" detalhe="R$ 182,40 · pago pelo Léo" morador={{ iniciais: 'L', n: 2 }} feito aoMarcar={nada} />
        <LinhaAgenda semana="DEZ" dia="06" categoria="cat-servicos" nome="Internet" detalhe="R$ 119,90 · vence amanhã" morador={{ iniciais: 'B', n: 1 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="DEZ" dia="05" categoria="cat-compras" nome="Aluguel" detalhe="R$ 2.400 · dividido em 2" feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="DEZ" dia="12" categoria="cat-limpeza" nome="Condomínio" detalhe="R$ 650 · metade cada" feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="DEZ" dia="15" categoria="cat-casa" nome="Água" detalhe="R$ 96,30 · paga pela Bia" morador={{ iniciais: 'B', n: 1 }} feito aoMarcar={nada} />
        <LinhaAgenda semana="DEZ" dia="20" categoria="cat-servicos" nome="Streaming" detalhe="R$ 55,90 · Léo" morador={{ iniciais: 'L', n: 2 }} feito={false} aoMarcar={nada} />
      </Linhas>
    ),
  },
  {
    titulo: 'Uma lista de compras para a casa toda.',
    sub: 'Quem está no mercado vê na hora o que falta. Marcou, sumiu da lista de todo mundo.',
    figura: (
      <Linhas leitura="Exemplo: leite, café já comprado, detergente pedido pelo Léo, pão de forma, ovos pedidos pela Bia, arroz já comprado e sabão em pó.">
        <LinhaAgenda semana="" dia="2" categoria="cat-compras" nome="Leite" detalhe="caixas" feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="" dia="1" categoria="cat-compras" nome="Café" feito aoMarcar={nada} />
        <LinhaAgenda semana="" dia="1" categoria="cat-limpeza" nome="Detergente" detalhe="pedido pelo Léo" morador={{ iniciais: 'L', n: 2 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="" dia="1" categoria="cat-compras" nome="Pão de forma" feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="" dia="30" categoria="cat-compras" nome="Ovos" detalhe="pedido pela Bia" morador={{ iniciais: 'B', n: 1 }} feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="" dia="5kg" categoria="cat-compras" nome="Arroz" feito aoMarcar={nada} />
        <LinhaAgenda semana="" dia="1" categoria="cat-limpeza" nome="Sabão em pó" feito={false} aoMarcar={nada} />
      </Linhas>
    ),
  },
  {
    titulo: 'O orçamento do mês, sem planilha.',
    sub: 'Renda, contas e gastos num lugar só. No fim do mês, o acerto entre vocês sai pronto.',
    figura: <Orcamento />,
  },
  {
    titulo: 'Peça com uma frase. O Homya monta.',
    /* a IA é só do Plus (Gus 06/12/2026): o exemplo de cima mostra o que ela faz, e o texto diz como testar */
    sub: 'Escreva do seu jeito e o Homya monta as tarefas, as contas e a lista. Você confere tudo antes de aplicar. A IA vem no Plus, com 14 dias de presente para testar.',
    figura: <ComAIa />,
    ia: true,
  },
];

const CARTOES = TODOS_OS_CARTOES.filter(c => IA_NA_ABERTURA || !c.ia);

export function Abertura({ aoTerminar }: { aoTerminar: (jaTemConta: boolean) => void }) {
  const { cores } = useSeda();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [i, setI] = useState(0);
  const ultimo = i === CARTOES.length - 1;
  const aoParar = (e: NativeSyntheticEvent<NativeScrollEvent>) => setI(Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1)));
  const seguir = () => {
    if (ultimo) return aoTerminar(false);
    rolagem.current?.scrollTo({ x: (i + 1) * width, animated: true });
    setI(i + 1);
  };
  return (
    <View style={{ flex: 1, paddingTop: insets.top + ESPACO_SEDA[6], paddingBottom: insets.bottom + ESPACO_SEDA[4] }}>
      <ScrollView
        ref={rolagem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={aoParar}
        onScrollEndDrag={aoParar}
        style={{ flex: 1 }}>
        {CARTOES.map((c, k) => (
          <ScrollView key={c.titulo} style={{ width }} contentContainerStyle={{ paddingHorizontal: ESPACO_SEDA[4], paddingBottom: ESPACO_SEDA[4] }}>
            <Texto estilo="chamada" accessibilityRole="header" accessibilityLabel={`${c.titulo} ${k + 1} de ${CARTOES.length}`}>
              {c.titulo}
            </Texto>
            <Texto tom="suave" className="mt-2">
              {c.sub}
            </Texto>
            <View style={{ marginTop: ESPACO_SEDA[7] }}>{c.figura}</View>
          </ScrollView>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: ESPACO_SEDA[4] }}>
        <View style={s.pontos} accessible accessibilityLabel={`Cartão ${i + 1} de ${CARTOES.length}`}>
          {CARTOES.map((c, k) => (
            <View key={c.titulo} style={[s.ponto, { backgroundColor: k === i ? cores.texto : cores.barra, width: k === i ? 20 : 7 }]} />
          ))}
        </View>
        <Botao titulo={ultimo ? 'Começar' : 'Continuar'} onPress={seguir} />
        <Botao titulo="Já tenho conta" tipo="texto" onPress={() => aoTerminar(true)} className="mt-1" />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  rotulo: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20) },
  grande: { fontFamily: FONTE.semi, fontSize: tam(36), lineHeight: tam(42), letterSpacing: -tam(1), marginTop: ESPACO_SEDA[1] },
  barra: { flexDirection: 'row', height: 10, gap: 3, marginTop: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.faixa, overflow: 'hidden' },
  legenda: { flexDirection: 'row', justifyContent: 'space-between', marginTop: ESPACO_SEDA[3] },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: 7, marginBottom: ESPACO_SEDA[4] },
  ponto: { height: 7, borderRadius: 4 },
  pedido: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingHorizontal: ESPACO_SEDA[4], minHeight: 40 },
});
