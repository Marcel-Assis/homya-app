/* A abertura antes de entrar, v2 (Gus, 10/12/2026, redesenho etapa 2, print 16-abertura-v2: "bem melhor, perfeito").
   Uma história em 5 telas com a mesma casa de exemplo (Bia e Léo, dezembro, os mesmos valores do app): começa pela dor (a cobrança
   no grupo da casa), depois uma promessa por tela com a prova (contas, tarefas, a Mya) e fecha com a marca e os botões de entrar.
   As 4 primeiras moram aqui; a 5ª é a primeira tela do Entrar (app/entrar.tsx), por isso os pontos contam 5. "Pular" e o botão da
   4ª ("Quero testar") levam à 5ª; "Já tenho conta" leva ao Entrar com o e-mail em "Já tenho cadastro".
   Cartões sólidos (o vidro dentro da abertura que desliza borrava o texto no iPhone, Gus 06/12/2026). Saíram o acerto (fora do foco) e
   os "7 dias grátis" (o presente é de 14 dias). Aparece uma vez por aparelho (ABERTURA_VISTA) e nunca para quem já entrou aqui.
   Os exemplos são figuras: o leitor de tela lê uma frase só e o toque não faz nada. */
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Gift } from 'lucide-react-native';

import { Botao, LinhaAgenda } from '@/components/ui';
import { Mya } from '@/components/ui/mya';
import { nomeMes, hojeStr } from '@/lib/datas';
import { PRESENTE_LIGADO } from '@/dados/regras/planos';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CoresSeda } from '@/tema/seda';
import { LARGURA_DA_ENTRADA, useComputador } from '@/tema/largura';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export const ABERTURA_VISTA = 'homya-abertura-vista';
/* a 5ª tela (o fechamento com os botões de entrar) é a do Entrar: os pontos contam com ela */
export const TELAS_DA_ABERTURA = 5;
const nada = () => {};

/* a palavra "homya." do alto, como no alto das abas (TelaSeda) */
export function MarcaHomya({ cor, ponto }: { cor?: string; ponto?: string }) {
  const { cores } = useSeda();
  return (
    <Text style={[s.marca, { color: cor ?? cores.texto }]} accessibilityRole="header" accessibilityLabel="Homya">
      homya<Text style={{ color: ponto ?? cores.marca }}>.</Text>
    </Text>
  );
}

/* os pontos de baixo: o atual é um traço comprido */
export function PontosDaAbertura({ atual }: { atual: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.pontos} accessible accessibilityLabel={`Tela ${atual + 1} de ${TELAS_DA_ABERTURA}`}>
      {Array.from({ length: TELAS_DA_ABERTURA }, (_, k) => (
        <View key={k} style={[s.ponto, { backgroundColor: k === atual ? cores.texto : cores.barra, width: k === atual ? 20 : 6 }]} />
      ))}
    </View>
  );
}

function Figura({ children, leitura }: { children: ReactNode; leitura: string }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={leitura} pointerEvents="none">
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {children}
      </View>
    </View>
  );
}

const solido = (cores: CoresSeda) => ({ backgroundColor: cores.superficie, borderColor: cores.borda });

/* 1. a dor: as mensagens de sempre do grupo da casa, apagadas, e o aviso do Homya resolvendo */
function Grupo() {
  const { cores } = useSeda();
  const bolha = (t: string, direita?: boolean) => (
    <View key={t} style={[s.bolha, { alignSelf: direita ? 'flex-end' : 'flex-start', backgroundColor: cores['superficie-2'] }]}>
      <Text style={[s.bolhaTexto, { color: cores['texto-suave'], textDecorationColor: cores['texto-suave'] }]}>{t}</Text>
    </View>
  );
  return (
    <Figura leitura="Exemplo: as perguntas de sempre no grupo da casa, como alguém pagou a luz e quem vai no mercado, riscadas; e o aviso do Homya: Léo pagou a luz, 182 reais e 40 centavos, faltam 2 contas do mês.">
      <View style={{ gap: ESPACO_SEDA[2] }}>
        {bolha('Alguém pagou a luz?')}
        {bolha('Quem vai no mercado hoje?', true)}
        {bolha('De novo eu que lavei a louça...')}
        {bolha('Quanto falta do aluguel?', true)}
      </View>
      <View style={[s.aviso, { backgroundColor: cores.acao }]}>
        <View style={[s.avisoIcone, { backgroundColor: cores['acao-texto'] }]}>
          <Text style={[s.avisoLetra, { color: cores.acao }]}>h</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.avisoTitulo, { color: cores['acao-texto'] }]}>Léo pagou a luz</Text>
          <Text style={[s.avisoDetalhe, { color: cores['acao-texto'] }]}>R$ 182,40 · faltam 2 contas do mês</Text>
        </View>
        <Text style={[s.avisoHora, { color: cores['acao-texto'] }]}>agora</Text>
      </View>
    </Figura>
  );
}

