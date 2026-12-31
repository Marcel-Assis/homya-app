/* As cenas da tela do Plus (Marcel, 31/12/2026, DEC-M-265): "marketing visual, igual as telas das lojas" e "mostre bem que resolverá as
   maiores dores dos usuários com as funções do Plus". Cada cena é um cartaz: em cima, a dor na fala de quem mora junto (um balão); no meio,
   a promessa em duas frases; embaixo, a função do Plus que resolve, com a tela de verdade no celular e o recorte dela ampliado.
   Só entra função que é do Plus (TABELA_PLANOS); o que o Grátis já faz não se vende aqui. É sempre a casa de exemplo dos prints das lojas
   (Bia, Rafa e Ana), dito embaixo das cenas: nunca um número inventado no nome de quem mora na casa.
   As telas dos celulares são capturas do app (assets/images/plus); mudou muito uma tela, capture de novo. */
import { useEffect, useId, type ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { ArrowRight, Check, TrendingDown, TrendingUp } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Mya } from '@/components/ui/mya';
import { MOV, useMenosMovimento } from '@/components/ui/Movimento';
import { CENAS, PECAS_DA_CENA as P, type TomDaCena } from '@/tema/cenas';
import { ESPACO_SEDA, coresSeda, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* os recortes são claros nos dois temas, como a tela que está no celular */
const C = coresSeda('claro');
const TELAS = {
  financas: { fonte: require('../../../assets/images/plus/financas.webp'), forma: 780 / 1160 },
  quemfez: { fonte: require('../../../assets/images/plus/quemfez.webp'), forma: 780 / 1100 },
  mercado: { fonte: require('../../../assets/images/plus/mercado.webp'), forma: 780 / 1000 },
} as const;

/* ---------- as peças ---------- */

function Fundo({ tom }: { tom: TomDaCena }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = CENAS[tom];
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={`l${id}`} x1="0.2" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor={c.de} />
          <Stop offset="1" stopColor={c.ate} />
        </LinearGradient>
        <RadialGradient id={`r${id}`} cx={c.ondeALuz[0]} cy={c.ondeALuz[1]} rx="85" ry="52" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c.luz} stopOpacity="1" />
          <Stop offset="1" stopColor={c.luz} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#l${id})`} />
      <Rect width="100" height="100" fill={`url(#r${id})`} />
    </Svg>
  );
}

/* a dor, na fala de quem mora junto; o rabinho do balão é o canto reto */
const Dor = ({ children, meu }: { children: string; meu?: boolean }) => (
  <View style={[s.balao, meu ? s.balaoMeu : s.balaoDele]}>
    <Text style={s.balaoTexto}>{children}</Text>
  </View>
);

function Celular({ tela, largura = '80%' }: { tela: keyof typeof TELAS; largura?: `${number}%` }) {
  return (
    <View style={[s.celular, { width: largura }]}>
      <Image source={TELAS[tela].fonte} style={{ width: '100%', aspectRatio: TELAS[tela].forma }} contentFit="cover" accessible={false} />
    </View>
  );
}

/* um recorte ampliado, branco, com sombra e um pouco inclinado */
const Recorte = ({ giro, style, children }: { giro: number; style?: StyleProp<ViewStyle>; children: ReactNode }) => (
  <View style={[s.recorte, { transform: [{ rotate: `${giro}deg` }] }, style]}>{children}</View>
);

function Rosto({ nome, cor }: { nome: string; cor: CorSeda }) {
  return (
    <View style={[s.rosto, { backgroundColor: C[cor] }]}>
      <Text style={s.rostoLetra}>{nome[0]}</Text>
    </View>
  );
}

const Barra = ({ parte, cor }: { parte: number; cor: CorSeda }) => (
  <View style={s.trilho}>
    <View style={[s.cheio, { width: `${parte * 100}%`, backgroundColor: C[cor] }]} />
  </View>
);

/* entra uma vez, subindo e se inclinando; com "reduzir movimento", já aparece no lugar */
function Chega({ espera, children, style }: { espera: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const menos = useMenosMovimento();
  const v = useSharedValue(menos ? 1 : 0);
  useEffect(() => {
    v.value = menos ? 1 : withDelay(espera, withTiming(1, { duration: MOV.lento, easing: MOV.saida }));
  }, [espera, menos, v]);
  const anima = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 28 }] }));
  return <Animated.View style={[style, anima]}>{children}</Animated.View>;
}

