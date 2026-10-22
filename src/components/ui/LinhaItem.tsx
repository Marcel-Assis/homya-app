/* A linha de um item (itemRowHtml do PWA): o círculo que conclui, o nome, uma linha de detalhe e no máximo uma coisa à direita.
   Cor só no texto do detalhe, e só para estado (atrasado, hoje), sempre com a palavra; sem faixa nem fundo colorido.
   O círculo tem área de toque de 44 px e, ao tocar, enche na hora com um pulinho (o item sai da lista logo depois). */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Check, ChevronRight, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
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
  /* o círculo que também desmarca (o carrinho do mercado: tocar de novo volta para a lista) */
  aoDesmarcar?: () => void;
  /* tocar no nome abre o item (o preço, no mercado) */
  aoTocar?: () => void;
  rotuloTocar?: string;
  /* o círculo abre uma janela antes de concluir (a conta que pede o valor): não fica marcado no toque */
  abreAntes?: boolean;
  /* a linha que abre outro lugar (as contas atrasadas do Hoje): o › no fim */
  seta?: boolean;
  /* um desenho entre o círculo e o nome (o ícone do produto, na lista de compras) */
  figura?: ReactNode;
};

export function LinhaItem({ titulo, detalhe = [], estado = 'normal', direita, icone, aoConcluir, rotuloConcluir, feito, aoDesmarcar, aoTocar, rotuloTocar, abreAntes, marca, seta, figura }: Props) {
  const [marcado, setMarcado] = useState(!!feito);
  useEffect(() => setMarcado(!!feito), [feito]);
  const det = detalhe.filter(Boolean);
  return (
    <View className="min-h-toque flex-row items-center gap-3 py-2 pl-2 pr-4">
      {marca ? (
        <View className="h-11 w-11 items-center justify-center">
          <View className="h-3 w-3 rounded-full" style={{ backgroundColor: marca }} />
        </View>
      ) : icone ? (
        <View className="h-11 w-11 items-center justify-center">
          <Icone icone={icone} tamanho={20} cor="destaque" />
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
          <Circulo marcado={marcado} />
        </Pressable>
      )}
      {figura ? <View className="w-6 items-center">{figura}</View> : null}
      <Pressable
        className="flex-1 self-stretch justify-center"
        disabled={!aoTocar}
        onPress={aoTocar}
        accessibilityRole={aoTocar ? 'button' : undefined}
        accessibilityLabel={aoTocar ? (rotuloTocar ?? titulo) : undefined}>
        <Texto numberOfLines={2} className={cn(marcado && !aoDesmarcar && 'text-muted-foreground line-through')}>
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
      {seta ? <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} /> : null}
    </View>
  );
}

/* o círculo de feito: ao marcar, encolhe e volta com um quique pequeno (só na troca; ao abrir a tela, fica parado) */
function Circulo({ marcado }: { marcado: boolean }) {
  const e = useSharedValue(1);
  const antes = useRef(marcado);
  useEffect(() => {
    if (marcado && !antes.current) e.value = withSequence(withTiming(0.72, { duration: 90 }), withSpring(1, MOV.pulo));
    antes.current = marcado;
  }, [marcado, e]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: e.value }] }));
  return (
    <Animated.View style={estilo}>
      <View className={cn('h-[24px] w-[24px] items-center justify-center rounded-full border-2', marcado ? 'border-success bg-success' : 'border-input')}>
        {marcado ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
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
