/* Criar (o + do menu, em qualquer tela). Desde 21/12/2026 (Gus, DEC-M-217) o + abre direto a janela rápida (AdicionarRapido):
   Tarefa · Gasto · Conta · Compra no alto, já no tipo da aba, e os outros tipos num "Mais" embaixo. Antes eram 2 toques (a grade de
   quadrados do Criar v2 e depois o formulário). O Gasto e a Conta abrem direto a página deles, e em Finanças o + já abre nela
   (Marcel 31/12/2026, DEC-M-256). */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useComputador } from '@/tema/largura';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, type LucideIcon } from 'lucide-react-native';

import { AdicionarRapido, type RascunhoRapido } from '@/components/AdicionarRapido';
import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { MOV } from '@/components/ui';
import { useNasceSoMeu } from '@/dados/origem';
import { temPagina, TIPOS_RAPIDOS, tipoDaAba, type TipoRapido } from '@/dados/regras/adicionar';
import { GRUPOS_CRIAR, type Destino, type SecaoCriar } from '@/dados/regras/busca';
import { gravar, ler } from '@/lib/guardado';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

/* abrir(secao?, tipo?): a janela rápida abre no tipo da aba (tipoDaAba; sem tipo, o da seção) e, no Pessoal, com o hábito primeiro
   no "Mais" (DEC-M-201); criar(id): abre direto a janela ou a página de uma opção (o vazio de Tarefas abre a Nova tarefa, os
   Primeiros passos abrem o que cada um pede) */
type Abrir = { abrir: (secao?: SecaoCriar, tipo?: TipoRapido) => void; criar: (id: string) => void };
const Ctx = createContext<Abrir>({ abrir: () => {}, criar: () => {} });
export const useAbrirCriar = () => useContext(Ctx).abrir;
export const useCriarDireto = () => useContext(Ctx).criar;

/* o que a janela rápida abre: os tipos que esta pessoa vê no alto e, no "Mais", os outros na ordem do uso deste aparelho
   (no Pessoal, o hábito primeiro, DEC-M-201) */
const USOS = 'homya-criar-usos';
function JanelaCriar({ aoIr, tipo, aoDetalhes, aoFechar }: { aoIr: (d: Destino) => void; secao?: SecaoCriar; tipo: TipoRapido; aoDetalhes: (t: TipoRapido, r: RascunhoRapido) => void; aoFechar: () => void }) {
  const mostrar = useMostrar();
  const soMeu = useNasceSoMeu();
  const [usos, setUsos] = useState<Record<string, number>>({});
  useEffect(() => {
    void ler<Record<string, number>>(USOS, {}).then(setUsos);
  }, []);
  const todas = GRUPOS_CRIAR.flatMap(g => g.opcoes).filter(mostrar);
  const tipos = TIPOS_RAPIDOS.filter(t => todas.some(o => o.id === t));
  const primeiro: string | null = null; // o hábito saiu do Homya (DEC-M-228)
  const outros = todas
    .filter(o => !(TIPOS_RAPIDOS as string[]).includes(o.id))
    .sort((a, b) => Number(b.id === primeiro) - Number(a.id === primeiro) || (usos[b.id] ?? 0) - (usos[a.id] ?? 0));
  const abrir = (d: Destino) => {
    const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.ir === d);
    if (o) void gravar(USOS, { ...usos, [o.id]: (usos[o.id] ?? 0) + 1 });
    aoIr(d);
  };
  return (
    <AdicionarRapido inicial={tipos.includes(tipo) ? tipo : 'tarefa'} soMeu={soMeu} tipos={tipos} outros={outros} aoIr={abrir} aoDetalhes={aoDetalhes} aoFechar={aoFechar} />
  );
}

/* o ícone Lucide com a cor da Seda (o Icone das peças antigas só aceita os tokens do Suave) */
function IconeSeda({ icone: I, tamanho, cor }: { icone: LucideIcon; tamanho: number; cor: string }) {
  return <I color={cor} size={tamanho} strokeWidth={(2 * 24) / tamanho} />;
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
      {/* o teclado abre junto (o campo da janela rápida): a folha sobe com ele no iPhone */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1" style={[estilo, { justifyContent: computador ? 'center' : 'flex-end', padding: computador ? 32 : 0 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o Adicionar"
          onPress={aoFechar}
          style={[StyleSheet.absoluteFill, { backgroundColor: modo === 'escuro' ? cores.fundo : cores.texto, opacity: modo === 'escuro' ? 0.75 : 0.4 }]}
        />
        {/* só estilo no Animated.View: classe nele some no aparelho (CLAUDE.md) */}
        <Animated.View entering={SlideInDown.duration(MOV.normal).easing(MOV.saida)} accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, maxHeight: '92%', alignSelf: 'center' }}>
          <View style={[s.folha, computador && { borderRadius: tam(28), borderWidth: 1 }, { backgroundColor: cores.fundo, borderColor: cores.borda, borderTopColor: cores.brilho, paddingBottom: insets.bottom + tam(16) }]}>
            {computador ? null : <View style={[s.alca, { backgroundColor: cores.barra }]} />}
            <View style={s.topo}>
              <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
                Adicionar
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} style={s.fechar} hitSlop={4}>
                <IconeSeda icone={X} tamanho={tam(22)} cor={cores['texto-suave']} />
              </Pressable>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={s.rolagem} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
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
});

export function CriarProvider({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  /* a seção (no Pessoal, o hábito primeiro no "Mais", DEC-M-201) e o tipo em que a janela rápida abre (DEC-M-217) */
  const [secao, setSecao] = useState<SecaoCriar | undefined>();
  const [tipo, setTipo] = useState<TipoRapido>('tarefa');
  const fechar = useCallback(() => setAberta(false), []);
  const { ir, janela, fechar: fecharJanela } = useIrPara(fechar);
  /* "Mais detalhes": o formulário completo de antes, com o que já foi escrito na janela rápida */
  const [rascunho, setRascunho] = useState<RascunhoRapido | null>(null);
  const detalhes = useCallback(
    (t: TipoRapido, r: RascunhoRapido) => {
      setRascunho(r);
      ir({ janela: temPagina(t) ? t : 'tarefa' });
    },
    [ir],
  );
  const mostrar = useMostrar();
  const veFinancas = mostrar({ id: 'conta', parte: 'bills' });
  const abrir = useCallback(
    (x?: SecaoCriar, pedido?: TipoRapido) => {
      const t = pedido ?? tipoDaAba(x);
      if (temPagina(t) && veFinancas) return setRascunho(null), ir({ janela: t }, true);
      setSecao(x);
      setTipo(t);
      setAberta(true);
    },
    [ir, veFinancas],
  );
  const criar = useCallback(
    (id: string) => {
      setRascunho(null);
      const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.id === id);
      if (o) ir(o.ir);
    },
    [ir],
  );
  const irSemRascunho = useCallback((d: Destino) => (setRascunho(null), ir(d)), [ir]);
  const valor = useMemo(() => ({ abrir, criar }), [abrir, criar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <FolhaCurta aberta={aberta} aoFechar={fechar}>
        {aberta ? <JanelaCriar aoIr={irSemRascunho} secao={secao} tipo={tipo} aoDetalhes={detalhes} aoFechar={fechar} /> : null}
      </FolhaCurta>
      <JanelasDoCriar janela={janela} rascunho={rascunho} aoFechar={() => (setRascunho(null), fecharJanela())} />
    </Ctx.Provider>
  );
}
