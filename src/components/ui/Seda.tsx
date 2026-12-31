/* As peças da identidade Homya Seda (Gus, 04/12/2026, DEC-M-020). O guia, com as prévias de cada uma, é o design system "Homya Seda".
   - CartaoVidro: o bloco de informação sobre a luz do fundo (vidro desfocado, contorno fino e o fio de brilho no topo).
   - CampoIA: a única porta da IA, no topo de toda aba, com sugestões da seção trocando a cada 1,5 s.
   - Pilula: o status em uma ou duas palavras (ok, alerta, erro), na mesma linha do valor.
   - LinhaAgenda: data à esquerda, faixa da categoria, o que é e o check à direita (onde o polegar alcança).
   - MenuVidro: Casa · Compras · Hoje · Finanças · Pessoal (DEC-M-179), com o Hoje no meio num botão que sobe; sem botão de IA.
   Cores só de useSeda() (src/tema/seda.ts); letras da Hanken Grotesk (FONTE). As telas passam a usar estas peças uma a uma, com prints antes. */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Check, ChevronRight, Plus, type LucideIcon } from 'lucide-react-native';

import { MarcaIA } from './MarcaIA';

import { useSeda } from '@/tema/TemaProvider';
import { CADERNO, DESFOQUE, ESPACO_SEDA, LIMA, MENU_SEDA, MYA, NEON, RAIO_SEDA, TROCA_DA_SUGESTAO_MS, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import type { CategoriaSeda } from '@/dados/regras/hojeSeda';

/* o traço fica com 2 px em qualquer tamanho, como no Icone */
const traco = (t: number) => (2 * 24) / t;

/* ---------- CartaoVidro ---------- */
/* no Android o desfoque do expo-blur é caro e falha em aparelhos antigos: lá o cartão é sólido (superficie), com o mesmo raio e contorno */
const TEM_DESFOQUE = Platform.OS !== 'android';

/* semRecuo: as linhas encostam na borda (a lista agrupada, Grupo em ui/Lista.tsx, no mesmo vidro das abas) */
export function CartaoVidro({ children, estilo, solido, semRecuo }: { children: ReactNode; estilo?: StyleProp<ViewStyle>; solido?: boolean; semRecuo?: boolean }) {
  const { cores, modo, caderno } = useSeda();
  const vidro = TEM_DESFOQUE && !solido;
  /* no Caderno não há cartão: o bloco é só o texto sobre o papel, e a hierarquia vem da letra e do espaço (DEC-M-243) */
  if (caderno) return <View style={[s.cartaoCaderno, estilo]}>{children}</View>;
  return (
    <View
      style={[
        s.cartao,
        { borderColor: cores.borda, borderTopColor: cores.brilho, backgroundColor: vidro ? cores.vidro : cores.superficie },
        estilo,
      ]}>
      {vidro ? <BlurView intensity={DESFOQUE.vidro * 2} tint={modo === 'escuro' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} /> : null}
      <View style={semRecuo ? undefined : s.dentro}>{children}</View>
    </View>
  );
}

/* ---------- Realce (o marca-texto do Caderno) ---------- */
/* a palavra que avança ou foi escolhida (quanto falta, a aba ativa, a escolha feita): no claro, a faixa lima atrás da palavra, de 60% a 96%
   da altura; no escuro, a palavra em lima. Na Seda, o texto fica como está. Uma linha só. */
export function Realce({ children, estilo, ativo = true, centro }: { children: ReactNode; estilo?: StyleProp<TextStyle>; ativo?: boolean; centro?: boolean }) {
  const { cores, modo, caderno } = useSeda();
  if (!caderno || !ativo) return <Text style={[{ color: cores.texto }, estilo]}>{children}</Text>;
  if (modo === 'escuro') return <Text style={[estilo, { color: LIMA }]}>{children}</Text>;
  return (
    <View style={[s.realce, centro && s.realceCentro]}>
      <View style={[s.faixaRealce, { backgroundColor: LIMA }]} />
      <Text style={[estilo, { color: cores.texto }]}>{children}</Text>
    </View>
  );
}

/* ---------- ContornoNeon ---------- */
/* o fio fino em degradê (azul, violeta, rosa) por cima da borda de um campo da IA, como o do Gemini (Gus 06/12/2026): marca onde a IA
   mora sem pesar na tela. Só enfeite: não muda o toque nem o que o leitor de tela lê. raio = o mesmo do campo (a pílula usa a meia
   altura); forte = o campo em foco (o fio acende por inteiro). */
const SEM_LEITOR = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
/* vivo (Gus 06/12/2026, o chat da IA): uma luz gira devagar atrás da caixa toda e só escapa um pouco pelas bordas, como um halo
   (o brilho que corria pela borda pareceu uma cobrinha). É um degradê cuja direção gira em volta do centro, desenhado em traços
   largos e bem transparentes por trás do campo; roda na linha da interface (Reanimated), uma volta a cada NEON_VOLTA_MS. Quem pediu
   menos movimento vê só a borda parada, como antes. */
/* a Mya (Gus 10/12/2026, DEC-M-069): os três tons da cor da casa (mya-1..3), uma volta a cada 5 s (MYA.giroS) */
const NEON_VOLTA_MS = MYA.giroS * 1000;
const HALO = 10; // quanto a luz pode escapar para fora da caixa, em px
const GradienteAnimado = Animated.createAnimatedComponent(LinearGradient);

function LuzGirando({ w, h, r, cores }: { w: number; h: number; r: number; cores: Record<string, string> }) {
  const gid = `luz${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    p.value = withRepeat(withTiming(1, { duration: NEON_VOLTA_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(p);
  }, [p]);
  const cx = w / 2 + HALO, cy = h / 2 + HALO, R = Math.max(w, h) / 2;
  const props = useAnimatedProps(() => {
    const a = p.value * 2 * Math.PI;
    const dx = Math.cos(a) * R, dy = Math.sin(a) * R;
    return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy };
  });
  const caixa = { x: HALO, y: HALO, width: w, height: h, rx: r, ry: r, fill: 'none', stroke: `url(#${gid})` } as const;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -HALO, top: -HALO }} {...SEM_LEITOR}>
      <Svg width={w + 2 * HALO} height={h + 2 * HALO}>
        <Defs>
          <GradienteAnimado id={gid} gradientUnits="userSpaceOnUse" animatedProps={props}>
            <Stop offset="0" stopColor={cores['mya-1']} stopOpacity={0} />
            <Stop offset="0.45" stopColor={cores['mya-1']} stopOpacity={0} />
            <Stop offset="0.75" stopColor={cores['mya-1']} stopOpacity={0.7} />
            <Stop offset="0.9" stopColor={cores['mya-2']} stopOpacity={1} />
            <Stop offset="1" stopColor={cores['mya-3']} stopOpacity={1} />
          </GradienteAnimado>
        </Defs>
        {/* do mais largo e apagado ao mais fino: imita o desfoque de uma luz sem pesar no aparelho */}
        {[2, 1.6, 1.2, 0.85, 0.5].map((l, i) => (
          <Rect key={l} {...caixa} strokeWidth={HALO * l} strokeOpacity={[0.04, 0.05, 0.07, 0.09, 0.13][i]} />
        ))}
        <Rect {...caixa} strokeWidth={NEON.traco * 2.5} strokeOpacity={0.5} />
      </Svg>
    </View>
  );
}

/* O brilho translúcido que gira em volta do campo da Mya (Gus 28/12/2026, GIF 7-campo-mya-brilho e prévia 4b-hoje-previa): uma
   borda de 1,5 px nas cores do brilho da Mya (âmbar, rosa e ametista), com uma faixa de luz que dá a volta a cada NEON_VOLTA_MS.
   Desenhada por dentro da caixa, com o raio de dentro = raio de fora − borda, para não comer os cantos ("cuidado com as bordas
   sendo comidas", Gus). Com "reduzir movimento", a luz fica parada. Fica atrás do conteúdo (pointerEvents none). */
export function BordaQueGira({ w, h, raio, parada }: { w: number; h: number; raio: number; parada?: boolean }) {
  const { cores } = useSeda();
  const gid = `gira${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    if (!parada) p.value = withRepeat(withTiming(1, { duration: NEON_VOLTA_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(p);
  }, [p, parada]);
  const cx = w / 2, cy = h / 2, R = Math.max(w, h) / 2;
  const props = useAnimatedProps(() => {
    const a = p.value * 2 * Math.PI;
    const dx = Math.cos(a) * R, dy = Math.sin(a) * R;
    return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy };
  });
  const b = 1.5;
  const r = Math.max(0, Math.min(raio, h / 2) - b / 2);
  const caixa = { x: b / 2, y: b / 2, width: Math.max(0, w - b), height: Math.max(0, h - b), rx: r, ry: r, fill: 'none', stroke: `url(#${gid})` } as const;
  if (!w || !h) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} {...SEM_LEITOR}>
      <Svg width={w} height={h}>
        <Defs>
          <GradienteAnimado id={gid} gradientUnits="userSpaceOnUse" animatedProps={props}>
            <Stop offset="0" stopColor={cores['anel-ametista']} stopOpacity={0.15} />
            <Stop offset="0.45" stopColor={cores['anel-ametista']} stopOpacity={0.15} />
            <Stop offset="0.7" stopColor={cores['anel-ametista']} stopOpacity={0.85} />
            <Stop offset="0.85" stopColor={cores['anel-rosa']} stopOpacity={1} />
            <Stop offset="1" stopColor={cores['anel-ambar']} stopOpacity={1} />
          </GradienteAnimado>
        </Defs>
        {/* a luz que vaza para dentro, larga e bem transparente, e a borda fina por cima */}
        <Rect {...caixa} strokeWidth={b * 5} strokeOpacity={0.12} />
        <Rect {...caixa} strokeWidth={b} />
      </Svg>
    </View>
  );
}