/* 2. as contas: o "Falta pagar" de Finanças (aprovado na etapa 1) com quem pagou */
function Contas() {
  const { cores } = useSeda();
  const mes = nomeMes(hojeStr());
  return (
    <Figura leitura={`Exemplo: falta pagar 360 reais e 90 centavos em ${mes}, 90% das contas já pagas e vai sobrar 6.319 reais. A luz foi paga pelo Léo; a internet vence hoje e a Bia paga.`}>
      <View style={[s.cartao, solido(cores)]}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`Falta pagar em ${mes}`}</Text>
        <Text style={[s.grande, { color: cores.texto }]}>R$ 360,90</Text>
        <View style={[s.barra, { backgroundColor: cores.barra }]}>
          <View style={{ width: '90%', height: '100%', borderRadius: 3, backgroundColor: cores.ok }} />
        </View>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>90% das contas já pagas · vai sobrar R$ 6.319</Text>
        <View style={[s.separador, { backgroundColor: cores.linha }]} />
        <LinhaAgenda semana="DIA" dia="10" categoria="cat-servicos" nome="Luz · R$ 182,40" detalhe="paga pelo Léo" feito aoMarcar={nada} />
        <LinhaAgenda semana="" dia="HOJE" categoria="cat-servicos" nome="Internet" detalhe="R$ 119,90 · a Bia paga" feito={false} acao={{ titulo: 'Paguei', aoTocar: nada }} />
      </View>
    </Figura>
  );
}

