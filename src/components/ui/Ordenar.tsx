/* Ordenar do jeito da pessoa, como no Lembretes do iPhone: no modo Ordenar cada linha vira só o nome e a alça (≡); arrastar pela
   alça muda a ordem, que grava ao soltar. Para o leitor de tela, cada linha tem as ações "Subir" e "Descer".
   A ordem mora em src/dados/ordem.ts (useOrdem); esta peça só desenha e devolve os ids na ordem nova. */
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, View } from 'react-native';
import { GripVertical } from 'lucide-react-native';

import { mover } from '@/dados/regras/ordem';
import { Icone } from './Icone';
import { Texto } from './Texto';

const ALTURA = 56;

/* o botão "Ordenar" / "Pronto" no título do bloco (sortBtnHtml) */
export function BotaoOrdenar({ ligado, aoTocar }: { ligado: boolean; aoTocar: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: ligado }} onPress={aoTocar} hitSlop={8} className="min-h-toque justify-center px-4">
      <Texto estilo="detalhe" className="font-semi text-primary">
        {ligado ? 'Pronto' : 'Ordenar'}
      </Texto>
    </Pressable>
  );
}

/* o título do bloco com o botão à direita (o rótulo em maiúsculas do Grupo, mais a ação) */
export function TituloComAcao({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <View className="mb-1 flex-row items-center justify-between pl-4">
      <Texto estilo="rotulo" tom="suave" accessibilityRole="header">
        {rotulo}
      </Texto>
      {children}
    </View>
  );
}

type Item = { id: string; titulo: string };

export function ListaOrdenar({ itens, aoMudar }: { itens: Item[]; aoMudar: (ids: string[]) => void }) {
  const [ids, setIds] = useState(() => itens.map(x => x.id));
  const chaveItens = itens.map(x => x.id).join();
  useEffect(() => setIds(itens.map(x => x.id)), [chaveItens]); // eslint-disable-line react-hooks/exhaustive-deps
  const nome = new Map(itens.map(x => [x.id, x.titulo]));
  const [arrastando, setArrastando] = useState<string | null>(null);
  const dy = useRef(new Animated.Value(0)).current;
  const vivo = useRef({ ids, de: 0, aoMudar });
  vivo.current.ids = ids;
  vivo.current.aoMudar = aoMudar;
  // uma alça por item, a mesma a cada desenho: o arrasto continua enquanto a lista muda de ordem embaixo do dedo
  const alcas = useRef(new Map<string, ReturnType<typeof PanResponder.create>>()).current;

  const soltar = () => {
    setArrastando(null);
    dy.setValue(0);
    vivo.current.aoMudar(vivo.current.ids);
  };
  const alca = (id: string) => {
    if (!alcas.has(id)) alcas.set(id, criar(id));
    return alcas.get(id)!;
  };
  const criar = (id: string) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        vivo.current.de = vivo.current.ids.indexOf(id);
        setArrastando(id);
      },
      onPanResponderMove: (_, g) => {
        const l = vivo.current.ids, i = l.indexOf(id);
        // quantas linhas andou desde onde começou; ao passar da metade de uma linha, troca de lugar com ela
        const alvo = Math.max(0, Math.min(l.length - 1, vivo.current.de + Math.round(g.dy / ALTURA)));
        if (alvo !== i) {
          const nova = [...l];
          nova.splice(i, 1);
          nova.splice(alvo, 0, id);
          vivo.current.ids = nova;
          setIds(nova);
        }
        dy.setValue(g.dy - (alvo - vivo.current.de) * ALTURA);
      },
      onPanResponderRelease: soltar,
      onPanResponderTerminate: soltar,
    });

  return (
    <View className="overflow-hidden rounded-[20px] bg-card">
      {ids.map((id, i) => {
        const t = nome.get(id) ?? '';
        const passo = (p: -1 | 1) => {
          const nova = mover(ids, id, p);
          setIds(nova);
          aoMudar(nova);
        };
        return (
          <Animated.View
            key={id}
            accessible
            accessibilityLabel={`${t}, ${i + 1} de ${ids.length}`}
            accessibilityActions={[
              { name: 'subir', label: 'Subir' },
              { name: 'descer', label: 'Descer' },
            ]}
            onAccessibilityAction={e => passo(e.nativeEvent.actionName === 'subir' ? -1 : 1)}
            style={arrastando === id ? { transform: [{ translateY: dy }], zIndex: 2 } : undefined}>
            {/* o fundo numa View de dentro: o Animated.View não passa pelo NativeWind, e no aparelho a classe nele se perdia
                (a linha arrastada ficava transparente por cima das outras) */}
            <View className={arrastando === id ? 'bg-accent' : 'bg-card'}>
              {i > 0 ? <View className="ml-4 h-px bg-border" /> : null}
              <View style={{ height: ALTURA - (i > 0 ? 1 : 0) }} className="flex-row items-center pl-4">
                <Texto className="flex-1" numberOfLines={1}>
                  {t}
                </Texto>
                <View {...alca(id).panHandlers} className="h-full w-14 items-center justify-center" accessibilityLabel={`Arrastar ${t}`}>
                  <Icone icone={GripVertical} tamanho={20} cor="muted-foreground" />
                </View>
              </View>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}
