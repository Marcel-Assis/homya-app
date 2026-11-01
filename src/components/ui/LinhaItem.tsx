/* A linha de um item (itemRowHtml do PWA): o círculo que conclui, o nome, uma linha de detalhe e no máximo uma coisa à direita.
   Cor só no texto do detalhe, e só para estado (atrasado, hoje), sempre com a palavra; sem faixa nem fundo colorido.
   O círculo tem área de toque de 44 px e, ao tocar, enche na hora com um pulinho (o item sai da lista logo depois). */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Check, ChevronRight, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import type { Cor } from '@/tema/tokens';
import { Icone } from './Icone';
import { MOV } from './Movimento';
import { Texto } from './Texto';

type Props = {
  titulo: string;
  detalhe?: string[];
  estado?: 'atrasado' | 'hoje' | 'normal';
  direita?: string;
  /* sem círculo: um ícone no lugar (o compromisso, que não se conclui) */
  icone?: LucideIcon;
  /* sem círculo: a bolinha da cor da fatia (a legenda de um gráfico) */
  marca?: string;
  aoConcluir?: () => void;
  rotuloConcluir?: string;
  feito?: boolean;
  /* o feito continua riscado mesmo podendo desmarcar (a de dentro que alguém da casa já fez, no Hoje) */
  riscado?: boolean;
  /* o círculo que também desmarca (o carrinho do mercado: tocar de novo volta para a lista) */
  aoDesmarcar?: () => void;
  /* tocar no nome abre o item (o preço, no mercado) */
  aoTocar?: () => void;
  rotuloTocar?: string;
  /* o círculo abre uma janela antes de concluir (a conta que pede o valor): não fica marcado no toque */
  abreAntes?: boolean;
  /* deslizar para a esquerda mostra estas ações (Amanhã, Pular, Excluir), como no Lembretes e no Todoist; a de perigo vai por último */
  acoes?: AcaoDaLinha[];
  /* a linha que abre outro lugar (as contas atrasadas do Hoje): o › no fim */
  seta?: boolean;
  /* um desenho entre o círculo e o nome (o ícone do produto, na lista de compras) */
  figura?: ReactNode;
  /* um controle à direita no lugar do texto (o − e + da quantidade, no carrinho do mercado) */
  controle?: ReactNode;
  /* a cor do assunto (Suave, como os ícones do Lóvi): o ícone e o círculo ficam nela (COR_DO_ASSUNTO); sem ela, o destaque */
  cor?: Cor;
};
export type AcaoDaLinha = { titulo: string; icone: LucideIcon; aoTocar: () => void; perigo?: boolean };

export function LinhaItem(p: Props) {
  if (!p.acoes?.length) return <Corpo {...p} />;
  return (
    <Deslizar acoes={p.acoes} titulo={p.titulo}>
      <Corpo {...p} />
    </Deslizar>
  );
}

/* enquanto a linha desliza, soltar o dedo não abre o item (na web o toque chegaria ao nome) */
const Arrastando = createContext<{ current: boolean } | null>(null);
/* a linha que desliza: as ações aparecem à direita, cada uma com 76 px; tocar numa fecha a linha e faz a ação */
function Deslizar({ acoes, titulo, children }: { acoes: AcaoDaLinha[]; titulo: string; children: ReactNode }) {
  const ref = useRef<SwipeableMethods>(null);
  const arrastando = useRef(false);
  const soltou = () => setTimeout(() => (arrastando.current = false), 250);
  return (
    <Arrastando.Provider value={arrastando}>
      <ReanimatedSwipeable
        ref={ref}
        onSwipeableOpenStartDrag={() => (arrastando.current = true)}
        onSwipeableCloseStartDrag={() => (arrastando.current = true)}
        onSwipeableWillOpen={soltou}
        onSwipeableWillClose={soltou}
        friction={1.6}
        overshootRight={false}
        rightThreshold={40}
        renderRightActions={progresso => (
          <Acoes progresso={progresso}>
            {acoes.map(a => (
              <Pressable
                key={a.titulo}
                accessibilityRole="button"
                accessibilityLabel={`${a.titulo}: ${titulo}`}
                onPress={() => (ref.current?.close(), a.aoTocar())}
                className={cn('w-[76px] items-center justify-center gap-1', a.perigo ? 'bg-destructive' : 'bg-primary')}>
                <Icone icone={a.icone} tamanho={20} cor={a.perigo ? 'destructive-foreground' : 'primary-foreground'} />
                <Texto estilo="detalhe" className={a.perigo ? 'text-rotulo font-media text-destructive-foreground' : 'text-rotulo font-media text-primary-foreground'}>
                  {a.titulo}
                </Texto>
              </Pressable>
            ))}
          </Acoes>
        )}>
        <View className="bg-card">{children}</View>
      </ReanimatedSwipeable>
    </Arrastando.Provider>
  );
}