export function ContornoNeon({ children, raio, forte, vivo }: { children: ReactNode; raio: number; forte?: boolean; vivo?: boolean }) {
  const { cores, modo, caderno } = useSeda();
  const menos = useMenosMovimento();
  const id = `neon${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [t, setT] = useState({ w: 0, h: 0 });
  /* no Caderno não há contorno nem luz: a Mya já diz que é a IA (DEC-M-243) */
  if (caderno) return <View>{children}</View>;
  const m = NEON.traco / 2;
  const r = Math.max(0, Math.min(raio, t.h / 2) - m);
  return (
    <View onLayout={e => setT({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {vivo && !menos && t.w > 0 ? <LuzGirando w={t.w} h={t.h} r={Math.min(raio, t.h / 2)} cores={cores} /> : null}
      {children}
      {t.w > 0 ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} {...SEM_LEITOR}>
          <Svg width={t.w} height={t.h}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0.4">
                <Stop offset="0" stopColor={cores['mya-1']} />
                <Stop offset="0.55" stopColor={cores['mya-2']} />
                <Stop offset="1" stopColor={cores['mya-3']} />
              </LinearGradient>
            </Defs>
            <Rect
              x={m}
              y={m}
              width={t.w - NEON.traco}
              height={t.h - NEON.traco}
              rx={r}
              ry={r}
              fill="none"
              stroke={`url(#${id})`}
              strokeWidth={NEON.traco}
              strokeOpacity={forte ? 1 : NEON.opacidade[modo]}
            />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

/* ---------- CampoIA ---------- */
function useMenosMovimento() {
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setMenos)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setMenos);
    return () => sub.remove();
  }, []);
  return menos;
}

