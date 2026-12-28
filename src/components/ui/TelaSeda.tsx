/* A tela de aba na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): a luz do fundo (FundoLuz) atrás de tudo, parada como
   um papel de parede (Gus 04/12: fica fixa na rolagem); no alto, a sua foto à esquerda (abre os Ajustes) e o troféu, o sino e a Mya em botões redondos, e o campo da Mya abaixo do título; a data em
   letras pequenas, a saudação grande e fina, e o conteúdo com margem de 16 px. Embaixo, espaço para o menu de vidro.
   Como a Tela do Suave: guarda a rolagem, volta ao alto no toque da aba aberta e mostra o selo de sem internet.
   Fica fora do index.ts pelo mesmo motivo da Tela (o sino usa as peças de lá). */
import { createContext, useContext, useEffect, useImperativeHandle, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ScrollView } from 'react-native';
import { Bell, Trophy } from 'lucide-react-native';
import Animated, { Extrapolation, interpolate, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { scheduleOnRN } from 'react-native-worklets';
import { useNavigation, useRouter } from 'expo-router';
import { useJogo } from '@/dados/pontos';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeloRede } from '@/components/SeloRede';
import { useSino } from '@/components/Sino';
import { useSeda } from '@/tema/TemaProvider';
import { ALTURA_DO_CAMPO_EMBAIXO, ALTURA_DOS_FLUTUANTES, BAIXO_DO_CAMPO_IA, CADERNO, DESFOQUE, ESPACO_SEDA, MENU_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

import { FundoLuz } from './FundoLuz';
import { MOV } from './Movimento';
import { CampoMya } from './CampoMya';
import { BannerDaMya } from './BannerDaMya';
import { usePerfil } from '@/dados/perfil';
import { useSessao } from '@/dados/sessao';
import { Avatar } from '@/components/Avatar';
import { emojiDe, fotoDe } from '@/components/eu/Perfil';
import type { AbaDoBanner } from '@/dados/regras/bannerDaMya';
import { AlvoPasseio } from './Passeio';
import { SobeComTeclado } from './Teclado';
import { aoPedirTopo, aoRolar, mostrarMais, useMaisEscondido } from './rolagem';
import { tam } from '@/tema/escala';
import { LARGURA_DO_CONTEUDO, useComputador } from '@/tema/largura';

type Props = {
  /* a linha pequena de cima ("QUINTA, 3 DE DEZEMBRO") e o título grande ("Boa noite, Gus.") */
  contexto: string;
  titulo: string;
  children: ReactNode;
  rolagem?: Ref<ComponentRef<typeof ScrollView>>;
  /* ao lado do título, à direita (as setas do mês em Finanças) */
  aoLadoDoTitulo?: ReactNode;
  /* o toque no título (em Finanças, volta ao mês de hoje) */
  aoTocarTitulo?: { rotulo: string; aoTocar: () => void };
  /* a Mya das 5 abas (Gus 13/12/2026, DEC-M-171): a Mya pequena no alto, ao lado do troféu, abre a área dela (Sua Mya: o estado e a
     aparência); o campo fino abaixo do título abre o chat (aoTocar) e mostra as sugestões da aba; o microfone dele abre o chat já
     ouvindo (aoFalar, só com a Mya liberada). dica ficou de quando o campo também anotava e não aparece mais */
  /* aba: o campo é só da Mya (DEC-M-215); no Grátis, no lugar dele, o banner da Mya com o exemplo da aba (ui/BannerDaMya.tsx) */
  /* semCampo: a aba tem o próprio campo de escrever no alto (Compras, o Anotar item) e o da Mya sai, para não ter dois (DEC-M-222) */
  ia?: { sugestoes: string[]; aoTocar: () => void; aoFalar?: () => void; dica?: string; aba?: AbaDoBanner; semCampo?: boolean };
  /* o nome do campo da Mya no passeio da aba (ui/Passeio.tsx), quando ele o mostra (o Hoje: "hoje.mya") */
  alvoDaMya?: string;
  /* o filtro da aba (AbasSeda), logo abaixo do título (DEC-M-022) */
  abas?: ReactNode;
  /* (o ? e o calendário saíram do alto no redesenho de 10/12/2026: ficam só o sino e a foto, iguais em todas as abas; a Ajuda
     mora no Seu perfil e a agenda abre pelo "Agenda" da lista do Hoje) */
  /* no lugar do campo da IA de baixo, quando a tela não tem campo: um botão fixo (no Grátis, o teste do Plus em Finanças,
     Gus 06/12/2026). Some e volta com o +, como o campo */
  fixo?: ReactNode;
  /* a cada passo da rolagem (para a tela saber o que está à vista) */
  aoRolarTela?: () => void;
  /* as 5 abas do menu ficam sem o título (Gus 28/12/2026, DEC-M-252: "já mostra no menu inferior a seção que está selecionada"); com
     aoLadoDoTitulo (Finanças), o contexto (o mês) fica no lugar do título, com as setas ao lado */
  semTitulo?: boolean;
  /* no lugar da linha pequena de cima, logo abaixo do título: a barra de sete dias do Hoje (Gus 21/12/2026, print 1-hoje; abaixo do título, Marcel 21/12/2026) */
  faixa?: ReactNode;
};

/* O balão da Mya (o jeito "balao" do CartaoSugestaoIA): saiu das abas com a linha da Mya (DEC-M-140) e com a Mya flutuante
   (DEC-M-171); fica só o valor de fora, fechado, para quem ainda lê o contexto */
type BalaoDaMya = { aberto: boolean; fechar: () => void; avisar: (tem: boolean) => void; lado: 'dir' | 'esq'; alinha: 'cima' | 'baixo' };
/* o campo da Mya mora logo abaixo do cartão principal de cada aba (Gus 28/12/2026, print 4d-campo-ordem, opção C): a aba põe
   <CampoDaTela /> onde ele fica, e a TelaSeda passa as sugestões e os toques por aqui */
type IaDaTela = { sugestoes: string[]; aoTocar: () => void; aoFalar?: () => void; aba?: AbaDoBanner; semCampo?: boolean; gratis: boolean; alvo?: string };
const ContextoDoCampo = createContext<IaDaTela | null>(null);
export function CampoDaTela() {
  const ia = useContext(ContextoDoCampo);
  if (!ia || ia.semCampo) return null;
  return (
    <AlvoPasseio nome={ia.alvo}>
      {ia.gratis && ia.aba ? <BannerDaMya aba={ia.aba} /> : <CampoMya sugestoes={ia.sugestoes} aoTocar={ia.aoTocar} aoFalar={ia.aoFalar} />}
    </AlvoPasseio>
  );
}
const ContextoDoBalao = createContext<BalaoDaMya>({ aberto: false, fechar: () => {}, avisar: () => {}, lado: 'dir', alinha: 'baixo' });
export const useBalaoDaMya = () => useContext(ContextoDoBalao);


/* o desfoque do vidro (o Android não desfoca bem: fica só a cor translúcida), como no MenuVidro */
const TEM_DESFOQUE = Platform.OS !== 'android';

export function TelaSeda({ contexto, titulo, children, rolagem, aoLadoDoTitulo, aoTocarTitulo, ia, abas, fixo, aoRolarTela, alvoDaMya, faixa, semTitulo }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { cores, modo, cor, caderno } = useSeda();
  const nav = useNavigation();
  /* no computador (src/tema/largura.ts): o "homya." mora no menu da lateral, e o conteúdo fica numa coluna no meio */
  const computador = useComputador();
  /* o Grátis com os planos ligados (como o useTravas de eu/Plus.tsx, que aqui criaria um ciclo) */
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  const sv = useAnimatedRef<Animated.ScrollView>();
  useImperativeHandle(rolagem, () => sv.current as unknown as ComponentRef<typeof ScrollView>, [sv]);
  /* a rolagem, para o vidro da faixa do alto aparecer quando algo passa por baixo dela */
  const y = useSharedValue(0);
  const vidroDoAlto = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, 12], [0, 1], Extrapolation.CLAMP) }));
  const aoRolarNaTela = useAnimatedScrollHandler(e => {
    y.value = e.contentOffset.y;
    scheduleOnRN(aoRolar, e.contentOffset.y);
    if (aoRolarTela) scheduleOnRN(aoRolarTela);
  });
  useEffect(() => {
    if (nav.isFocused()) mostrarMais();
    return nav.addListener('focus', mostrarMais);
  }, [nav]);
  useEffect(
    () =>
      aoPedirTopo(() => {
        if (nav.isFocused()) sv.current?.scrollTo({ y: 0, animated: true });
      }),
    [nav, sv],
  );
  return (
    <View style={[s.tela, { backgroundColor: cores.fundo }]}>
      {/* a luz fica parada atrás da rolagem, como um papel de parede (Gus, 04/12/2026: "não deveria ser fixo?") */}
      <Animated.View pointerEvents="none" style={[s.luz, { height }]}>
        <FundoLuz modo={modo} cor={cor} />
      </Animated.View>
      <SobeComTeclado style={{ flex: 1 }}>
      <Animated.ScrollView
        ref={sv}
        onScroll={aoRolarNaTela}
        scrollEventThrottle={16}
        style={s.tela}
        contentContainerStyle={{
          paddingTop: insets.top + ESPACO_SEDA[2],
          paddingBottom: computador
            ? ESPACO_SEDA[8] * 2 + (fixo ? ALTURA_DO_CAMPO_EMBAIXO : 0)
            : ia
              ? /* a Mya e o + ficam sempre à vista (Gus 11/12/2026): o fim da aba rola até acima do + */
                insets.bottom + ALTURA_DOS_FLUTUANTES + ESPACO_SEDA[4]
              : insets.bottom + MENU_SEDA.altura + 72 + (fixo ? ALTURA_DO_CAMPO_EMBAIXO : 0),
          paddingHorizontal: computador ? ESPACO_SEDA[8] : ESPACO_SEDA[6],
        }}>
        <View style={computador ? s.coluna : undefined}>
        {/* o lugar da faixa do alto, que fica parada por cima da rolagem (abaixo) */}
        <View style={s.lugarDoTopo} />
        {/* com a faixa (a barra de dias do Hoje), o título vem logo abaixo do alto e a faixa embaixo dele (Marcel 21/12/2026: a saudação
            colada na barra e longe do "homya."); sem ela, a linha pequena fica ao lado do título, em cinza, numa fileira só (Marcel 21/12/2026, DEC-M-221) */}
        {semTitulo && !aoLadoDoTitulo ? (
          <View style={s.semTitulo}>
            <Text accessibilityRole="header" style={s.escondido}>
              {titulo}
            </Text>
          </View>
        ) : (
        <View style={[s.tituloLinha, faixa ? s.tituloComFaixa : null]}>
          <Pressable
            disabled={!aoTocarTitulo}
            onPress={aoTocarTitulo?.aoTocar}
            accessibilityRole={aoTocarTitulo ? 'button' : 'header'}
            accessibilityLabel={aoTocarTitulo ? `${titulo}${contexto ? `, ${contexto}` : ''}. ${aoTocarTitulo.rotulo}` : undefined}
            style={s.tituloToque}>
            <View style={s.tituloEContexto}>
              <Text style={[s.titulo, caderno && s.tituloCaderno, { color: cores.texto }]} accessibilityRole="header" numberOfLines={1}>
                {semTitulo ? contexto : titulo}
              </Text>
              {semTitulo || faixa || !contexto ? null : (
                <Text style={[s.contexto, { color: cores['texto-suave'] }]} numberOfLines={1}>
                  {contexto}
                </Text>
              )}
            </View>
          </Pressable>
          {aoLadoDoTitulo}
        </View>
        )}
        {faixa ? <View style={s.faixa}>{faixa}</View> : null}
        <SeloRede noAlto />
        {abas ? <View style={s.abas}>{abas}</View> : null}
        <ContextoDoCampo.Provider value={ia ? { ...ia, gratis, alvo: alvoDaMya } : null}>
          <View style={s.conteudo}>{children}</View>
        </ContextoDoCampo.Provider>
        </View>
      </Animated.ScrollView>
      </SobeComTeclado>
      {/* a primeira faixa (a sua foto, o troféu, o sino e a Mya) fica parada no alto, independente da rolagem (Marcel 21/12/2026, DEC-M-220);
          o vidro por trás dela só aparece quando o conteúdo passa por baixo, como a barra do iPhone */}
      <View style={[s.alto, { paddingTop: insets.top + ESPACO_SEDA[2], paddingHorizontal: computador ? ESPACO_SEDA[8] : ESPACO_SEDA[6] }]} pointerEvents="box-none">
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, vidroDoAlto]}>
          {TEM_DESFOQUE ? <BlurView intensity={DESFOQUE.menu * 2} tint={modo === 'escuro' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} /> : null}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: cores['vidro-menu'], borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: cores.borda }]} />
        </Animated.View>
        <View style={computador ? s.coluna : undefined} pointerEvents="box-none">
          <View style={s.topo}>
            {/* a sua foto à esquerda, no lugar do "homya." (Gus 25/12/2026, DEC-M-245, print ajustes-a-mao/2-recomendado): os Ajustes a um
                toque de qualquer aba, onde a pessoa já procura a conta (Nubank, X, Spotify, Gmail); o nome já está no ícone do app.
                No computador também, no alto da coluna, igual (o "homya." segue no menu da lateral) */}
            {/* desde 28/12/2026 (Gus, DEC-M-250, prévia 4b-hoje-previa): o "homya." à esquerda e, à direita, o troféu, o sino e a sua foto,
                que abre a Você; a Mya foi para o menu de baixo. No computador o "homya." já está no menu da lateral */}
            {computador ? <View /> : <NomeDoAlto />}
            <View style={s.botoes}>
              <TrofeuDaLiga />
              <SinoSeda />
              <FotoDoAlto />
            </View>
          </View>
        </View>
      </View>
      {/* o botão fixo de baixo só nas telas sem a Mya (no celular); com ela, o lugar de baixo é do + (o fim da aba rola até acima dele) */}
      {ia && !computador ? null : fixo ? (
        <Embaixo baixo={computador ? ESPACO_SEDA[6] : insets.bottom + BAIXO_DO_CAMPO_IA}>
          <View style={[s.fixo, computador && s.coluna]}>{fixo}</View>
        </Embaixo>
      ) : null}
    </View>
  );
}

