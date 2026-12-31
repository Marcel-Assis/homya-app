/* A casa que acende: a vitrine da tela do Plus (Marcel, 31/12/2026, DEC-M-264: "mostrar o que o usuário está perdendo e o que ele pode
   ganhar com o Plus"). Uma casa à noite em que cada janela é uma pergunta de quem mora junto. No Grátis, a janela fica apagada, com a
   pergunta em aberto; no Plus, acende na cor da área, com a resposta. A Mya mora no sótão e acende junto. Abre no Grátis e acende sozinha
   uma vez; a pessoa troca quando quiser. É sempre um exemplo, com a Bia e o Rafa dos prints: nunca põe número inventado (menos ainda uma
   dívida) no nome de quem mora na casa. Os números de verdade vêm logo abaixo, em "Na sua casa, hoje" (NumerosDaCasa).
   É sempre noite, nos dois temas (coresSeda('escuro')): é a luz das janelas que conta a história. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Mya } from '@/components/ui/mya';
import { MOV, useMenosMovimento } from '@/components/ui/Movimento';
import { CORES_DAS_JANELAS } from '@/dados/regras/resultadoPlus';
import { ESPACO_SEDA, RAIO_SEDA, coresSeda, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const NOITE = coresSeda('escuro');
/* sobre a janela acesa, a letra é a escura do botão claro (acao-texto): passa de 7:1 em todas as cores daqui (__tests__/seda.test.ts) */
const TINTA = NOITE['acao-texto'];
const ESPERA_PARA_ACENDER = 1300; // dá tempo de ler as perguntas antes de a luz chegar
const ENTRE_JANELAS = 140;
const PARTE_DO_MERCADO = '69%'; // 620 de 900
const PARTE_DA_BIA = 22; // 22 e 20 tarefas

export type EstadoDaCasa = 'gratis' | 'plus';

/* uma janela: a pergunta apagada por baixo e a resposta acesa por cima, na mesma caixa (a acesa dá a altura) */
function Janela({ i, cor, acesa, pergunta, children }: { i: number; cor: CorSeda; acesa: boolean; pergunta: string; children: ReactNode }) {
  const luz = useSharedValue(acesa ? 1 : 0);
  useEffect(() => {
    luz.value = withDelay(acesa ? i * ENTRE_JANELAS : 0, withTiming(acesa ? 1 : 0, { duration: MOV.lento, easing: MOV.saida }));
  }, [acesa, i, luz]);
  const deLuz = useAnimatedStyle(() => ({ opacity: luz.value }));
  const dePergunta = useAnimatedStyle(() => ({ opacity: 1 - luz.value }));
  return (
    <View style={[s.janela, { backgroundColor: NOITE.fundo, borderColor: NOITE.borda }]}>
      <Animated.View style={[StyleSheet.absoluteFill, s.apagada, dePergunta]}>
        <Text style={[s.pergunta, { color: NOITE['texto-suave'] }]}>{pergunta}</Text>
      </Animated.View>
      <Animated.View style={[s.acesa, { backgroundColor: NOITE[cor] }, deLuz]}>{children}</Animated.View>
    </View>
  );
}

const Rotulo = ({ children }: { children: string }) => <Text style={s.rotulo}>{children}</Text>;
const Resposta = ({ children }: { children: string }) => <Text style={s.resposta}>{children}</Text>;
const Detalhe = ({ children }: { children: string }) => <Text style={s.detalhe}>{children}</Text>;

const FAXINA = ['Banheiro · Bia', 'Cozinha · Rafa', 'Aspirar · Bia', 'Lixo · Rafa'];

const LEITURA: Record<EstadoDaCasa, string> = {
  gratis: 'Exemplo de casa no Grátis, com as perguntas em aberto: quanto ainda dá para gastar no mercado? Da quarta conta em diante, quem lança todo mês? Quem fez mais? O café subiu? Quem monta a faxina?',
  plus: 'Exemplo da mesma casa com o Plus: no mercado sobram 280 reais; todas as contas voltam sozinhas; Bia fez 22 tarefas e Rafa, 20; o café subiu 8 por cento; a Mya montou a faxina de sábado, dividida entre os dois.',
};

