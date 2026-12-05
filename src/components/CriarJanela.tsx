/* Criar (o + do menu, em qualquer tela). Gus 16/11: sem o campo de escrever; só as opções prontas, e cada uma abre a janela ou a
   página dela, com as opções de criar ali. Para não ser muita decisão, ficam à vista só as 4 que mais servem na criação rápida da
   seção onde a pessoa está (PRIMEIRO_DA_SECAO); na Seda (Gus, 04/12) as outras ficam todas à vista, numa grade embaixo. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, CalendarDays, CircleCheck, ClipboardList, Dumbbell, FileText, Fuel, GraduationCap, Pill, PiggyBank, Plus, Receipt, Repeat, Salad, ShoppingCart, StickyNote, X, type LucideIcon } from 'lucide-react-native';

import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { Apertavel, CartaoVidro, MOV } from '@/components/ui';
import { GRUPOS_CRIAR, gruposDaSecao, sugeridas, type Destino, type OpcaoCriar, type SecaoCriar } from '@/dados/regras/busca';
import { gravar, ler } from '@/lib/guardado';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

/* abrir(secao?): a seção escolhe as 4 à vista (Gus, 01/11); criar(id): abre direto a janela ou a página de uma opção
   (o vazio de Tarefas abre a Nova tarefa, os Primeiros passos abrem o que cada um pede) */
type Abrir = { abrir: (secao?: SecaoCriar) => void; criar: (id: string) => void };
const Ctx = createContext<Abrir>({ abrir: () => {}, criar: () => {} });
export const useAbrirCriar = () => useContext(Ctx).abrir;
export const useCriarDireto = () => useContext(Ctx).criar;

const ICONES_CRIAR: Record<string, LucideIcon> = {
  tarefa: CircleCheck,
  compromisso: CalendarDays,
  projeto: ClipboardList,
  compra: ShoppingCart,
  habito: Repeat,
  treino: Dumbbell,
  estudo: GraduationCap,
  dieta: Salad,
  remedio: Pill,
  notas: StickyNote,
  gasto: Receipt,
  conta: FileText,
  juntar: PiggyBank,
  abastecer: Fuel,
  rotina: CalendarClock,
};

/* Criar na Seda (Gus, 04/12: "rever o design da página de dentro do botão"): as 4 da seção em ladrilhos de vidro, ícone no tom do texto
   (a cor fica para status e categoria) e o nome embaixo; as outras, todas à vista numa grade de duas colunas dentro de um cartão,
   sem o "Mais opções" recolhido (era um toque a mais para achar Treino, Estudo, Dieta). Ordem das outras: as sugeridas pelo uso primeiro */
/* o ícone Lucide com a cor da Seda (o Icone das peças antigas só aceita os tokens do Suave) */
function IconeSeda({ icone: I, tamanho, cor }: { icone: LucideIcon; tamanho: number; cor: string }) {
  return <I color={cor} size={tamanho} strokeWidth={(2 * 24) / tamanho} />;
}

function Ladrilho({ o, aoIr }: { o: OpcaoCriar; aoIr: (d: Destino) => void }) {
  const { cores } = useSeda();
  return (
    <Apertavel quanto={0.97} accessibilityRole="button" accessibilityLabel={`Criar: ${o.titulo}`} onPress={() => aoIr(o.ir)} style={s.ladrilho}>
      <CartaoVidro estilo={s.ladrilhoCartao}>
        <View style={s.ladrilhoDentro}>
          <IconeSeda icone={ICONES_CRIAR[o.id] ?? Plus} tamanho={tam(22)} cor={cores.texto} />
          <Text style={[s.ladrilhoNome, { color: cores.texto }]} numberOfLines={1}>
            {o.titulo}
          </Text>
        </View>
      </CartaoVidro>
    </Apertavel>
  );
}