/* 3. as tarefas: a divisão da semana pelo tempo (como na Casa) e a vez de cada um */
function Tarefas() {
  const { cores } = useSeda();
  const pessoas: [string, 1 | 2, number, string][] = [
    ['Bia', 1, 52, '52% · 1h 05'],
    ['Léo', 2, 48, '48% · 1h 00'],
  ];
  return (
    <Figura leitura="Exemplo: a divisão da semana pelo tempo, Bia com 52% e Léo com 48%; lavar a louça às 21h é a vez do Léo, e limpar o banheiro no sábado é a vez da Bia.">
      <View style={[s.cartao, solido(cores)]}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Divisão da semana, pelo tempo</Text>
        {pessoas.map(([nome, n, pc, texto]) => (
          <View key={nome} style={s.pessoa}>
            <View style={[s.inicial, { backgroundColor: cores[n === 1 ? 'morador-1' : 'morador-2'] }]}>
              <Text style={[s.inicialTexto, { color: cores[n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{nome[0]}</Text>
            </View>
            <Text style={[s.nome, { color: cores.texto }]}>{nome}</Text>
            <View style={[s.barra, s.barraPessoa, { backgroundColor: cores.barra }]}>
              <View style={{ width: `${pc}%`, height: '100%', borderRadius: 3, backgroundColor: cores['cat-limpeza'] }} />
            </View>
            <Text style={[s.pct, { color: cores['texto-suave'] }]}>{texto}</Text>
          </View>
        ))}
        <View style={[s.separador, { backgroundColor: cores.linha }]} />
        <LinhaAgenda semana="" dia="21h" categoria="cat-limpeza" nome="Lavar a louça" detalhe="vez do Léo · revezando" feito={false} aoMarcar={nada} />
        <LinhaAgenda semana="SÁB" dia="" categoria="cat-limpeza" nome="Limpar o banheiro" detalhe="vez da Bia" feito={false} aoMarcar={nada} />
      </View>
    </Figura>
  );
}

/* 4. a Mya: o pedido numa frase e o que ela monta, com o Aplicar */
function ComAMya() {
  const { cores } = useSeda();
  return (
    <Figura leitura="Exemplo: você pede à Mya para montar a faxina da semana, e ela monta 5 tarefas, cerca de 55 minutos por vez, com Bia e Léo revezando: lavar a louça, varrer e passar pano e limpar o banheiro. Você confere e toca em Aplicar.">
      <View style={s.pedidoLinha}>
        <Mya tamanho={tam(68)} acesa />
        <View style={[s.pedido, { backgroundColor: cores.acao }]}>
          <Text style={[s.pedidoTexto, { color: cores['acao-texto'] }]}>Monta a faxina da semana pra gente</Text>
        </View>
      </View>
      <View style={[s.cartao, solido(cores), { marginTop: ESPACO_SEDA[3] }]}>
        <View style={s.myaRotulo}>
          <Mya tamanho={tam(28)} acesa parada />
          <Text style={[s.detalhe, { color: cores['texto-suave'], marginTop: 0 }]}>Mya</Text>
        </View>
        <Text style={[s.nomeForte, { color: cores.texto }]}>Faxina da semana · 5 tarefas</Text>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>~55 min por vez · Bia e Léo revezam</Text>
        {['Lavar a louça', 'Varrer e passar pano', 'Limpar o banheiro'].map(t => (
          <View key={t} style={s.item}>
            <Text style={[s.itemTexto, { color: cores.texto }]}>{t}</Text>
            <View style={[s.check, { backgroundColor: cores.acao }]}>
              <Check color={cores['acao-texto']} size={tam(14)} strokeWidth={(2 * 24) / tam(14)} />
            </View>
          </View>
        ))}
        <View style={[s.aplicar, { backgroundColor: cores.acao }]}>
          <Text style={[s.aplicarTexto, { color: cores['acao-texto'] }]}>Aplicar</Text>
        </View>
      </View>
    </Figura>
  );
}

/* o selo do presente, na cor de "feito" */
function Presente() {
  const { cores } = useSeda();
  return (
    <View style={[s.selo, { backgroundColor: cores['ok-fundo'] }]}>
      <Gift color={cores.ok} size={tam(14)} strokeWidth={(2 * 24) / tam(14)} />
      <Text style={[s.seloTexto, { color: cores.ok }]}>14 dias de presente para testar</Text>
    </View>
  );
}

type Tela = { titulo: string; tituloSuave?: string; sub: string; figura: ReactNode; extra?: ReactNode };
const TELAS: Tela[] = [
  {
    titulo: 'Adeus cobrança no grupo da casa.',
    sub: 'Contas, tarefas e compras de quem mora junto, num lugar só. Cada um sabe o que é seu, sem precisar perguntar.',
    figura: <Grupo />,
  },
  {
    titulo: 'Todo mundo sabe',
    tituloSuave: 'quanto falta pagar.',
    sub: 'Quem paga cada conta, o aviso quando alguém pagou e quanto sobra no fim do mês. Sem planilha.',
    figura: <Contas />,
  },
  {
    titulo: 'Cada um faz a sua parte.',
    tituloSuave: 'Sem ninguém cobrar.',
    sub: 'O Homya reveza as tarefas sozinho, lembra quem é a vez e mostra o esforço de cada um.',
    figura: <Tarefas />,
  },
  {
    titulo: 'Peça com uma frase.',
    tituloSuave: 'A Mya monta.',
    sub: 'Ela organiza o mês, a faxina e a lista do mercado. Você confere e toca em Aplicar.',
    figura: <ComAMya />,
    extra: PRESENTE_LIGADO ? <Presente /> : undefined,
  },
];

/* `aoTerminar(true)`: "Já tenho conta" (o Entrar abre no e-mail, em Já tenho cadastro); false: Pular, Continuar da última ou Quero testar */
export function Abertura({ aoTerminar }: { aoTerminar: (jaTemConta: boolean) => void }) {
  const { cores } = useSeda();
  const insets = useSafeAreaInsets();
  /* no computador (src/tema/largura.ts) a abertura fica numa coluna no meio, da largura de um celular grande */
  const computador = useComputador();
  const { width: janela } = useWindowDimensions();
  const width = computador ? Math.min(janela, LARGURA_DA_ENTRADA) : janela;
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [i, setI] = useState(0);
  const ultimo = i === TELAS.length - 1;
  const aoParar = (e: NativeSyntheticEvent<NativeScrollEvent>) => setI(Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1)));
  const seguir = () => {
    if (ultimo) return aoTerminar(false);
    rolagem.current?.scrollTo({ x: (i + 1) * width, animated: true });
    setI(i + 1);
  };
  return (
    <View style={{ flex: 1, width, alignSelf: 'center', paddingTop: insets.top + ESPACO_SEDA[2], paddingBottom: insets.bottom + ESPACO_SEDA[4] }}>
      <View style={s.topo}>
        <MarcaHomya />
        <Pressable accessibilityRole="button" accessibilityLabel="Pular a apresentação" onPress={() => aoTerminar(false)} style={s.pular} hitSlop={8}>
          <Text style={[s.pularTexto, { color: cores['texto-suave'] }]}>Pular</Text>
        </Pressable>
      </View>
      <ScrollView
        ref={rolagem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={aoParar}
        onScrollEndDrag={aoParar}
        style={{ flex: 1 }}>
        {TELAS.map((t, k) => (
          <ScrollView key={t.titulo} style={{ width }} contentContainerStyle={{ paddingHorizontal: ESPACO_SEDA[6], paddingTop: ESPACO_SEDA[2], paddingBottom: ESPACO_SEDA[4] }}>
            <View style={s.figura}>{t.figura}</View>
            <Text
              style={[s.titulo, { color: cores.texto }]}
              accessibilityRole="header"
              accessibilityLabel={`${t.titulo}${t.tituloSuave ? ` ${t.tituloSuave}` : ''} ${k + 1} de ${TELAS_DA_ABERTURA}`}>
              {t.titulo}
              {t.tituloSuave ? <Text style={{ color: cores['texto-suave'] }}>{`\n${t.tituloSuave}`}</Text> : null}
            </Text>
            <Text style={[s.sub, { color: cores['texto-suave'] }]}>{t.sub}</Text>
            {t.extra}
          </ScrollView>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: ESPACO_SEDA[6] }}>
        <PontosDaAbertura atual={i} />
        <Botao titulo={ultimo ? 'Quero testar' : 'Continuar'} onPress={seguir} />
        <Botao titulo="Já tenho conta" tipo="texto" onPress={() => aoTerminar(true)} className="mt-1" />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingHorizontal: ESPACO_SEDA[6] },
  marca: { fontSize: tam(22), fontFamily: FONTE.forte, letterSpacing: -tam(0.5) },
  pular: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  pularTexto: { fontFamily: FONTE.media, fontSize: tam(15) },
  figura: { minHeight: tam(330), justifyContent: 'center' },
  titulo: { fontFamily: FONTE.semi, fontSize: tam(30), lineHeight: tam(34), letterSpacing: -tam(0.6), marginTop: ESPACO_SEDA[5] },
  sub: { fontFamily: FONTE.regular, fontSize: tam(16), lineHeight: tam(23), marginTop: ESPACO_SEDA[3] },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: ESPACO_SEDA[4] },
  ponto: { height: 6, borderRadius: 3 },
  bolha: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, maxWidth: '78%', opacity: 0.6 },
  bolhaTexto: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(20), textDecorationLine: 'line-through' },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], borderRadius: 20, padding: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[4] },
  avisoIcone: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  avisoLetra: { fontFamily: FONTE.forte, fontSize: tam(16) },
  avisoTitulo: { fontFamily: FONTE.semi, fontSize: tam(15), lineHeight: tam(20) },
  avisoDetalhe: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(19) },
  avisoHora: { fontFamily: FONTE.regular, fontSize: tam(12), alignSelf: 'flex-start' },
  cartao: { borderWidth: 1, borderRadius: RAIO_SEDA.cartao, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[4] },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(13), lineHeight: tam(18) },
  grande: { fontFamily: FONTE.semi, fontSize: tam(38), lineHeight: tam(44), letterSpacing: -tam(1), marginTop: ESPACO_SEDA[1] },
  barra: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: ESPACO_SEDA[3] },
  barraPessoa: { flex: 1, marginTop: 0 },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(19), marginTop: ESPACO_SEDA[2] },
  separador: { height: 1, marginVertical: ESPACO_SEDA[3] },
  pessoa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  inicial: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  inicialTexto: { fontFamily: FONTE.semi, fontSize: tam(12) },
  nome: { fontFamily: FONTE.regular, fontSize: tam(15), width: tam(38) },
  pct: { fontFamily: FONTE.regular, fontSize: tam(13), minWidth: tam(84), textAlign: 'right' },
  pedidoLinha: { flexDirection: 'row', alignItems: 'flex-end', gap: ESPACO_SEDA[3] },
  pedido: { marginLeft: 'auto', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '72%' },
  pedidoTexto: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(20) },
  myaRotulo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], marginBottom: ESPACO_SEDA[1] },
  nomeForte: { fontFamily: FONTE.media, fontSize: tam(16), lineHeight: tam(21) },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  itemTexto: { fontFamily: FONTE.regular, fontSize: tam(15) },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  aplicar: { alignSelf: 'flex-start', borderRadius: RAIO_SEDA.pilula, paddingHorizontal: ESPACO_SEDA[4], minHeight: 40, justifyContent: 'center', marginTop: ESPACO_SEDA[2] },
  aplicarTexto: { fontFamily: FONTE.semi, fontSize: tam(15) },
  selo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, borderRadius: RAIO_SEDA.pilula, paddingHorizontal: 12, paddingVertical: 6, marginTop: ESPACO_SEDA[4] },
  seloTexto: { fontFamily: FONTE.media, fontSize: tam(14) },
});