/* compacto: a pílula de 44 px de baixo da TelaSeda (Gus 05/12/2026, topo mais enxuto): sem os pontinhos, letra menor */
/* contador: quantos pedidos da IA restam no mês (regras/usoIA.ts), na ponta direita do campo, em tom de status */
/* aoMais (redesenho aprovado pelo Gus 10/12/2026, etapa 1): o + mora dentro do campo, à esquerda, e abre o Criar da aba (o botão
   redondo flutuante saiu das abas). Anotar à mão e pedir à IA ficam no mesmo lugar. Com ele, o campo começa no convite
   (dica: "Peça ou anote algo…") e depois mostra as sugestões da aba entre aspas, uma de cada vez. */
export function CampoIA({ sugestoes, aoTocar, compacto, solido, contador, aoMais, dica }: { sugestoes: string[]; aoTocar: () => void; compacto?: boolean; solido?: boolean; contador?: { texto: string; rotulo: string; tom: 'suave' | 'alerta' | 'erro' } | null; aoMais?: () => void; dica?: string }) {
  const { cores } = useSeda();
  const menos = useMenosMovimento();
  const [i, setI] = useState(0);
  const frases = dica ? [dica, ...sugestoes] : sugestoes;
  const n = frases.length;
  useEffect(() => {
    if (menos || n < 2) return;
    const t = setInterval(() => setI(x => (x + 1) % n), TROCA_DA_SUGESTAO_MS);
    return () => clearInterval(t);
  }, [menos, n]);
  const atual = frases[i % Math.max(n, 1)] ?? '';
  const ehDica = !!dica && atual === dica;
  const exemplo = sugestoes[0] ?? '';
  return (
    <View style={compacto ? s.campoCompactoToque : undefined}>
      <ContornoNeon raio={compacto ? RAIO_SEDA.pilula : RAIO_SEDA.campo} vivo>
        <CartaoVidro solido={solido} estilo={compacto ? s.campoCompacto : { borderRadius: RAIO_SEDA.campo }}>
          <View style={compacto ? [s.campoCompactoDentro, aoMais && s.campoComMais] : s.campo}>
            {aoMais ? (
              <Pressable onPress={aoMais} accessibilityRole="button" accessibilityLabel="Criar: anotar à mão" hitSlop={4} style={[s.maisDoCampo, { backgroundColor: cores.superficie }]}>
                <Plus color={cores.texto} size={tam(20)} strokeWidth={traco(tam(20))} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={aoTocar}
              accessibilityRole="search"
              accessibilityLabel={`Pedir à Mya. Exemplo: ${ehDica ? exemplo : atual}${contador ? `. ${contador.rotulo}` : ''}`}
              style={s.campoToque}>
              {aoMais ? null : <MarcaIA tamanho={compacto ? 21 : 22} />}
              <Text numberOfLines={1} style={[s.campoTexto, compacto && s.campoCompactoTexto, { color: cores['texto-suave'] }]}>
                {ehDica ? atual : `“${atual}”`}
              </Text>
              {contador ? (
                <Text style={[s.contador, { color: contador.tom === 'suave' ? cores['texto-suave'] : cores[contador.tom] }]}>{contador.texto}</Text>
              ) : null}
              {/* com o + à esquerda, a Mya fica na ponta direita do campo (print 10 da Mya) */}
              {aoMais ? <MarcaIA tamanho={compacto ? 21 : 22} /> : null}
              {n > 1 && !compacto ? (
                <View style={s.pontos}>
                  {frases.map((x, k) => (
                    <View key={x} style={[s.ponto, { backgroundColor: k === i % n ? cores['texto-suave'] : cores.barra }]} />
                  ))}
                </View>
              ) : null}
            </Pressable>
          </View>
        </CartaoVidro>
      </ContornoNeon>
    </View>
  );
}

/* ---------- BotaoSeda ---------- */
/* o botão da Seda: invertido (claro no escuro, escuro no claro), nunca verde; o de contorno para a ação secundária */
export function BotaoSeda({
  titulo,
  onPress,
  contorno,
  enviando,
  disabled,
  rotulo,
}: {
  titulo: string;
  onPress: () => void;
  contorno?: boolean;
  enviando?: boolean;
  disabled?: boolean;
  rotulo?: string;
}) {
  const { cores } = useSeda();
  const parado = disabled || enviando;
  return (
    <Pressable
      onPress={onPress}
      disabled={parado}
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? titulo}
      accessibilityState={{ disabled: !!parado, busy: !!enviando }}
      style={({ pressed }) => [
        s.botao,
        contorno ? { borderWidth: 1, borderColor: cores.borda } : { backgroundColor: cores.acao },
        (pressed || disabled) && { opacity: 0.6 },
      ]}>
      {enviando ? (
        <ActivityIndicator color={contorno ? cores.texto : cores['acao-texto']} />
      ) : (
        <Text style={[s.botaoTexto, { color: contorno ? cores.texto : cores['acao-texto'] }]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

/* ---------- Pilula ---------- */
export type TomDaPilula = 'ok' | 'alerta' | 'erro';
const FUNDO_DA_PILULA: Record<TomDaPilula, CorSeda> = { ok: 'ok-fundo', alerta: 'alerta-fundo', erro: 'erro-fundo' };

export function Pilula({ tom, children }: { tom: TomDaPilula; children: string }) {
  const { cores } = useSeda();
  return (
    <View style={[s.pilula, { backgroundColor: cores[FUNDO_DA_PILULA[tom]] }]}>
      <Text style={[s.pilulaTexto, { color: cores[tom] }]}>{children}</Text>
    </View>
  );
}

/* ---------- LinhaAgenda ---------- */
export type CategoriaDaAgenda = CategoriaSeda;


type LinhaAgendaProps = {
  /* a coluna da esquerda: na agenda da semana, o dia ('QUA' e '10'); no Hoje, a hora ('' e '19h') ou 'SEM\nHORA' pequeno sem hora (dia vazio) */
  semana: string;
  dia: string;
  categoria: CategoriaDaAgenda;
  nome: string;
  detalhe?: string;
  /* as iniciais e a cor do morador (1 ou 2) que aparecem antes do detalhe */
  morador?: { iniciais: string; n: 1 | 2 };
  feito: boolean;
  /* sem aoMarcar (o compromisso, o filme, as atrasadas de outros meses), o lugar do check vira a seta de abrir */
  aoMarcar?: () => void;
  aoTocar?: () => void;
  /* o nome que o leitor de tela diz no toque da linha (sem ele, o nome) */
  rotuloTocar?: string;
  /* no lugar da data, uma figura (o ícone do produto na lista de Compras) */
  figura?: ReactNode;
  /* sem a coluna da data (a lista de Compras: só a faixa, o nome e o detalhe; redesenho de 10/12/2026) */
  semData?: boolean;
  /* o check maior (o modo mercado, para tocar com o carrinho na mão) */
  grande?: boolean;
  /* no lugar do check, a ação escrita numa pílula ("Paguei" em Finanças, redesenho de 10/12/2026) */
  acao?: { titulo: string; aoTocar: () => void; rotulo?: string };
  /* uma ação a mais numa pílula, antes do check (o "Amanhã" da tarefa atrasada no Hoje: Gus 14/12/2026, print 2 da coerência) */
  pilula?: { titulo: string; aoTocar: () => void; rotulo?: string };
  /* atrasado: a faixa e o detalhe na cor de erro, igual em toda lista (pente fino de UX, Gus 13/12/2026) */
  atrasado?: boolean;
  /* o detalhe numa linha só, cortado com reticências na tela estreita (o prato de hoje no Hoje: Gus 13/12/2026, "desproporcional") */
  detalheCurto?: boolean;
  /* de qual aba a linha veio, em cor no começo do detalhe ("Casa · era ontem"): o Hoje junta tudo (DEC-M-240) */
  setor?: { texto: string; cor: CorSeda };
  /* um controle antes do check (a bolinha do cronômetro da tarefa, DEC-M-259) */
  controle?: ReactNode;
};

export function LinhaAgenda({ semana, dia, categoria, nome, detalhe, morador, feito, aoMarcar, aoTocar, rotuloTocar, figura, acao, pilula, semData, grande, atrasado, detalheCurto, setor, controle }: LinhaAgendaProps) {
  const { cores, modo, caderno } = useSeda();
  const fundoMorador = morador ? cores[morador.n === 1 ? 'morador-1' : 'morador-2'] : undefined;
  const letraMorador = morador ? cores[morador.n === 1 ? 'morador-1-texto' : 'morador-2-texto'] : undefined;
  return (
    <View style={s.agenda}>
      <Pressable
        onPress={aoTocar}
        disabled={!aoTocar}
        style={s.agendaToque}
        accessibilityRole={aoTocar ? 'button' : undefined}
        accessibilityLabel={[rotuloTocar ?? nome, setor && !feito ? setor.texto : null, detalhe].filter(Boolean).join(', ')}>
        {semData ? null : <View style={s.data}>
          {figura ?? (
            <>
              {semana ? <Text style={[s.semana, s.semanaCentro, { color: cores['texto-suave'] }]}>{semana}</Text> : null}
              {dia ? <Text style={[s.dia, { color: cores.texto }]}>{dia}</Text> : null}
            </>
          )}
        </View>}
        {/* no Caderno a faixa sai: de onde a linha vem fica no ponto de 8 px do detalhe */}
        {caderno ? null : <View style={[s.faixa, { backgroundColor: atrasado && !feito ? cores.erro : cores[categoria] }]} />}
        <View style={s.agendaTexto}>
          <Text style={[s.nome, { color: feito ? cores['texto-suave'] : cores.texto }, feito && s.riscado]}>{nome}</Text>
          {detalhe || morador || (setor && !feito) ? (
            <View style={s.detalheLinha}>
              {morador ? (
                <View style={[s.morador, { backgroundColor: fundoMorador }]}>
                  <Text style={[s.moradorTexto, { color: letraMorador }]}>{morador.iniciais}</Text>
                </View>
              ) : null}
              {detalhe || (setor && !feito) ? (
                <Text numberOfLines={detalheCurto ? 1 : undefined} style={[s.detalhe, { color: atrasado && !feito ? cores.erro : cores['texto-suave'] }]}>
                  {setor && !feito && caderno ? <Text style={{ color: cores[setor.cor] }}>{'● '}</Text> : null}
                  {setor && !feito ? <Text style={[s.setor, { color: caderno ? cores['texto-suave'] : cores[setor.cor] }]}>{setor.texto}</Text> : null}
                  {setor && !feito && detalhe ? ' · ' : null}
                  {detalhe}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>
      {controle}
      {pilula && !acao ? (
        <Pressable
          onPress={pilula.aoTocar}
          accessibilityRole="button"
          accessibilityLabel={pilula.rotulo ?? `${pilula.titulo}: ${nome}`}
          hitSlop={4}
          style={({ pressed }) => [s.acaoLinha, caderno ? s.acaoCaderno : { backgroundColor: cores.superficie, borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
          <Text style={[s.acaoLinhaTexto, caderno && s.acaoCadernoTexto, { color: cores.texto }]}>{pilula.titulo}</Text>
        </Pressable>
      ) : null}
      {acao ? (
        <Pressable
          onPress={acao.aoTocar}
          accessibilityRole="button"
          accessibilityLabel={acao.rotulo ?? `${acao.titulo}: ${nome}`}
          hitSlop={4}
          style={({ pressed }) => [s.acaoLinha, caderno ? s.acaoCaderno : { backgroundColor: cores.superficie, borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
          <Text style={[s.acaoLinhaTexto, caderno && s.acaoCadernoTexto, { color: cores.texto }]}>{acao.titulo}</Text>
        </Pressable>
      ) : aoMarcar ? (
      <Pressable
        onPress={aoMarcar}
        hitSlop={10}
        style={[s.checkToque, caderno && s.checkToqueCaderno]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: feito }}
        accessibilityLabel={nome}>
        {caderno ? (
          /* o círculo do Caderno: cheio e suave, de 44 px, com o anel fino que dá 3:1; feito = círculo de tinta com o check */
          <View style={[s.checkCaderno, feito ? { backgroundColor: cores.texto, borderColor: cores.texto } : { backgroundColor: CADERNO.circulo[modo], borderColor: CADERNO.anel[modo] }]}>
            {feito ? <Check color={cores.fundo} size={tam(20)} strokeWidth={2.6} /> : null}
          </View>
        ) : (
        <View style={[s.check, grande && s.checkGrande, feito ? { backgroundColor: cores.texto, borderColor: cores.texto } : { borderColor: cores['texto-suave'] }]}>
          {feito ? <Check color={cores.fundo} size={tam(grande ? 18 : 14)} strokeWidth={3} /> : null}
        </View>
        )}
      </Pressable>
      ) : (
        <Pressable onPress={aoTocar} disabled={!aoTocar} style={s.checkToque} accessibilityElementsHidden importantForAccessibility="no">
          <ChevronRight color={cores['texto-suave']} size={tam(20)} strokeWidth={traco(tam(20))} />
        </Pressable>
      )}
    </View>
  );
}

/* ---------- MenuVidro ---------- */
/* o ícone do meio (a linha do tempo do Hoje, Gus 04/12/2026) fica parado: a órbita que girava saiu */
/* cor: a cor da área no menu (Gus 28/12/2026, DEC-M-251, print 9b-menu-selecionado): o ícone fica sempre nela; aberta, a pílula suave atrás do ícone e o nome em negrito na mesma cor */
export type AbaDoMenu = { id: string; nome: string; icone: LucideIcon; cor?: CorSeda };

/* as abas na ordem do menu, todas iguais (o botão redondo do meio saiu em 28/12/2026, DEC-M-251). `novas`: as abas com algo que você
   ainda não viu (um ponto no ícone, e "novidade" no leitor de tela) */
export function MenuVidro({
  abas,
  ativa,
  aoTocar,
  novas,
}: {
  abas: AbaDoMenu[];
  ativa: string;
  aoTocar: (id: string) => void;
  novas?: ReadonlySet<string>;
}) {
  const { cores, modo, caderno } = useSeda();
  const ponto = (id: string) => (novas?.has(id) && id !== ativa ? <View style={[s.novidade, { backgroundColor: cores.marca, borderColor: cores.fundo }]} /> : null);
  const rotulo = (a: AbaDoMenu) => (novas?.has(a.id) && a.id !== ativa ? `${a.nome} (novidade)` : a.nome);
  /* no Caderno: o ícone pequeno e a palavra, sem vidro, sem contorno e sem o botão do meio; a aba ativa leva o marca-texto
     (Gus 25/12/2026: os ícones ficam só no menu, porque 5 palavras soltas são difíceis de achar de relance) */
  if (caderno)
    return (
      <View style={[s.menuCaderno, { backgroundColor: cores['vidro-menu'] }]} accessibilityRole="tablist">
        {abas.map(a => {
          const on = a.id === ativa;
          const I = a.icone;
          return (
            <Pressable key={a.id} onPress={() => aoTocar(a.id)} style={s.aba} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={rotulo(a)}>
              <View>
                <I color={on ? cores.texto : cores['texto-suave']} size={tam(20)} strokeWidth={traco(tam(20))} />
                {ponto(a.id)}
              </View>
              <Realce centro ativo={on} estilo={[s.abaNomeCaderno, { color: cores['texto-suave'] }, on && s.abaNomeCadernoOn]}>
                {a.nome}
              </Realce>
            </Pressable>
          );
        })}
      </View>
    );
  return (
    <View
      style={[s.menu, { borderColor: cores.borda, borderTopColor: cores.brilho, backgroundColor: TEM_DESFOQUE ? cores['vidro-menu'] : cores.superficie }]}
      accessibilityRole="tablist">
      {TEM_DESFOQUE ? (
        <BlurView intensity={DESFOQUE.menu * 2} tint={modo === 'escuro' ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, { borderRadius: RAIO_SEDA.menu }]} />
      ) : null}
      {abas.map(a => {
        const on = a.id === ativa;
        const tinta = cores[a.cor ?? 'texto'];
        const I = a.icone;
        return (
          <Pressable key={a.id} onPress={() => aoTocar(a.id)} style={s.aba} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={rotulo(a)}>
            <View style={[s.pilulaDaAba, on && { backgroundColor: `${tinta.slice(0, 7)}26` }]}>
              <I color={a.cor || on ? tinta : cores['texto-suave']} size={tam(22)} strokeWidth={traco(tam(22))} />
              {ponto(a.id)}
            </View>
            <Text style={[s.abaNome, { color: on ? tinta : cores['texto-suave'] }, on && s.abaNomeOn]}>{a.nome}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  cartao: { borderRadius: RAIO_SEDA.cartao, borderWidth: 1, overflow: 'hidden' },
  dentro: { padding: ESPACO_SEDA[4] },
  cartaoCaderno: { paddingVertical: ESPACO_SEDA[2] },
  realce: { alignSelf: 'flex-start' },
  realceCentro: { alignSelf: 'center' },
  faixaRealce: { position: 'absolute', left: -2, right: -2, top: '60%', bottom: '4%' },
  checkToqueCaderno: { width: CADERNO.tamanhoDoCirculo, height: CADERNO.tamanhoDoCirculo, marginRight: 0 },
  checkCaderno: { width: CADERNO.tamanhoDoCirculo, height: CADERNO.tamanhoDoCirculo, borderRadius: CADERNO.tamanhoDoCirculo / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  acaoCaderno: { borderWidth: 0, paddingHorizontal: 0 },
  acaoCadernoTexto: { fontFamily: FONTE.forte, fontSize: tam(16) },
  menuCaderno: { height: MENU_SEDA.altura, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: ESPACO_SEDA[2] },
  abaNomeCaderno: { fontSize: tam(13), fontFamily: FONTE.regular },
  abaNomeCadernoOn: { fontFamily: FONTE.forte },
  campo: { flexDirection: 'row', alignItems: 'center', gap: tam(10), marginVertical: -tam(4), minHeight: ESPACO_SEDA.toque - 8 },
  campoTexto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  campoCompactoToque: { flex: 1 },
  campoCompacto: { borderRadius: RAIO_SEDA.pilula },
  campoCompactoDentro: { flexDirection: 'row', alignItems: 'center', gap: tam(8), minHeight: ESPACO_SEDA.toque - 2, margin: -ESPACO_SEDA[5], paddingHorizontal: ESPACO_SEDA[4] },
  campoCompactoTexto: { fontSize: tam(15) },
  campoComMais: { paddingLeft: tam(6) },
  campoToque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: tam(8), alignSelf: 'stretch' },
  maisDoCampo: { width: tam(38), height: tam(38), borderRadius: tam(19), alignItems: 'center', justifyContent: 'center' },
  contador: { fontSize: tam(13), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  pontos: { flexDirection: 'row', gap: tam(3) },
  ponto: { width: tam(4), height: tam(4), borderRadius: tam(2) },
  botao: { flex: 1, minHeight: ESPACO_SEDA.toque + 4, borderRadius: RAIO_SEDA.botao, alignItems: 'center', justifyContent: 'center', paddingHorizontal: ESPACO_SEDA[4] },
  botaoTexto: { fontSize: tam(16), fontFamily: FONTE.semi },
  pilula: { borderRadius: RAIO_SEDA.pilula, paddingHorizontal: tam(9), paddingVertical: tam(3), alignSelf: 'center' },
  pilulaTexto: { fontSize: tam(12), lineHeight: tam(15), fontFamily: FONTE.semi },
  agenda: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  /* Seda mais limpa (Gus 27/12/2026, DEC-M-249): mais espaço entre as linhas e letra maior (título 18, linha de baixo 14) */
  agendaToque: { flex: 1, flexDirection: 'row', alignItems: 'stretch', gap: ESPACO_SEDA[3], paddingVertical: tam(14), minHeight: ESPACO_SEDA.toque },
  /* cabe "15h30" e "QUA 10" */
  data: { width: 48, alignItems: 'center', justifyContent: 'center' },
  semana: { fontSize: tam(10), letterSpacing: tam(1), fontFamily: FONTE.regular },
  semanaCentro: { textAlign: 'center', lineHeight: tam(13) },
  dia: { fontSize: tam(18), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  faixa: { width: tam(3), borderRadius: RAIO_SEDA.faixa },
  agendaTexto: { flex: 1, justifyContent: 'center' },
  nome: { fontSize: tam(18), fontFamily: FONTE.media },
  riscado: { textDecorationLine: 'line-through' },
  detalheLinha: { flexDirection: 'row', alignItems: 'center', gap: tam(6), marginTop: tam(3) },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular, flexShrink: 1 },
  setor: { fontFamily: FONTE.semi },
  morador: { width: tam(16), height: tam(16), borderRadius: tam(8), alignItems: 'center', justifyContent: 'center' },
  moradorTexto: { fontSize: tam(8), fontFamily: FONTE.forte },
  checkToque: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center', marginRight: -tam(10) },
  checkGrande: { width: tam(30), height: tam(30), borderRadius: tam(15) },
  acaoLinha: { minHeight: ESPACO_SEDA.toque - 6, paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  acaoLinhaTexto: { fontSize: tam(15), fontFamily: FONTE.semi },
  check: { width: tam(24), height: tam(24), borderRadius: tam(12), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  menu: {
    height: MENU_SEDA.altura,
    marginHorizontal: MENU_SEDA.margem,
    borderRadius: RAIO_SEDA.menu,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: ESPACO_SEDA[2],
  },
  aba: { alignItems: 'center', gap: tam(2), width: 62, minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  abaNome: { fontSize: tam(11), fontFamily: FONTE.regular },
  novidade: { position: 'absolute', right: -tam(3), top: -tam(2), width: tam(10), height: tam(10), borderRadius: tam(5), borderWidth: 2 },
  abaNomeOn: { fontFamily: FONTE.semi },
  pilulaDaAba: { width: tam(48), height: tam(30), borderRadius: tam(15), alignItems: 'center', justifyContent: 'center' },
});