function Cartaz({ tom, dor, titulo, suave, texto, leitura, children }: { tom: TomDaCena; dor?: string; titulo: string; suave: string; texto?: string; leitura: string; children: ReactNode }) {
  const c = CENAS[tom];
  /* no celular estreito, o título encolhe um pouco para continuar em duas linhas */
  const estreito = useWindowDimensions().width < 370;
  return (
    <View style={[s.cartaz, { backgroundColor: c.ate }]}>
      <Fundo tom={tom} />
      <View style={s.textos}>
        {dor ? <Dor>{dor}</Dor> : null}
        <Text style={[s.titulo, estreito && s.tituloEstreito, { color: c.titulo }]} accessibilityRole="header">
          {titulo}
          {'\n'}
          <Text style={{ color: c.suave }}>{suave}</Text>
        </Text>
        {texto ? <Text style={[s.texto, { color: c.suave }]}>{texto}</Text> : null}
      </View>
      {/* a ilustração: o leitor de tela lê um resumo só */}
      <View accessible accessibilityRole="image" accessibilityLabel={leitura}>
        <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
          {children}
        </View>
      </View>
    </View>
  );
}

/* ---------- o alto ---------- */

export function CenaDoAlto({ texto }: { texto: string }) {
  return (
    <Cartaz tom="verde" titulo="Tire a casa" suave="da cabeça." texto={texto} leitura="Exemplo do Homya com o Plus: o mês da casa em Finanças, Rafa deve 90 reais à Bia e a faxina de sábado já está dividida.">
      <View style={s.palcoAlto}>
        <Chega espera={80} style={s.centro}>
          <Celular tela="financas" />
        </Chega>
        <Chega espera={420} style={s.sobeAlto}>
          <Recorte giro={-2.5} style={s.emLinha}>
            <Mya tamanho={tam(48)} acesa parada />
            <View style={s.flex}>
              <Text style={s.forte}>Faxina de sábado pronta</Text>
              <Text style={s.nota}>Dividi entre a Bia e o Rafa.</Text>
            </View>
          </Recorte>
        </Chega>
        <Chega espera={620} style={s.sobeAlto2}>
          <Recorte giro={2} style={s.emLinha}>
            <Rosto nome="Rafa" cor="cat-limpeza" />
            <ArrowRight color={C['texto-suave']} size={tam(20)} strokeWidth={2.4} />
            <Rosto nome="Bia" cor="cat-compras" />
            <View style={s.flex}>
              <Text style={s.forte}>Rafa deve R$ 90</Text>
              <Text style={s.nota}>A conta já está feita.</Text>
            </View>
          </Recorte>
        </Chega>
      </View>
    </Cartaz>
  );
}

/* ---------- o que se perde e o que se ganha ---------- */

export function CenaAntesDepois() {
  return (
    <Cartaz
      tom="claro"
      titulo="Chega de ser"
      suave="a memória da casa."
      leitura="Sem o Plus, as perguntas ficam em aberto: se ainda dá para ir ao mercado, quem deve para quem, quem lança as contas de novo. Com o Plus, o Homya responde: no mercado sobram 419 reais, Rafa deve 90 reais à Bia e todas as contas voltam sozinhas.">
      <View style={s.duelo}>
        <View style={s.antes}>
          <Text style={[s.dueloRotulo, { color: P.antesTexto }]}>Sem o Plus</Text>
          <Dor>Ainda dá pra ir no mercado?</Dor>
          <Dor meu>Nem ideia…</Dor>
          <Dor>E quem tá devendo pra quem?</Dor>
          <Dor meu>Depois eu faço a conta</Dor>
        </View>
        <View style={s.depois}>
          <Text style={[s.dueloRotulo, { color: P.depoisTexto }]}>Com o Plus</Text>
          {(
            [
              ['Mercado', 'Sobram R$ 419 no mês'],
              ['Acerto', 'Rafa deve R$ 90 à Bia'],
              ['Contas fixas', 'Todas voltam sozinhas'],
            ] as const
          ).map(([k, v]) => (
            <View key={k} style={s.resposta}>
              <View style={s.flex}>
                <Text style={s.nota}>{k}</Text>
                <Text style={s.forte}>{v}</Text>
              </View>
              <View style={s.feito}>
                <Check color={C.superficie} size={tam(16)} strokeWidth={3} />
              </View>
            </View>
          ))}
        </View>
      </View>
    </Cartaz>
  );
}

/* ---------- uma cena por dor ---------- */

export type ChaveDaCena = 'mya' | 'dinheiro' | 'acerto' | 'quem' | 'repete' | 'precos';

