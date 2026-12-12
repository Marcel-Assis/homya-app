/* O passeio da aba (Gus 12/12/2026, prints ambientar-abas: "ambientar o usuário no começo pra ele saber onde clicar e o que acontece").
   Na primeira vez numa aba, a tela de verdade escurece e só o ponto explicado acende, com um anel na cor da casa; um balão ao lado
   diz, em linguagem simples, onde tocar e o que acontece. Poucos passos ("CASA · 1 DE 3"), X, Pular/Voltar e Próximo; o último diz
   "Entendi". Substitui a folha do GuiaSeda nas 5 abas.
   Cada ponto que o passeio mostra fica embrulhado em <AlvoPasseio nome="…">, que guarda onde ele está. O passo cujo ponto não está
   na tela agora (outra versão da tela, o computador sem a Mya flutuante, fora da rolagem) é pulado sozinho; sem nenhum, nada abre. */
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { X } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { BotaoSeda } from './Seda';

/* alvo: o nome do ponto, ou uma lista (vale o primeiro à vista: o botão da tela vazia e, sem ele, o cartão) */
export type PassoDoPasseio = { alvo: string | string[]; titulo: string; texto: string; exemplo?: ReactNode };
type Caixa = { x: number; y: number; w: number; h: number };
type Vista = ComponentRef<typeof View>;

/* onde estão os pontos: um nome pode ter mais de um dono (as abas ficam montadas); vale o que está à vista */
const ALVOS = new Map<string, Set<Vista>>();

export function AlvoPasseio({ nome, children }: { nome?: string; children: ReactNode }) {
  const ref = useRef<Vista>(null);
  useEffect(() => {
    const v = ref.current;
    if (!nome || !v) return;
    const lista = ALVOS.get(nome) ?? new Set<Vista>();
    lista.add(v);
    ALVOS.set(nome, lista);
    return () => {
      lista.delete(v);
    };
  }, [nome]);
  if (!nome) return <>{children}</>;
  return (
    <View ref={ref} collapsable={false}>
      {children}
    </View>
  );
}

const medir = (v: Vista) => new Promise<Caixa | null>(ok => v.measureInWindow((x, y, w, h) => ok(w > 0 && h > 0 ? { x, y, w, h } : null)));

/* a caixa do ponto à vista, ou null. Uma lista comprida acende só o começo (até um terço da tela), para sobrar lugar ao balão */
export async function ondeEsta(nome: string, largura: number, altura: number): Promise<Caixa | null> {
  for (const v of ALVOS.get(nome) ?? []) {
    const c = await medir(v);
    if (!c || c.x < -1 || c.x + c.w > largura + 1 || c.y < 0) continue;
    const h = Math.min(c.h, altura / 3);
    if (c.y + h <= altura + 1) return { ...c, h };
  }
  return null;
}