export function CasaAcesa({ jaTem }: { jaTem: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const menos = useMenosMovimento();
  const [estado, setEstado] = useState<EstadoDaCasa>(jaTem ? 'plus' : 'gratis');
  const tocou = useRef(false);
  const acesa = estado === 'plus';
  useEffect(() => {
    if (jaTem) return;
    const t = setTimeout(() => !tocou.current && setEstado('plus'), menos ? 0 : ESPERA_PARA_ACENDER);
    return () => clearTimeout(t);
  }, [jaTem, menos]);
  const brilho = useSharedValue(acesa ? 1 : 0);
  useEffect(() => {
    brilho.value = withTiming(acesa ? 1 : 0, { duration: acesa ? ENTRE_JANELAS * 6 : MOV.lento, easing: MOV.saida });
  }, [acesa, brilho]);
  const doBrilho = useAnimatedStyle(() => ({ opacity: brilho.value }));
  const trocar = (e: EstadoDaCasa) => {
    tocou.current = true;
    setEstado(e);
  };
  return (
    <View style={[s.noite, { backgroundColor: NOITE.fundo, borderColor: NOITE.borda }]}>
      {/* a luz que vaza da casa quando ela acende */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, doBrilho]}>
        <Svg width="100%" height="100%" viewBox="0 0 360 560" preserveAspectRatio="xMidYMin slice">
          <Defs>
            <RadialGradient id={`${id}luz`} cx="180" cy="170" r="300" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={NOITE.ok} stopOpacity={0.42} />
              <Stop offset="0.55" stopColor={NOITE['cat-compras']} stopOpacity={0.12} />
              <Stop offset="1" stopColor={NOITE.fundo} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="360" height="560" fill={`url(#${id}luz)`} />
        </Svg>
      </Animated.View>

      <View style={[s.chave, { backgroundColor: NOITE.superficie }]} accessibilityRole="radiogroup" accessibilityLabel="Ver a casa">
        {(
          [
            ['gratis', 'No Grátis'],
            ['plus', 'Com o Plus'],
          ] as const
        ).map(([e, nome]) => {
          const on = estado === e;
          return (
            <Pressable
              key={e}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => trocar(e)}
              style={({ pressed }) => [s.opcao, on && { backgroundColor: NOITE.acao }, pressed && { opacity: 0.7 }]}>
              <Text style={[s.opcaoTexto, { color: on ? TINTA : NOITE['texto-suave'] }]}>{nome}</Text>
            </Pressable>
          );
        })}
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={LEITURA[estado]}>
        <View style={s.telhado} importantForAccessibility="no-hide-descendants">
          <Svg width="100%" height="100%" viewBox="0 0 320 112">
            {(
              [
                [26, 30, 1.2],
                [66, 12, 0.9],
                [282, 22, 1.2],
                [302, 58, 0.9],
                [14, 66, 0.9],
              ] as const
            ).map(([x, y, r]) => (
              <Circle key={x} cx={x} cy={y} r={r} fill={NOITE['texto-suave']} />
            ))}
            <Path d="M236 22 h22 v44 h-22 Z" fill={NOITE['superficie-2']} />
            <Path d="M6 112 Q0 112 5 107 L150 8 Q160 1 170 8 L315 107 Q320 112 314 112 Z" fill={NOITE['superficie-2']} />
          </Svg>
          <View style={s.sotao}>
            <View style={[s.olho, { backgroundColor: NOITE.fundo, borderColor: NOITE.borda }]}>
              <Mya tamanho={tam(76)} acesa={acesa} humor={null} />
            </View>
          </View>
        </View>
        <View style={[s.casa, { backgroundColor: NOITE.superficie }]} importantForAccessibility="no-hide-descendants">
          <View style={s.andar}>
            <Janela i={1} cor={CORES_DAS_JANELAS[0]} acesa={acesa} pergunta="Quanto ainda dá para gastar no mercado?">
              <Rotulo>Sobram no mercado</Rotulo>
              <Resposta>R$&nbsp;280</Resposta>
              <View style={s.trilho}>
                <View style={[s.cheio, { width: PARTE_DO_MERCADO }]} />
              </View>
              <Detalhe>R$ 620 de R$ 900</Detalhe>
            </Janela>
            <Janela i={2} cor={CORES_DAS_JANELAS[1]} acesa={acesa} pergunta="Da 4ª conta em diante, quem lança todo mês?">
              <Rotulo>Contas</Rotulo>
              <Resposta>Já no mês</Resposta>
              <Detalhe>Aluguel, luz, internet e o resto voltam sozinhos</Detalhe>
            </Janela>
          </View>
          <View style={s.andar}>
            <Janela i={3} cor={CORES_DAS_JANELAS[2]} acesa={acesa} pergunta="Afinal, quem fez mais na casa?">
              <Rotulo>Tarefas</Rotulo>
              <Resposta>Quase igual</Resposta>
              <View style={s.dupla}>
                <View style={[s.metade, { flex: PARTE_DA_BIA, backgroundColor: TINTA }]} />
                <View style={[s.metade, s.vazada, { flex: 42 - PARTE_DA_BIA }]} />
              </View>
              <Detalhe>Bia 22, Rafa 20</Detalhe>
            </Janela>
            <Janela i={4} cor={CORES_DAS_JANELAS[3]} acesa={acesa} pergunta="O café subiu ou é impressão?">
              <Rotulo>Café 500 g</Rotulo>
              <Resposta>Subiu 8%</Resposta>
              <Detalhe>De R$&nbsp;19,90 para R$&nbsp;21,50 desde a última compra</Detalhe>
            </Janela>
          </View>
          <Janela i={5} cor={CORES_DAS_JANELAS[4]} acesa={acesa} pergunta="E quem monta a faxina de sábado?">
            <Rotulo>Mya</Rotulo>
            <Resposta>Faxina de sábado montada</Resposta>
            <View style={s.faxina}>
              {FAXINA.map(f => (
                <Text key={f} style={[s.detalhe, s.item]}>
                  {f}
                </Text>
              ))}
            </View>
          </Janela>
        </View>
      </View>

      <Text style={[s.nota, { color: NOITE['texto-suave'] }]}>Casa de exemplo. No Grátis, vocês seguem anotando tarefas, compras, contas e gastos.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  noite: { borderRadius: tam(28), borderWidth: 1, overflow: 'hidden', paddingHorizontal: ESPACO_SEDA[3], paddingTop: ESPACO_SEDA[4], paddingBottom: ESPACO_SEDA[4] },
  telhado: { width: '100%', aspectRatio: 320 / 112 },
  sotao: { position: 'absolute', left: 0, right: 0, bottom: tam(4), alignItems: 'center' },
  olho: { width: tam(84), height: tam(84), borderRadius: tam(42), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  casa: { marginHorizontal: tam(8), padding: ESPACO_SEDA[2], gap: ESPACO_SEDA[2], borderBottomLeftRadius: tam(14), borderBottomRightRadius: tam(14) },
  andar: { flexDirection: 'row', gap: ESPACO_SEDA[2] },
  janela: { flex: 1, borderRadius: tam(12), borderWidth: 1, overflow: 'hidden' },
  apagada: { padding: ESPACO_SEDA[3], justifyContent: 'center' },
  pergunta: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  acesa: { flexGrow: 1, padding: ESPACO_SEDA[3], minHeight: tam(118) },
  rotulo: { fontSize: tam(14), lineHeight: tam(18), fontFamily: FONTE.semi, color: TINTA },
  resposta: { fontSize: tam(23), lineHeight: tam(28), letterSpacing: -tam(0.6), fontFamily: FONTE.forte, color: TINTA, marginTop: tam(2) },
  detalhe: { fontSize: tam(14), lineHeight: tam(18), fontFamily: FONTE.media, color: TINTA, marginTop: tam(6) },
  trilho: { height: tam(8), borderRadius: tam(4), borderWidth: 1.5, borderColor: TINTA, overflow: 'hidden', marginTop: tam(8) },
  cheio: { height: '100%', backgroundColor: TINTA },
  dupla: { flexDirection: 'row', gap: tam(3), marginTop: tam(8) },
  metade: { height: tam(8), borderRadius: tam(4) },
  vazada: { borderWidth: 1.5, borderColor: TINTA },
  faxina: { flexDirection: 'row', flexWrap: 'wrap', marginTop: tam(2) },
  item: { width: '50%', marginTop: tam(3) },
  chave: { flexDirection: 'row', alignSelf: 'center', borderRadius: RAIO_SEDA.pilula, padding: tam(4), marginBottom: ESPACO_SEDA[5] },
  opcao: { minHeight: ESPACO_SEDA.toque, paddingHorizontal: ESPACO_SEDA[6], borderRadius: RAIO_SEDA.pilula, alignItems: 'center', justifyContent: 'center' },
  opcaoTexto: { fontSize: tam(16), fontFamily: FONTE.semi },
  nota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, textAlign: 'center', marginTop: ESPACO_SEDA[3], paddingHorizontal: ESPACO_SEDA[2] },
});
