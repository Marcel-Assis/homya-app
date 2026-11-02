/* A linha de um item (itemRowHtml do PWA): o círculo que conclui, o nome, uma linha de detalhe e no máximo uma coisa à direita.
   Cor só no texto do detalhe, e só para estado (atrasado, hoje), sempre com a palavra; sem faixa nem fundo colorido.
   O círculo tem área de toque de 44 px e, ao tocar, enche na hora com um pulinho (o item sai da lista logo depois). */
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { Check, ChevronRight, type LucideIcon } from "lucide-react-native";

import { cn } from "@/lib/cn";
import { useTema } from "@/tema/TemaProvider";
import type { Cor } from "@/tema/tokens";
import { Estouro, vibrar } from "./Comemorar";
import { Icone } from "./Icone";
import { MOV } from "./Movimento";
import { Texto } from "./Texto";

type Props = {
  titulo: string;
  detalhe?: string[];
  estado?: "atrasado" | "hoje" | "normal";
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
export type AcaoDaLinha = {
  titulo: string;
  icone: LucideIcon;
  aoTocar: () => void;
  perigo?: boolean;
};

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
const LARGURA_DA_ACAO = 76;
/* quanto a linha concluída espera antes de sair: o tempo do estouro do círculo */
const ANTES_DE_SAIR = 420;
/* o dedo anda 1,6 vez o que a linha anda, como no Lembretes */
const ATRITO = 1.6;

/* A linha que desliza: as ações aparecem à direita, cada uma com 76 px; tocar numa fecha a linha e faz a ação.
   A rolagem da tela vem antes do arrastar para o lado (Gus 02/11: no celular, tocar numa tarefa e subir não rolava):
   - o arrastar só começa depois de 16 px para o lado, e desiste se o dedo andar 10 px para cima ou para baixo antes;
   - na web, o navegador continua rolando a partir da linha (touch-action: pan-y no próprio gesto; o ReanimatedSwipeable
     da biblioteca perdia o pan-y na primeira atualização e a linha ficava com touch-action: none, sem rolar). */
function Deslizar({
  acoes,
  titulo,
  children,
}: {
  acoes: AcaoDaLinha[];
  titulo: string;
  children: ReactNode;
}) {
  const largura = acoes.length * LARGURA_DA_ACAO;
  const x = useSharedValue(0);
  const inicio = useSharedValue(0);
  const [aberta, setAberta] = useState(false);
  const arrastando = useRef(false);
  const comecou = () => (arrastando.current = true);
  const soltou = (abriu: boolean) => {
    setAberta(abriu);
    setTimeout(() => (arrastando.current = false), 250);
  };
  const ir = (destino: number) => {
    "worklet";
    x.value = withTiming(destino, { duration: MOV.normal, easing: MOV.saida });
  };
  const fechar = () => {
    ir(0);
    setAberta(false);
  };

  const arrasto = usePanGesture({
    activeOffsetX: [-16, 16],
    failOffsetY: [-10, 10],
    // @ts-expect-error a biblioteca aceita o touch-action no gesto, mas não o põe no tipo público (no GestureDetector ele se perdia)
    touchAction: "pan-y",
    onActivate: () => {
      "worklet";
      inicio.value = x.value;
      scheduleOnRN(comecou);
    },
    onUpdate: (e) => {
      "worklet";
      x.value = Math.min(
        0,
        Math.max(-largura, inicio.value + e.translationX / ATRITO),
      );
    },
    onDeactivate: (e) => {
      "worklet";
      const estavaAberta = inicio.value < 0;
      let abrir = estavaAberta ? x.value < -largura + 40 : x.value < -40;
      if (e.velocityX < -500) abrir = true;
      else if (e.velocityX > 500) abrir = false;
      ir(abrir ? -largura : 0);
      scheduleOnRN(soltou, abrir);
    },
  });

  const segue = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));
  /* as ações ficam escondidas até a linha começar a deslizar: paradas atrás da linha, o vermelho vazava no canto arredondado */
  const mostra = useAnimatedStyle(() => ({ opacity: x.value < -0.5 ? 1 : 0 }));

  return (
    <Arrastando.Provider value={arrastando}>
      <GestureDetector gesture={arrasto}>
        <View className="overflow-hidden">
          <Animated.View
            style={[
              {
                position: "absolute",
                top: 0,
                bottom: 0,
                right: 0,
                flexDirection: "row",
              },
              mostra,
            ]}
          >
            {acoes.map((a) => (
              <Pressable
                key={a.titulo}
                accessibilityRole="button"
                accessibilityLabel={`${a.titulo}: ${titulo}`}
                onPress={() => (fechar(), a.aoTocar())}
                className={cn(
                  "w-[76px] items-center justify-center gap-1",
                  a.perigo ? "bg-destructive" : "bg-primary",
                )}
              >
                <Icone
                  icone={a.icone}
                  tamanho={20}
                  cor={
                    a.perigo ? "destructive-foreground" : "primary-foreground"
                  }
                />
                <Texto
                  estilo="detalhe"
                  className={
                    a.perigo
                      ? "text-rotulo font-media text-destructive-foreground"
                      : "text-rotulo font-media text-primary-foreground"
                  }
                >
                  {a.titulo}
                </Texto>
              </Pressable>
            ))}
          </Animated.View>
          <Animated.View style={segue}>
            <View className="bg-card">{children}</View>
            {/* aberta, tocar na linha só fecha (como no Lembretes), sem concluir nem abrir o item */}
            {aberta ? (
              <Pressable
                accessibilityLabel={`Fechar as ações: ${titulo}`}
                onPress={fechar}
                className="absolute inset-0"
              />
            ) : null}
          </Animated.View>
        </View>
      </GestureDetector>
    </Arrastando.Provider>
  );
}

