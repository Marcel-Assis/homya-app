/* Criar (o + do menu, em qualquer tela). Gus 16/11: sem o campo de escrever; só as opções prontas, e cada uma abre a janela ou a
   página dela, com as opções de criar ali. Para não ser muita decisão, ficam à vista só as 4 que mais servem na criação rápida da
   seção onde a pessoa está (PRIMEIRO_DA_SECAO); na Seda (Gus, 04/12) as outras ficam todas à vista, numa grade embaixo. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useComputador } from '@/tema/largura';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, CalendarDays, CircleCheck, ClipboardList, Dumbbell, FileText, Fuel, GraduationCap, Pill, PiggyBank, Plus, Receipt, Repeat, Salad, ShoppingCart, StickyNote, X, type LucideIcon } from 'lucide-react-native';

import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { Apertavel, ContornoNeon, MOV } from '@/components/ui';
import { MarcaIA } from '@/components/ui/MarcaIA';
import { BotaoPilula } from '@/components/ui/SedaLista';
import { useIALiberada } from '@/dados/homya2';
import { GRUPOS_CRIAR, type Destino, type OpcaoCriar, type SecaoCriar } from '@/dados/regras/busca';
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

/* Criar v2 (Gus, 10/12/2026, redesenho etapa 2, print 20): no alto, o campo da Mya ("Ex.: luz dia 10, metade cada"), que manda a frase
   para o chat e a Mya preenche; embaixo, os 6 tipos mais usados em quadradinhos da mesma altura, cada um com um exemplo; o resto
   numa linha de pílulas ("Mais"), na ordem do uso deste aparelho. Ícones no tom do texto (sem cor: na Seda a cor fica em status,
   categoria e morador). Uma tela só para todas as abas: o que muda é o que a pessoa desligou (useMostrar). */
/* o ícone Lucide com a cor da Seda (o Icone das peças antigas só aceita os tokens do Suave) */
function IconeSeda({ icone: I, tamanho, cor }: { icone: LucideIcon; tamanho: number; cor: string }) {
  return <I color={cor} size={tamanho} strokeWidth={(2 * 24) / tamanho} />;
}

/* os 6 quadradinhos, na ordem do print, com o exemplo de cada um */
export const PRINCIPAIS_DO_CRIAR: [string, string][] = [
  ['tarefa', 'Lavar a louça, faxina'],
  ['conta', 'Luz, aluguel, internet'],
  ['gasto', 'Padaria, Uber'],
  ['compra', 'Leite, pão, sabão'],
  ['notas', 'Wi-Fi, recado'],
  ['compromisso', 'Consulta, aniversário'],
];