/* as ações ficam escondidas até a linha começar a deslizar: paradas atrás da linha, o vermelho vazava no canto arredondado */
function Acoes({ progresso, children }: { progresso: SharedValue<number>; children: ReactNode }) {
  const estilo = useAnimatedStyle(() => ({ opacity: progresso.value > 0.01 ? 1 : 0 }));
  return <Animated.View style={estilo} className="flex-row">{children}</Animated.View>;
}

function Corpo({ titulo, detalhe = [], estado = 'normal', direita, icone, aoConcluir, rotuloConcluir, feito, riscado, aoDesmarcar, aoTocar, rotuloTocar, abreAntes, marca, seta, figura, controle, cor }: Props) {
  const [marcado, setMarcado] = useState(!!feito);
  useEffect(() => setMarcado(!!feito), [feito]);
  const det = detalhe.filter(Boolean);
  const arrastando = useContext(Arrastando);
  return (
    <View className="min-h-toque flex-row items-center gap-3 py-2 pl-2 pr-4">
      {marca ? (
        <View className="h-11 w-11 items-center justify-center">
          <View className="h-3 w-3 rounded-full" style={{ backgroundColor: marca }} />
        </View>
      ) : icone ? (
        <View className="h-11 w-11 items-center justify-center">
          <Icone icone={icone} tamanho={20} cor={cor ?? 'destaque'} />
        </View>
      ) : (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: marcado, disabled: marcado ? !aoDesmarcar : !aoConcluir }}
          accessibilityLabel={rotuloConcluir ?? `Concluir ${titulo}`}
          disabled={marcado ? !aoDesmarcar : !aoConcluir}
          onPress={() => {
            if (!(abreAntes && !marcado)) setMarcado(!marcado);
            (marcado ? aoDesmarcar : aoConcluir)?.();
          }}
          className="h-11 w-11 items-center justify-center">
          <Circulo marcado={marcado} cor={cor} />
        </Pressable>
      )}
      {figura ? <View className="w-6 items-center">{figura}</View> : null}
      <Pressable
        className="flex-1 self-stretch justify-center"
        disabled={!aoTocar}
        onPress={() => (arrastando?.current ? undefined : aoTocar?.())}
        accessibilityRole={aoTocar ? 'button' : undefined}
        accessibilityLabel={aoTocar ? (rotuloTocar ?? titulo) : undefined}>
        <Texto numberOfLines={2} className={cn(marcado && (riscado || !aoDesmarcar) && 'text-muted-foreground line-through')}>
          {titulo}
        </Texto>
        {/* o detalhe quebra em 2 linhas no lugar de cortar (o Fold dobrado tem 344 px) */}
        {det.length ? (
          <Texto estilo="detalhe" numberOfLines={2}>
            <Texto estilo="detalhe" tom={estado === 'atrasado' ? 'atrasado' : estado === 'hoje' ? 'atencao' : 'suave'}>
              {det[0]}
            </Texto>
            {det[1] ? (
              <Texto estilo="detalhe" tom="suave">
                {' · '}
                {det[1]}
              </Texto>
            ) : null}
          </Texto>
        ) : null}
      </Pressable>
      {direita ? (
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {direita}
        </Texto>
      ) : null}
      {controle}
      {seta ? <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} /> : null}
    </View>
  );
}

/* o círculo de feito: ao marcar, encolhe e volta com um quique pequeno (só na troca; ao abrir a tela, fica parado) */
function Circulo({ marcado, cor }: { marcado: boolean; cor?: Cor }) {
  const { cores } = useTema();
  const e = useSharedValue(1);
  const antes = useRef(marcado);
  useEffect(() => {
    if (marcado && !antes.current) e.value = withSequence(withTiming(0.72, { duration: 90 }), withSpring(1, MOV.pulo));
    antes.current = marcado;
  }, [marcado, e]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: e.value }] }));
  return (
    <Animated.View style={estilo}>
      <View
        className={cn('h-[24px] w-[24px] items-center justify-center rounded-full border-2', marcado ? 'border-primary bg-primary' : 'border-input')}
        style={cor ? (marcado ? { borderColor: cores[cor], backgroundColor: cores[cor] } : { borderColor: cores[cor] }) : undefined}>
        {marcado ? <Icone icone={Check} tamanho={14} cor="primary-foreground" /> : null}
      </View>
    </Animated.View>
  );
}

/* o círculo ao lado do nome, na janela do item aberto (tarefa, conta, compra): conclui, paga ou põe no carrinho, como o
   círculo da linha; a janela salva o que mudou antes e fecha */
export function CirculoDoItem({ rotulo, aoTocar }: { rotulo: string; aoTocar: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoTocar} className="h-11 w-11 items-center justify-center">
      <View className="h-7 w-7 items-center justify-center rounded-full border-2 border-muted-foreground">
        <Icone icone={Check} tamanho={14} cor="muted-foreground" />
      </View>
    </Pressable>
  );
}