function Corpo({
  titulo,
  detalhe = [],
  estado = "normal",
  direita,
  icone,
  aoConcluir,
  rotuloConcluir,
  feito,
  riscado,
  aoDesmarcar,
  aoTocar,
  rotuloTocar,
  abreAntes,
  marca,
  seta,
  figura,
  controle,
  cor,
}: Props) {
  const [marcado, setMarcado] = useState(!!feito);
  useEffect(() => setMarcado(!!feito), [feito]);
  const det = detalhe.filter(Boolean);
  const arrastando = useContext(Arrastando);
  return (
    <View className="min-h-toque flex-row items-center gap-3 py-2 pl-2 pr-4">
      {marca ? (
        <View className="h-11 w-11 items-center justify-center">
          <View
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: marca }}
          />
        </View>
      ) : icone ? (
        <View className="h-11 w-11 items-center justify-center">
          <Icone icone={icone} tamanho={20} cor={cor ?? "destaque"} />
        </View>
      ) : (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{
            checked: marcado,
            disabled: marcado ? !aoDesmarcar : !aoConcluir,
          }}
          accessibilityLabel={rotuloConcluir ?? `Concluir ${titulo}`}
          disabled={marcado ? !aoDesmarcar : !aoConcluir}
          onPress={() => {
            if (!(abreAntes && !marcado)) setMarcado(!marcado);
            if (marcado) return aoDesmarcar?.();
            if (abreAntes) return aoConcluir?.();
            /* a linha fica à vista, riscada, enquanto o círculo estoura, e só então sai da lista (como no Lembretes) */
            vibrar();
            setTimeout(() => aoConcluir?.(), ANTES_DE_SAIR);
          }}
          className="h-11 w-11 items-center justify-center"
        >
          <Circulo marcado={marcado} cor={cor} />
        </Pressable>
      )}
      {figura ? <View className="w-6 items-center">{figura}</View> : null}
      <Pressable
        className="flex-1 self-stretch justify-center"
        disabled={!aoTocar}
        onPress={() => (arrastando?.current ? undefined : aoTocar?.())}
        accessibilityRole={aoTocar ? "button" : undefined}
        accessibilityLabel={aoTocar ? (rotuloTocar ?? titulo) : undefined}
      >
        <Texto
          numberOfLines={2}
          className={cn(
            marcado &&
              (riscado || !aoDesmarcar) &&
              "text-muted-foreground line-through",
          )}
        >
          {titulo}
        </Texto>
        {/* o detalhe quebra em 2 linhas no lugar de cortar (o Fold dobrado tem 344 px) */}
        {det.length ? (
          <Texto estilo="detalhe" numberOfLines={2}>
            <Texto
              estilo="detalhe"
              tom={
                estado === "atrasado"
                  ? "atrasado"
                  : estado === "hoje"
                    ? "atencao"
                    : "suave"
              }
            >
              {det[0]}
            </Texto>
            {det[1] ? (
              <Texto estilo="detalhe" tom="suave">
                {" · "}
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
      {seta ? (
        <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
      ) : null}
    </View>
  );
}

/* o círculo de feito: ao marcar, encolhe, volta com um quique pequeno e estoura (o anel e as faíscas, Comemorar); só na troca,
   ao abrir a tela fica parado */
function Circulo({ marcado, cor }: { marcado: boolean; cor?: Cor }) {
  const { cores } = useTema();
  const e = useSharedValue(1);
  const antes = useRef(marcado);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (marcado && !antes.current) {
      e.value = withSequence(
        withTiming(0.72, { duration: 90 }),
        withSpring(1, MOV.pulo),
      );
      setVez((v) => v + 1);
    }
    antes.current = marcado;
  }, [marcado, e]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: e.value }] }));
  return (
    <>
      <Estouro vez={vez} cor={cor} />
      <Animated.View style={estilo}>
        <View
          className={cn(
            "h-[24px] w-[24px] items-center justify-center rounded-full border-2",
            marcado ? "border-primary bg-primary" : "border-input",
          )}
          style={
            cor
              ? marcado
                ? { borderColor: cores[cor], backgroundColor: cores[cor] }
                : { borderColor: cores[cor] }
              : undefined
          }
        >
          {marcado ? (
            <Icone icone={Check} tamanho={14} cor="primary-foreground" />
          ) : null}
        </View>
      </Animated.View>
    </>
  );
}

/* o círculo ao lado do nome, na janela do item aberto (tarefa, conta, compra): conclui, paga ou põe no carrinho, como o
   círculo da linha; a janela salva o que mudou antes e fecha */
export function CirculoDoItem({
  rotulo,
  aoTocar,
}: {
  rotulo: string;
  aoTocar: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      className="h-11 w-11 items-center justify-center"
    >
      <View className="h-7 w-7 items-center justify-center rounded-full border-2 border-muted-foreground">
        <Icone icone={Check} tamanho={14} cor="muted-foreground" />
      </View>
    </Pressable>
  );
}