function Quadrado({ o, exemplo, aoIr }: { o: OpcaoCriar; exemplo: string; aoIr: (d: Destino) => void }) {
  const { cores } = useSeda();
  return (
    <Apertavel quanto={0.97} accessibilityRole="button" accessibilityLabel={`Criar: ${o.titulo}. ${exemplo}`} onPress={() => aoIr(o.ir)} style={s.ladrilho}>
      <View style={[s.ladrilhoDentro, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
        <IconeSeda icone={ICONES_CRIAR[o.id] ?? Plus} tamanho={tam(20)} cor={cores.texto} />
        <View>
          <Text style={[s.ladrilhoNome, { color: cores.texto }]} numberOfLines={1}>
            {o.titulo}
          </Text>
          <Text style={[s.ladrilhoExemplo, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {exemplo}
          </Text>
        </View>
      </View>
    </Apertavel>
  );
}

/* o campo da Mya: a frase vai para o chat, que preenche (no Grátis, o chat mostra o exemplo e o convite do Plus) */
function CampoDaMya({ aoEnviar }: { aoEnviar: (t: string) => void }) {
  const { cores } = useSeda();
  const [texto, setTexto] = useState('');
  const ir = () => texto.trim() && aoEnviar(texto.trim());
  return (
    <View style={s.campoBloco}>
      <ContornoNeon raio={RAIO_SEDA.pilula} vivo>
        <View style={[s.campo, { backgroundColor: cores.superficie }]}>
          <TextInput
            value={texto}
            onChangeText={setTexto}
            onSubmitEditing={ir}
            returnKeyType="send"
            placeholder="Ex.: luz dia 10, metade cada"
            placeholderTextColor={cores['texto-suave']}
            accessibilityLabel="Peça à Mya com uma frase"
            style={[s.campoTexto, { color: cores.texto }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Mandar para a Mya" onPress={ir} style={s.campoEnviar} hitSlop={4}>
            <MarcaIA tamanho={22} />
          </Pressable>
        </View>
      </ContornoNeon>
      <Text style={[s.campoNota, { color: cores['texto-suave'] }]}>A Mya preenche para você. Ou escolha abaixo.</Text>
    </View>
  );
}

/* quantas vezes cada opção foi aberta pelo + neste aparelho: é o que põe as pílulas do "Mais" na ordem */
const USOS = 'homya-criar-usos';
function JanelaCriar({ aoIr, aoMya }: { aoIr: (d: Destino) => void; aoMya: (t: string) => void }) {
  const mostrar = useMostrar();
  const { cores } = useSeda();
  const comIA = useIALiberada();
  const [usos, setUsos] = useState<Record<string, number>>({});
  useEffect(() => {
    void ler<Record<string, number>>(USOS, {}).then(setUsos);
  }, []);
  const todas = GRUPOS_CRIAR.flatMap(g => g.opcoes).filter(mostrar);
  const principais = PRINCIPAIS_DO_CRIAR.map(([id, ex]) => [todas.find(o => o.id === id), ex] as const).filter((x): x is readonly [OpcaoCriar, string] => !!x[0]);
  const vistas = new Set(principais.map(([o]) => o.id));
  const mais = todas.filter(o => !vistas.has(o.id)).sort((a, b) => (usos[b.id] ?? 0) - (usos[a.id] ?? 0));
  const abrir = (d: Destino) => {
    const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.ir === d);
    if (o) void gravar(USOS, { ...usos, [o.id]: (usos[o.id] ?? 0) + 1 });
    aoIr(d);
  };
  return (
    <>
      {comIA ? <CampoDaMya aoEnviar={aoMya} /> : null}
      <View style={s.grade}>
        {principais.map(([o, ex]) => (
          <Quadrado key={o.id} o={o} exemplo={ex} aoIr={abrir} />
        ))}
      </View>
      {mais.length ? (
        <>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
            Mais
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pilulas}>
            {mais.map(o => (
              <BotaoPilula key={o.id} titulo={o.titulo} rotulo={`Criar: ${o.titulo}`} aoTocar={() => abrir(o.ir)} />
            ))}
          </ScrollView>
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
  /* no computador o Criar abre no meio da tela (src/tema/largura.ts) */
  const computador = useComputador();
  return (
    <Modal visible={aberta} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={aoFechar}>
      <View className="flex-1" style={[estilo, { justifyContent: computador ? 'center' : 'flex-end', padding: computador ? 32 : 0 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o Criar"
          onPress={aoFechar}
          style={[StyleSheet.absoluteFill, { backgroundColor: modo === 'escuro' ? cores.fundo : cores.texto, opacity: modo === 'escuro' ? 0.75 : 0.4 }]}
        />
        {/* só estilo no Animated.View: classe nele some no aparelho (CLAUDE.md) */}
        <Animated.View entering={SlideInDown.duration(MOV.normal).easing(MOV.saida)} accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, maxHeight: '92%', alignSelf: 'center' }}>
          <View style={[s.folha, computador && { borderRadius: tam(28), borderWidth: 1 }, { backgroundColor: cores.fundo, borderColor: cores.borda, borderTopColor: cores.brilho, paddingBottom: insets.bottom + tam(16) }]}>
            {computador ? null : <View style={[s.alca, { backgroundColor: cores.barra }]} />}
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
  ladrilhoDentro: { height: tam(104), padding: tam(14), justifyContent: 'space-between', borderWidth: 1, borderRadius: RAIO_SEDA.cartao },
  ladrilhoNome: { fontFamily: FONTE.media, fontSize: tam(17) },
  ladrilhoExemplo: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(15), marginBottom: tam(8), marginLeft: tam(4) },
  pilulas: { gap: tam(8), paddingRight: tam(16) },
  campoBloco: { marginBottom: tam(16) },
  campo: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: RAIO_SEDA.pilula, paddingLeft: tam(18), paddingRight: tam(4) },
  campoTexto: { flex: 1, fontFamily: FONTE.regular, fontSize: tam(17), minHeight: 48 },
  campoEnviar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  campoNota: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: tam(8), marginLeft: tam(4) },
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
  const router = useRouter();
  const paraMya = useCallback(
    (t: string) => {
      fechar();
      router.push({ pathname: '/pedir', params: { pedido: t, vez: String(Date.now()), ...(secao === 'eu' ? { de: 'eu' } : {}) } });
    },
    [fechar, router, secao],
  );
  const valor = useMemo(() => ({ abrir, criar }), [abrir, criar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <FolhaCurta aberta={aberta} aoFechar={fechar}>
        {aberta ? <JanelaCriar aoIr={ir} aoMya={paraMya} /> : null}
      </FolhaCurta>
      <JanelasDoCriar janela={janela} aoFechar={fecharJanela} />
    </Ctx.Provider>
  );
}