/* o botão fixo de baixo sai junto com o + só enquanto um campo tem o foco; a rolagem não o esconde (Gus 11/12/2026) */
function Embaixo({ baixo, children }: { baixo: number; children: ReactNode }) {
  const escondido = useMaisEscondido();
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(escondido ? 0 : 1, { duration: MOV.normal, easing: MOV.saida });
  }, [escondido, v]);
  const anim = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 24 }] }));
  return (
    <Animated.View pointerEvents={escondido ? 'none' : 'box-none'} style={[s.campoBaixo, { bottom: baixo }, anim]}>
      {children}
    </Animated.View>
  );
}

/* o "homya." no canto esquerdo do alto, com o ponto na cor da casa (como no menu da lateral do computador) */
function NomeDoAlto() {
  const { cores } = useSeda();
  return (
    <Text accessibilityRole="header" accessibilityLabel="Homya" style={[s.nome, { color: cores.texto }]}>
      homya<Text style={{ color: cores.marca }}>.</Text>
    </Text>
  );
}
/* a sua foto no canto direito do alto abre a Você (DEC-M-250; antes abria os Ajustes, DEC-M-245, que agora moram dentro da Você) */
function FotoDoAlto() {
  const router = useRouter();
  const { casa } = useSessao();
  const { ctx } = usePerfil();
  if (!casa) return <View style={s.foto} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${casa.display_name}. Abrir a Você`} onPress={() => router.navigate('/eu')} style={s.foto} hitSlop={4}>
      <View pointerEvents="none">
        <Avatar
          nome={casa.display_name}
          tamanho={36}
          foto={ctx ? fotoDe(ctx) : null}
          emoji={ctx ? emojiDe(ctx) : null}
        />
      </View>
    </Pressable>
  );
}

/* o troféu ao lado do sino abre a Liga das casas (Gus 12/12/2026 10:05Z: "a Liga não pode sair, seria interessante ter um ícone de
   troféu no alto do app, do lado de notificações, pra ficar mais visível"; DEC-M-099). Some com a liga desligada */
function TrofeuDaLiga() {
  const { liga } = useJogo();
  const { cores, caderno } = useSeda();
  const router = useRouter();
  if (!liga) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Liga das casas" onPress={() => router.push('/casa/liga')} style={[s.redondo, { borderColor: caderno ? 'transparent' : cores.borda }]}>
      <Trophy color={cores.texto} size={tam(20)} strokeWidth={2.4} />
    </Pressable>
  );
}

/* o sino num botão redondo de contorno fino; o número do que espera resposta no canto, invertido */
function SinoSeda() {
  const { abrir, novo, n } = useSino();
  const { cores, caderno } = useSeda();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n ? `Avisos: ${n} para você responder` : novo ? 'Avisos: tem novidade' : 'Avisos'}
      onPress={abrir}
      style={[s.redondo, { borderColor: caderno ? 'transparent' : cores.borda }]}>
      <Bell color={cores.texto} size={tam(20)} strokeWidth={2.4} />
      {n ? (
        <View style={[s.numero, { backgroundColor: cores.acao, borderColor: cores.fundo }]}>
          <Text style={[s.numeroTexto, { color: cores['acao-texto'] }]}>{n > 9 ? '9+' : n}</Text>
        </View>
      ) : novo ? (
        <View style={[s.novo, { backgroundColor: cores.marca, borderColor: cores.fundo }]} />
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  luz: { position: 'absolute', top: 0, left: 0, right: 0 },
  alto: { position: 'absolute', top: 0, left: 0, right: 0, paddingBottom: ESPACO_SEDA[2] },
  /* a altura da faixa do alto (o mínimo dela e a margem de cima), para o título ficar onde sempre esteve */
  lugarDoTopo: { height: 48 + ESPACO_SEDA[2] },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, marginTop: ESPACO_SEDA[2] },
  coluna: { width: '100%', maxWidth: LARGURA_DO_CONTEUDO, alignSelf: 'center' },
  campoBaixo: { position: 'absolute', left: ESPACO_SEDA[4], right: ESPACO_SEDA[4], flexDirection: 'row', alignItems: 'center' },
  fixo: { flex: 1 },
  abas: { marginTop: ESPACO_SEDA[3] },
  campoMya: { marginTop: ESPACO_SEDA[4] },
  foto: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  nome: { fontSize: tam(22), fontFamily: FONTE.media, letterSpacing: -tam(0.5) },
  redondo: { width: 44, height: 44, borderRadius: tam(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  numero: { position: 'absolute', right: -tam(2), top: -tam(2), minWidth: tam(18), height: tam(18), borderRadius: tam(9), borderWidth: 2, paddingHorizontal: tam(3), alignItems: 'center', justifyContent: 'center' },
  numeroTexto: { fontSize: tam(10), fontFamily: FONTE.semi },
  novo: { position: 'absolute', right: tam(2), top: tam(2), width: tam(10), height: tam(10), borderRadius: tam(5), borderWidth: 2 },
  contexto: { flexShrink: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  tituloEContexto: { flexDirection: 'row', alignItems: 'baseline', gap: ESPACO_SEDA[2] },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[6] },
  tituloComFaixa: { marginTop: ESPACO_SEDA[6] },
  tituloToque: { flex: 1 },
  /* o título do Caderno na Bricolage Grotesque, firme e apertado (fonte/min.css do Nivo, DEC-M-243) */
  tituloCaderno: { fontFamily: CADERNO.fonteTitulo, letterSpacing: -tam(1.3) },
  titulo: { flexShrink: 0, fontSize: tam(34), lineHeight: tam(40), letterSpacing: -tam(1), fontFamily: FONTE.regular },
  /* o título só para o leitor de tela (fora da vista) */
  semTitulo: { height: ESPACO_SEDA[2] },
  faixa: { marginTop: ESPACO_SEDA[3] },
  escondido: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  conteudo: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[4] },
});