const CENA: Record<ChaveDaCena, () => ReactNode> = {
  mya: () => (
    <Cartaz tom="noite" dor="Sobra tudo pra mim organizar" titulo="É só pedir." suave="A Mya monta." leitura='Exemplo: você escreve "Luz de 180 dia 10, dividida entre nós dois" e a Mya monta a conta, a divisão e o lembrete.'>
      <View style={s.palco}>
        <View style={s.myaGrande}>
          <Mya tamanho={tam(150)} acesa />
        </View>
        <View style={s.pedido}>
          <Text style={s.pedidoTexto}>Luz de 180 dia 10, dividida entre nós dois</Text>
        </View>
        <Recorte giro={-1.5}>
          {(
            [
              ['Conta de luz', 'R$ 180 · dia 10'],
              ['Divisão', 'R$ 90 para cada um'],
              ['Lembrete', 'antes de vencer'],
            ] as const
          ).map(([k, v], i) => (
            <View key={k} style={[s.linha, i ? s.comLinha : null]}>
              <View style={s.flex}>
                <Text style={s.forte}>{k}</Text>
                <Text style={s.nota}>{v}</Text>
              </View>
              <View style={s.feito}>
                <Check color={C.superficie} size={tam(16)} strokeWidth={3} />
              </View>
            </View>
          ))}
        </Recorte>
      </View>
    </Cartaz>
  ),
  dinheiro: () => (
    <Cartaz tom="verde" dor="Pra onde foi o dinheiro?" titulo="Quanto dá em" suave="cada gasto." leitura="Exemplo: no mercado ainda dá para gastar 419 reais; em comer fora sobram 179 reais e 50 centavos, na casa sobram 247 reais e 70 centavos e no lazer sobram 120 reais.">
      <View style={s.palco}>
        <Recorte giro={-1.5} style={s.folgado}>
          <Text style={s.nota}>No mercado, ainda dá para gastar</Text>
          <Text style={[s.enorme, { color: C.ok }]}>R$ 419,00</Text>
        </Recorte>
        <Recorte giro={1.5} style={[s.folgado, s.encosta]}>
          {(
            [
              ['Comer fora', 'sobram R$ 179,50', 0.4, 'ok'],
              ['Casa', 'sobram R$ 247,70', 0.93, 'cat-servicos'],
              ['Lazer', 'sobram R$ 120,00', 0.55, 'ok'],
            ] as const
          ).map(([k, v, parte, cor]) => (
            <View key={k} style={s.limite}>
              <View style={s.entre}>
                <Text style={s.forte}>{k}</Text>
                <Text style={s.nota}>{v}</Text>
              </View>
              <Barra parte={parte} cor={cor} />
            </View>
          ))}
        </Recorte>
      </View>
    </Cartaz>
  ),
  acerto: () => (
    <Cartaz tom="ambar" dor="Sempre eu pago mais!" titulo="Quem deve quanto," suave="sem climão." leitura="Exemplo: Bia pagou 1.180 reais e Rafa pagou 1.000 reais; Rafa deve 90 reais à Bia.">
      <View style={s.palco}>
        <Recorte giro={1.5} style={s.folgado}>
          {(
            [
              ['Bia', 'pagou R$ 1.180', 'cat-compras'],
              ['Rafa', 'pagou R$ 1.000', 'cat-limpeza'],
            ] as const
          ).map(([n, v, cor], i) => (
            <View key={n} style={[s.linha, i ? s.comLinha : null]}>
              <Rosto nome={n} cor={cor} />
              <Text style={[s.forte, s.flex]}>{n}</Text>
              <Text style={s.nota}>{v}</Text>
            </View>
          ))}
        </Recorte>
        <Recorte giro={-2} style={[s.folgado, s.encosta]}>
          <Text style={s.nota}>Para ficar igual, Rafa deve à Bia</Text>
          <Text style={[s.enorme, { color: C.texto }]}>R$ 90,00</Text>
        </Recorte>
      </View>
    </Cartaz>
  ),
  quem: () => (
    <Cartaz tom="roxo" dor="Só eu faço as coisas aqui!" titulo="Quem fez o quê." suave="Sem discussão." leitura="Exemplo: em dezembro, Bia fez 22 tarefas, Rafa fez 20 e Ana fez 12.">
      <View style={s.palcoFone}>
        <View style={s.centro}>
          <Celular tela="quemfez" />
        </View>
        <Recorte giro={-1.5} style={[s.folgado, s.sobreOFone]}>
          {(
            [
              ['Bia', '22 tarefas', 1, 'cat-compras'],
              ['Rafa', '20 tarefas', 0.91, 'cat-limpeza'],
              ['Ana', '12 tarefas', 0.55, 'cat-servicos'],
            ] as const
          ).map(([n, v, parte, cor]) => (
            <View key={n} style={s.pessoa}>
              <Rosto nome={n} cor={cor} />
              <View style={s.pessoaBarra}>
                <View style={s.entre}>
                  <Text style={s.forte}>{n}</Text>
                  <Text style={s.nota}>{v}</Text>
                </View>
                <Barra parte={parte} cor={cor} />
              </View>
            </View>
          ))}
        </Recorte>
      </View>
    </Cartaz>
  ),
  repete: () => (
    <Cartaz tom="claro" dor="Todo mês, lançar tudo de novo?" titulo="Cadastre uma vez." suave="Volta sozinho." leitura="Exemplo: aluguel, luz, internet, condomínio e a faxina voltam sozinhos todo mês. No Grátis, até 3 contas e 3 tarefas se repetem; no Plus, todas.">
      <View style={s.palco}>
        <Recorte giro={-1.5} style={s.folgado}>
          <Text style={s.nota}>Janeiro já chegou pronto</Text>
          {['Aluguel', 'Condomínio', 'Luz', 'Internet', 'Escola'].map((k, i) => (
            <View key={k} style={[s.linha, i ? s.comLinha : null]}>
              <Text style={[s.forte, s.flex]}>{k}</Text>
              <Text style={s.nota}>todo mês</Text>
              <View style={s.feito}>
                <Check color={C.superficie} size={tam(16)} strokeWidth={3} />
              </View>
            </View>
          ))}
        </Recorte>
        <Text style={[s.pe, { color: CENAS.claro.suave }]}>No Grátis, até 3 contas e 3 tarefas se repetem. No Plus, todas.</Text>
      </View>
    </Cartaz>
  ),
  precos: () => (
    <Cartaz tom="azul" dor="O mercado tá cada vez mais caro" titulo="Veja o que subiu." suave="E onde compensa." leitura="Exemplo: o café subiu 8 por cento, o leite baixou 9 por cento, e o café está 2 reais e 30 centavos mais barato em outro mercado.">
      <View style={s.palcoFone}>
        <View style={s.centro}>
          <Celular tela="mercado" />
        </View>
        <View style={s.sobreOFone}>
          <Recorte giro={1.5} style={s.folgado}>
            {(
              [
                ['Café 500 g', 'R$ 19,90 → R$ 21,50', '8%', true],
                ['Leite 1 L', 'R$ 5,49 → R$ 4,99', '9%', false],
              ] as const
            ).map(([k, v, d, subiu], i) => (
              <View key={k} style={[s.linha, i ? s.comLinha : null]}>
                <View style={s.flex}>
                  <Text style={s.forte}>{k}</Text>
                  <Text style={s.nota}>{v}</Text>
                </View>
                {subiu ? <TrendingUp color={C.erro} size={tam(22)} strokeWidth={2.4} /> : <TrendingDown color={C.ok} size={tam(22)} strokeWidth={2.4} />}
                <Text style={[s.grande, { color: subiu ? C.erro : C.ok }]}>{d}</Text>
              </View>
            ))}
          </Recorte>
          <Recorte giro={-2} style={[s.folgado, s.encosta]}>
            <Text style={s.forte}>Café R$ 2,30 mais barato</Text>
            <Text style={s.nota}>no outro mercado</Text>
          </Recorte>
        </View>
      </View>
    </Cartaz>
  ),
};