/* o retângulo de cantos redondos do furo, para o véu (svg: a tela inteira menos o furo) */
function furo(c: Caixa, r: number) {
  const { x, y, w, h } = c;
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

const FOLGA = 7; // o anel fica um pouco para fora do ponto
const VAO = 16; // entre o anel e o balão
const LARGURA_MAX = 420;

type Props = { aberto: boolean; secao: string; passos: PassoDoPasseio[]; aoFechar: () => void };

export function Passeio({ aberto, secao, passos, aoFechar }: Props) {
  const { cores } = useSeda();
  const { width: W, height: H } = useWindowDimensions();
  /* os passos que têm o ponto à vista (medidos ao abrir e quando a tela muda de tamanho), com o nome do ponto achado */
  const [vistos, setVistos] = useState<{ p: PassoDoPasseio; nome: string; c: Caixa }[] | null>(null);
  const [i, setI] = useState(0);
  const [alturaBalao, setAlturaBalao] = useState(0);
  /* a caixa do passo à vista, medida de novo enquanto ele está aberto: a aba ainda se ajeita depois de abrir (avisos que entram,
     cartões que crescem) e a Mya pode ter outro lugar; sem isso, o recorte ficava fora do ponto */
  const [agora, setAgora] = useState<Caixa | null>(null);
  useEffect(() => {
    if (!aberto) {
      setVistos(null);
      setI(0);
      return;
    }
    let vivo = true;
    /* espera a aba assentar (a primeira leitura e as animações de entrada) antes de medir */
    const t = setTimeout(async () => {
      const lista: { p: PassoDoPasseio; nome: string; c: Caixa }[] = [];
      for (const p of passos) {
        for (const nome of typeof p.alvo === 'string' ? [p.alvo] : p.alvo) {
          const c = await ondeEsta(nome, W, H);
          if (c) {
            lista.push({ p, nome, c });
            break;
          }
        }
      }
      if (!vivo) return;
      if (!lista.length) aoFechar();
      else setVistos(lista);
    }, 450);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [aberto, passos, W, H, aoFechar]);
  const nomeAgora = vistos?.[Math.min(i, vistos.length - 1)]?.nome;
  useEffect(() => {
    setAgora(null);
    if (!nomeAgora) return;
    let vivo = true;
    const medirAgora = () =>
      ondeEsta(nomeAgora, W, H).then(c => {
        if (vivo && c) setAgora(a => (a && Math.abs(a.x - c.x) < 1 && Math.abs(a.y - c.y) < 1 && Math.abs(a.w - c.w) < 1 && Math.abs(a.h - c.h) < 1 ? a : c));
      });
    void medirAgora();
    const t = setInterval(medirAgora, 400);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, [nomeAgora, W, H]);

  if (!aberto || !vistos?.length) return null;
  const n = vistos.length;
  const k = Math.min(i, n - 1);
  const { p } = vistos[k]!;
  const c0 = agora ?? vistos[k]!.c;
  const ultimo = k >= n - 1;
  const fechar = () => aoFechar();
  /* o anel em volta do ponto, sem sair da tela */
  const c = { x: Math.max(4, c0.x - FOLGA), y: Math.max(4, c0.y - FOLGA), w: 0, h: 0 };
  c.w = Math.min(W - 4, c0.x + c0.w + FOLGA) - c.x;
  c.h = Math.min(H - 4, c0.y + c0.h + FOLGA) - c.y;
  const raio = c.h < 72 ? c.h / 2 : 24;
  /* o balão vai do lado que tem espaço para ele (antes de medir, o lado da metade da tela); se não cabe em nenhum, vai no maior
     e fica preso dentro da tela, com o texto rolando, para Próximo/Entendi nunca saírem da vista (tela deitada, letra grande) */
  const M = ESPACO_SEDA[4];
  const abaixo = H - M - (c.y + c.h + VAO);
  const acima = c.y - VAO - M;
  const embaixo = !alturaBalao ? c.y + c.h / 2 < H / 2 : abaixo >= alturaBalao || (acima < alturaBalao && abaixo >= acima);
  const largura = Math.min(W - 2 * ESPACO_SEDA[4], LARGURA_MAX);
  const esquerda = Math.min(Math.max(ESPACO_SEDA[4], c.x + c.w / 2 - largura / 2), W - ESPACO_SEDA[4] - largura);
  const topo = embaixo ? c.y + c.h + VAO : c.y - VAO - alturaBalao;
  const ponta = Math.min(Math.max(24, c.x + c.w / 2 - esquerda), largura - 24);
  const rotulo = n > 1 ? `${secao} · ${k + 1} de ${n}` : secao;
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={fechar}>
      <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
        {/* o véu com o furo no ponto; tocar no véu não fecha (o passeio é curto e fecha no X ou no Pular) */}
        <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={`M0 0H${W}V${H}H0Z${furo(c, raio)}`} fill={cores.veu} fillRule="evenodd" />
        </Svg>
        <View pointerEvents="none" style={[s.anelFora, { left: c.x - 5, top: c.y - 5, width: c.w + 10, height: c.h + 10, borderRadius: raio + 5, borderColor: cores.marca }]} />
        <View pointerEvents="none" style={[s.anel, { left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: raio, borderColor: cores.marca }]} />
        <View
          onLayout={(e: LayoutChangeEvent) => setAlturaBalao(e.nativeEvent.layout.height)}
          style={[s.balao, { left: esquerda, top: Math.max(M, Math.min(topo, H - M - alturaBalao)), maxHeight: H - 2 * M, width: largura, backgroundColor: cores.superficie, borderColor: cores.borda, opacity: alturaBalao ? 1 : 0 }]}>
          <View pointerEvents="none" style={[s.ponta, embaixo ? s.pontaCima : s.pontaBaixo, { left: ponta - 8, backgroundColor: cores.superficie, borderColor: cores.borda }]} />
          <View style={s.topo}>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityLabel={n > 1 ? `${secao}, passo ${k + 1} de ${n}` : secao}>
              {rotulo.toUpperCase()}
            </Text>
            {/* o navegador põe o foco no X ao abrir a janela e desenhava um quadrado em volta dele: o X sai da ordem do Tab e fica sem esse
                contorno (o Esc, o Pular e o Entendi também fecham) */}
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar o passeio" onPress={fechar} hitSlop={8} focusable={false} style={[s.fechar, s.semContorno]}>
              <X color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView style={s.corpo} bounces={false}>
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
            {p.titulo}
          </Text>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>{p.texto}</Text>
          {p.exemplo ? (
            <View style={[s.exemplo, { backgroundColor: cores['superficie-2'] }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {p.exemplo}
            </View>
          ) : null}
          </ScrollView>
          <View style={s.pe}>
            {n > 1 ? (
              <View style={s.pontos} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {vistos.map((x, j) => (
                  <View key={x.p.titulo} style={[s.bolinha, { backgroundColor: j === k ? cores.texto : cores.borda, width: j === k ? tam(18) : tam(6) }]} />
                ))}
              </View>
            ) : (
              <View />
            )}
            <View style={s.botoes}>
              {k > 0 ? <BotaoSeda titulo="Voltar" contorno onPress={() => setI(k - 1)} /> : !ultimo ? <BotaoSeda titulo="Pular" contorno onPress={fechar} /> : null}
              <BotaoSeda titulo={ultimo ? 'Entendi' : 'Próximo'} onPress={ultimo ? fechar : () => setI(k + 1)} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  anel: { position: 'absolute', borderWidth: 2 },
  corpo: { flexGrow: 0, flexShrink: 1 },
  anelFora: { position: 'absolute', borderWidth: 4, opacity: 0.25 },
  balao: { position: 'absolute', borderWidth: 1, borderRadius: tam(22), paddingHorizontal: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[3], paddingBottom: ESPACO_SEDA[4] },
  ponta: { position: 'absolute', width: 16, height: 16, transform: [{ rotate: '45deg' }] },
  pontaCima: { top: -9, borderLeftWidth: 1, borderTopWidth: 1 },
  pontaBaixo: { bottom: -9, borderRightWidth: 1, borderBottomWidth: 1 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.6), fontFamily: FONTE.regular },
  semContorno: { outlineStyle: 'none' } as object,
  fechar: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center', marginVertical: -ESPACO_SEDA[2] },
  titulo: { fontSize: tam(21), lineHeight: tam(26), fontFamily: FONTE.semi, marginTop: ESPACO_SEDA[1], marginBottom: ESPACO_SEDA[1] },
  /* a explicação em letra de leitura (17): é para ler com calma */
  texto: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  exemplo: { borderRadius: tam(14), paddingHorizontal: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  pe: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[4] },
  pontos: { flexDirection: 'row', gap: tam(5), alignItems: 'center' },
  bolinha: { height: tam(6), borderRadius: 3 },
  botoes: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: ESPACO_SEDA[2] },
});
