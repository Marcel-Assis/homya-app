/* Criar (o + do menu, em qualquer tela). Gus 16/11: sem o campo de escrever; só as opções prontas, e cada uma abre a janela ou a
   página dela, com as opções de criar ali. Para não ser muita decisão, ficam à vista só as 4 que mais servem na criação rápida da
   seção onde a pessoa está (PRIMEIRO_DA_SECAO); o resto mora em Mais opções, recolhido, como nas janelas (MaisOpcoes). */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, CalendarDays, CircleCheck, ClipboardList, Dumbbell, FileText, Fuel, GraduationCap, Pill, PiggyBank, Plus, Receipt, Repeat, Salad, ShoppingCart, StickyNote, X, type LucideIcon } from 'lucide-react-native';

import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { Apertavel, Divisoria, Icone, MaisOpcoes, MOV, Texto } from '@/components/ui';
import { GRUPOS_CRIAR, gruposDaSecao, sugeridas, type Destino, type OpcaoCriar, type SecaoCriar } from '@/dados/regras/busca';
import { cn } from '@/lib/cn';
import { gravar, ler } from '@/lib/guardado';
import { useTema } from '@/tema/TemaProvider';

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

/* uma opção: pílula com o ícone e o nome ao lado, duas por fileira; as 4 da seção um pouco maiores */
function Opcao({ o, aoIr, grande }: { o: OpcaoCriar; aoIr: (d: Destino) => void; grande?: boolean }) {
  return (
    <Apertavel quanto={0.97} accessibilityRole="button" accessibilityLabel={`Criar: ${o.titulo}`} onPress={() => aoIr(o.ir)} className={cn('w-[48.8%] flex-row items-center gap-3 rounded-[20px] bg-card pl-2 pr-3', grande ? 'min-h-[60px]' : 'min-h-[48px]')}>
      <View className={cn('items-center justify-center rounded-full bg-secondary', grande ? 'h-10 w-10' : 'h-8 w-8')}>
        <Icone icone={ICONES_CRIAR[o.id] ?? Plus} tamanho={grande ? 20 : 17} cor="destaque" />
      </View>
      <Texto className="flex-1" numberOfLines={1}>
        {o.titulo}
      </Texto>
    </Apertavel>
  );
}

function Fileiras({ os, aoIr, grande }: { os: OpcaoCriar[]; aoIr: (d: Destino) => void; grande?: boolean }) {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-2">
      {os.map(o => (
        <Opcao key={o.id} o={o} aoIr={aoIr} grande={grande} />
      ))}
    </View>
  );
}

/* quantas vezes cada opção foi aberta pelo + neste aparelho: é o que põe as sugeridas na ordem */
const USOS = 'homya-criar-usos';
function JanelaCriar({ aoIr, secao }: { aoIr: (d: Destino) => void; secao?: SecaoCriar }) {
  const mostrar = useMostrar();
  const [usos, setUsos] = useState<Record<string, number>>({});
  useEffect(() => {
    void ler<Record<string, number>>(USOS, {}).then(setUsos);
  }, []);
  const [primeiro] = gruposDaSecao(secao).map(g => ({ ...g, opcoes: g.opcoes.filter(mostrar) }));
  const sug = sugeridas(secao, usos, mostrar);
  const vistas = new Set([...primeiro.opcoes, ...sug].map(o => o.id));
  const mais = GRUPOS_CRIAR.flatMap(g => g.opcoes).filter(o => mostrar(o) && !vistas.has(o.id));
  const abrir = (d: Destino) => {
    const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.ir === d);
    if (o) void gravar(USOS, { ...usos, [o.id]: (usos[o.id] ?? 0) + 1 });
    aoIr(d);
  };
  return (
    <>
      <View className="mb-6">
        <Fileiras os={primeiro.opcoes} aoIr={abrir} grande />
      </View>
      {sug.length ? (
        <View className="mb-6">
          <Divisoria titulo="Sugeridas para você" />
          <Fileiras os={sug} aoIr={abrir} />
        </View>
      ) : null}
      {mais.length ? (
        <MaisOpcoes resumo={mais.map(o => o.titulo).slice(0, 4).join(', ') + (mais.length > 4 ? '…' : '')}>
          <View className="mb-4">
            <Fileiras os={mais} aoIr={abrir} />
          </View>
        </MaisOpcoes>
      ) : null}
    </>
  );
}

/* a folha do Criar só com a altura das opções (Gus 16/11: sem o campo, a janela inteira ficava vazia), subindo de baixo sobre a
   tela escurecida, como a Previa: tocar fora ou no X fecha. Mais opções abre ali mesmo e a folha cresce até 92% e rola */
function FolhaCurta({ aberta, aoFechar, children }: { aberta: boolean; aoFechar: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { estilo, cores, modo } = useTema();
  return (
    <Modal visible={aberta} transparent animationType="fade" statusBarTranslucent onRequestClose={aoFechar}>
      <View className="flex-1 justify-end" style={estilo}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o Criar"
          onPress={aoFechar}
          className="absolute inset-0"
          style={modo === 'escuro' ? { backgroundColor: cores.background, opacity: 0.7 } : { backgroundColor: cores.foreground, opacity: 0.45 }}
        />
        {/* só estilo no Animated.View: classe nele some no aparelho (CLAUDE.md) */}
        <Animated.View entering={SlideInDown.duration(MOV.normal).easing(MOV.saida)} accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, maxHeight: '92%', alignSelf: 'center' }}>
          <View className="flex-shrink overflow-hidden rounded-t-[28px] border-t border-border bg-background" style={{ paddingBottom: insets.bottom + 8 }}>
            <View className="items-center pt-2">
              <View className="h-1.5 w-10 rounded-full bg-border" />
            </View>
            <View className="min-h-[52px] flex-row items-center px-2">
              <View className="w-12" />
              <Texto estilo="botao" className="flex-1 text-center" accessibilityRole="header" numberOfLines={1}>
                Criar
              </Texto>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={aoFechar} className="min-h-toque w-12 items-center justify-center">
                <Icone icone={X} tamanho={24} />
              </Pressable>
            </View>
            <ScrollView className="flex-shrink" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 }}>
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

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