export const ORDEM_DAS_CENAS: ChaveDaCena[] = ['mya', 'dinheiro', 'acerto', 'quem', 'repete', 'precos'];
export const Cena = ({ qual }: { qual: ChaveDaCena }) => <>{CENA[qual]()}</>;

const s = StyleSheet.create({
  cartaz: { borderRadius: tam(32), overflow: 'hidden', marginHorizontal: -ESPACO_SEDA[2] },
  textos: { paddingHorizontal: ESPACO_SEDA[5], paddingTop: ESPACO_SEDA[6], gap: ESPACO_SEDA[4] },
  titulo: { fontSize: tam(45), lineHeight: tam(47), letterSpacing: -tam(1.9), fontFamily: FONTE.forte },
  tituloEstreito: { fontSize: tam(39), lineHeight: tam(42), letterSpacing: -tam(1.6) },
  texto: { fontSize: tam(18), lineHeight: tam(25), fontFamily: FONTE.media },
  flex: { flex: 1 },
  centro: { alignItems: 'center' },
  entre: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  balao: { borderRadius: tam(20), paddingHorizontal: tam(16), paddingVertical: tam(10), maxWidth: '92%' },
  balaoDele: { alignSelf: 'flex-start', backgroundColor: P.balao, borderBottomLeftRadius: tam(5) },
  balaoMeu: { alignSelf: 'flex-end', backgroundColor: P.balaoMeu, borderBottomRightRadius: tam(5) },
  balaoTexto: { fontSize: tam(17), lineHeight: tam(23), color: P.balaoTexto, fontFamily: FONTE.media },
  celular: { borderWidth: tam(8), borderColor: P.moldura, backgroundColor: P.moldura, borderRadius: tam(44), overflow: 'hidden', boxShadow: P.sombra },
  recorte: { backgroundColor: C.superficie, borderRadius: tam(24), paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[2], boxShadow: P.sombra },
  folgado: { paddingHorizontal: ESPACO_SEDA[5], paddingVertical: ESPACO_SEDA[4] },
  encosta: { marginTop: -tam(6) },
  emLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[3] },
  forte: { fontSize: tam(18), lineHeight: tam(24), letterSpacing: -tam(0.2), color: C.texto, fontFamily: FONTE.semi },
  nota: { fontSize: tam(15), lineHeight: tam(21), color: C['texto-suave'], fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  grande: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.6), fontFamily: FONTE.forte },
  enorme: { fontSize: tam(52), lineHeight: tam(60), letterSpacing: -tam(2.2), fontFamily: FONTE.forte },
  rosto: { width: tam(38), height: tam(38), borderRadius: tam(19), alignItems: 'center', justifyContent: 'center' },
  rostoLetra: { fontSize: tam(17), color: C.superficie, fontFamily: FONTE.forte },
  feito: { width: tam(28), height: tam(28), borderRadius: tam(14), backgroundColor: C.ok, alignItems: 'center', justifyContent: 'center' },
  trilho: { height: tam(9), borderRadius: tam(5), backgroundColor: C.barra, overflow: 'hidden' },
  cheio: { height: '100%', borderRadius: tam(5) },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: tam(10) },
  comLinha: { borderTopWidth: 1, borderTopColor: C.linha },
  limite: { gap: tam(6), paddingVertical: tam(8) },
  pessoa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: tam(8) },
  pessoaBarra: { flex: 1, gap: tam(5) },
  palco: { paddingHorizontal: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[6], paddingBottom: tam(36) },
  /* no alto, o celular sai cortado embaixo e os recortes sobem por cima dele */
  palcoAlto: { height: tam(500), overflow: 'hidden', paddingTop: ESPACO_SEDA[6] },
  sobeAlto: { position: 'absolute', left: ESPACO_SEDA[3], right: ESPACO_SEDA[6], bottom: tam(128) },
  sobeAlto2: { position: 'absolute', left: ESPACO_SEDA[6], right: ESPACO_SEDA[3], bottom: tam(28) },
  palcoFone: { height: tam(470), overflow: 'hidden', paddingTop: ESPACO_SEDA[6] },
  sobreOFone: { position: 'absolute', left: ESPACO_SEDA[3], right: ESPACO_SEDA[3], bottom: tam(28) },
  myaGrande: { alignItems: 'center', marginTop: -ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[3] },
  pedido: { alignSelf: 'flex-end', maxWidth: '88%', backgroundColor: C.marca, borderRadius: tam(22), borderBottomRightRadius: tam(6), paddingHorizontal: tam(18), paddingVertical: tam(12), marginBottom: ESPACO_SEDA[3] },
  pedidoTexto: { fontSize: tam(19), lineHeight: tam(25), color: C.superficie, fontFamily: FONTE.semi },
  pe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[5] },
  duelo: { paddingHorizontal: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[6], paddingBottom: tam(40) },
  antes: { backgroundColor: P.antes, borderRadius: tam(28), padding: ESPACO_SEDA[4], gap: ESPACO_SEDA[2], transform: [{ rotate: '-2deg' }] },
  depois: { backgroundColor: P.depois, borderRadius: tam(28), padding: ESPACO_SEDA[4], gap: ESPACO_SEDA[2], marginTop: tam(6), transform: [{ rotate: '1.5deg' }], boxShadow: P.sombra },
  dueloRotulo: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.forte },
  resposta: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], backgroundColor: C.superficie, borderRadius: tam(18), paddingHorizontal: ESPACO_SEDA[4], paddingVertical: tam(10) },
});