function Outra({ o, aoIr }: { o: OpcaoCriar; aoIr: (d: Destino) => void }) {
  const { cores } = useSeda();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Criar: ${o.titulo}`} onPress={() => aoIr(o.ir)} style={({ pressed }) => [s.outra, pressed && { opacity: 0.7 }]}>
      <IconeSeda icone={ICONES_CRIAR[o.id] ?? Plus} tamanho={tam(18)} cor={cores['texto-suave']} />
      <Text style={[s.outraNome, { color: cores.texto }]} numberOfLines={1}>
        {o.titulo}
      </Text>
    </Pressable>
  );
}

/* quantas vezes cada opção foi aberta pelo + neste aparelho: é o que põe as sugeridas na ordem */
const USOS = 'homya-criar-usos';
function JanelaCriar({ aoIr, secao }: { aoIr: (d: Destino) => void; secao?: SecaoCriar }) {
  const mostrar = useMostrar();
  const { cores } = useSeda();
  const [usos, setUsos] = useState<Record<string, number>>({});
  useEffect(() => {
    void ler<Record<string, number>>(USOS, {}).then(setUsos);
  }, []);
  const [primeiro] = gruposDaSecao(secao).map(g => ({ ...g, opcoes: g.opcoes.filter(mostrar) }));
  const sug = sugeridas(secao, usos, mostrar);
  const vistas = new Set(primeiro.opcoes.map(o => o.id));
  const outras = [...sug.filter(o => !vistas.has(o.id)), ...GRUPOS_CRIAR.flatMap(g => g.opcoes).filter(o => mostrar(o) && !vistas.has(o.id) && !sug.some(x => x.id === o.id))];
  const abrir = (d: Destino) => {
    const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.ir === d);
    if (o) void gravar(USOS, { ...usos, [o.id]: (usos[o.id] ?? 0) + 1 });
    aoIr(d);
  };
  return (
    <>
      <View style={s.grade}>
        {primeiro.opcoes.map(o => (
          <Ladrilho key={o.id} o={o} aoIr={abrir} />
        ))}
      </View>
      {outras.length ? (
        <>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
            OUTRAS
          </Text>
          <CartaoVidro>
            <View style={s.outras}>
              {outras.map(o => (
                <Outra key={o.id} o={o} aoIr={abrir} />
              ))}
            </View>
          </CartaoVidro>
        </>
      ) : null}
    </>
  );
}

/* a folha do Criar só com a altura das opções (Gus 16/11), subindo de baixo sobre a tela escurecida: tocar fora ou no X fecha.
   Na Seda: o fundo quase preto da Seda, a borda de cima com o brilho dos cartões e o título à esquerda, como as páginas */
function FolhaCurta({ aberta, aoFechar, children }: { aberta: boolean; aoFechar: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { estilo } = useTema();
  const { cores, modo } = useSeda();
  return (
    <Modal visible={aberta} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={aoFechar}>
      <View className="flex-1 justify-end" style={estilo}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o Criar"
          onPress={aoFechar}
          style={[StyleSheet.absoluteFill, { backgroundColor: modo === 'escuro' ? cores.fundo : cores.texto, opacity: modo === 'escuro' ? 0.75 : 0.4 }]}
        />
        {/* só estilo no Animated.View: classe nele some no aparelho (CLAUDE.md) */}
        <Animated.View entering={SlideInDown.duration(MOV.normal).easing(MOV.saida)} accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, maxHeight: '92%', alignSelf: 'center' }}>
          <View style={[s.folha, { backgroundColor: cores.fundo, borderColor: cores.borda, borderTopColor: cores.brilho, paddingBottom: insets.bottom + tam(16) }]}>
            <View style={[s.alca, { backgroundColor: cores.barra }]} />
            <View style={s.topo}>
              <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
                Criar
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={s.fechar} hitSlop={4}>
                <IconeSeda icone={X} tamanho={tam(22)} cor={cores['texto-suave']} />
              </Pressable>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={s.rolagem}>
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  folha: { flexShrink: 1, overflow: 'hidden', borderTopLeftRadius: RAIO_SEDA.menu, borderTopRightRadius: RAIO_SEDA.menu, borderWidth: 1, borderBottomWidth: 0 },
  alca: { alignSelf: 'center', width: tam(40), height: 5, borderRadius: 3, marginTop: tam(8) },
  topo: { flexDirection: 'row', alignItems: 'center', paddingLeft: tam(20), paddingRight: tam(8), paddingTop: tam(8), paddingBottom: tam(12) },
  titulo: { flex: 1, fontFamily: FONTE.regular, fontSize: tam(26), letterSpacing: -0.4 },
  fechar: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  rolagem: { paddingHorizontal: tam(16), paddingBottom: tam(8) },
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: tam(12), marginBottom: tam(24) },
  ladrilho: { width: '48.4%' },
  ladrilhoCartao: { borderRadius: RAIO_SEDA.cartao },
  ladrilhoDentro: { minHeight: tam(92), padding: tam(16), justifyContent: 'space-between', gap: tam(12) },
  ladrilhoNome: { fontFamily: FONTE.media, fontSize: tam(17) },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(12), letterSpacing: 1.6, marginBottom: tam(8), marginLeft: tam(4) },
  outras: { flexDirection: 'row', flexWrap: 'wrap' },
  outra: { width: '50%', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: tam(12), paddingHorizontal: tam(4), paddingVertical: tam(8) },
  outraNome: { flex: 1, fontFamily: FONTE.regular, fontSize: tam(16) },
});

export function CriarProvider({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const [secao, setSecao] = useState<SecaoCriar | undefined>();
  /* um botão que passa o próprio aoTocar manda o evento do toque: só um texto vira a seção */
  const abrir = useCallback((s?: SecaoCriar) => {
    setSecao(typeof s === 'string' ? s : undefined);
    setAberta(true);
  }, []);
  const fechar = useCallback(() => setAberta(false), []);
  const { ir, janela, fechar: fecharJanela } = useIrPara(fechar);
  const criar = useCallback(
    (id: string) => {
      const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.id === id);
      if (o) ir(o.ir);
    },
    [ir],
  );
  const valor = useMemo(() => ({ abrir, criar }), [abrir, criar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <FolhaCurta aberta={aberta} aoFechar={fechar}>
        {aberta ? <JanelaCriar aoIr={ir} secao={secao} /> : null}
      </FolhaCurta>
      <JanelasDoCriar janela={janela} aoFechar={fecharJanela} />
    </Ctx.Provider>
  );
}
