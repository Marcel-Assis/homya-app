/* O menu de baixo, versão "Brilho" (escolha do Gus, 21/10): Hoje, Eu, o + no meio, Casa e Dinheiro, de ponta a ponta,
   com fundo de vidro e linha fina em cima. Toda aba tem ícone e nome (Nielsen: reconhecer, não lembrar); a aberta ganha
   o ícone cheio com o degradê, o nome em branco e uma linha de degradê embaixo, então não depende só da cor.
   O + sai de um brilho roxo, como o sol do brand book. Compras mora dentro da Casa: com ela aberta, a Casa fica marcada. */
import { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { IconeHomya, type NomeIcone } from '@/components/IconesHomya';
import { Texto, useAviso } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

export const ALTURA_MENU = 70;

const ORDEM: (string | '+')[] = ['index', 'eu', '+', 'casa', 'dinheiro'];
const ICONE: Record<string, NomeIcone> = { index: 'hoje', eu: 'eu', casa: 'casa', dinheiro: 'dinheiro' };
/* telas que moram dentro de uma seção do menu */
const DENTRO: Record<string, string> = { compras: 'casa' };

function Brilho() {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  return (
    <View pointerEvents="none" className="absolute" style={{ width: 96, height: 96, left: -20, top: -20 }}>
      <Svg width={96} height={96}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset={0} stopColor={cores['brilho-2']} stopOpacity={0.9} />
            <Stop offset={0.35} stopColor={cores['brilho-1']} stopOpacity={0.6} />
            <Stop offset={0.65} stopColor={cores['brilho-1']} stopOpacity={0.2} />
            <Stop offset={1} stopColor={cores['brilho-1']} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={96} height={96} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function Linha() {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={22} height={3} style={{ marginTop: 6 }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={cores['brilho-1']} />
          <Stop offset="1" stopColor={cores['brilho-2']} />
        </LinearGradient>
      </Defs>
      <Rect width={22} height={3} rx={1.5} fill={`url(#${id})`} />
    </Svg>
  );
}

export function MenuBrilho({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { cores } = useTema();
  const aviso = useAviso();
  const atual = state.routes[state.index]?.name;
  return (
    <View
      className="absolute bottom-0 left-0 right-0 flex-row items-start border-t border-vidro-borda bg-vidro px-1.5 pt-2"
      style={{ height: ALTURA_MENU + insets.bottom }}>
      {ORDEM.map(nomeRota => {
        if (nomeRota === '+')
          return (
            <View key="+" className="w-[64px] items-center" style={{ marginTop: -22 }}>
              <Brilho />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Anotar"
                onPress={() => aviso('O + para anotar chega na fase 1.')}
                className="h-[56px] w-[56px] items-center justify-center rounded-full bg-primary active:opacity-80">
                <IconeHomya nome="mais" cor={cores['primary-foreground']} tamanho={24} />
              </Pressable>
            </View>
          );
        const i = state.routes.findIndex(r => r.name === nomeRota);
        const rota = state.routes[i];
        if (!rota) return null;
        const nome = descriptors[rota.key].options.title ?? rota.name;
        const aberta = state.index === i || DENTRO[atual] === nomeRota;
        return (
          <Pressable
            key={rota.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: aberta }}
            accessibilityLabel={nome}
            onPress={() => (state.index !== i ? navigateToTab(rota.key) : undefined)}
            className="min-h-toque flex-1 items-center gap-1">
            <IconeHomya nome={ICONE[nomeRota]} aberta={aberta} tamanho={24} />
            <Texto className={cn('text-micro', aberta ? 'font-semi text-foreground' : 'font-media text-muted-foreground')} numberOfLines={1}>
              {nome}
            </Texto>
            {aberta ? <Linha /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
