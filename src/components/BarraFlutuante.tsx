/* A barra flutuante de vidro, no lugar das abas presas embaixo: Hoje, Eu, o + no meio (criar), Casa e Dinheiro
   (escolha do Gus, 21/10). Compras mora dentro da Casa: com ela aberta, a Casa fica marcada.
   Rótulo sempre escrito (nunca só o ícone) e a seção aberta com fundo, não só cor (Nielsen: reconhecer, não lembrar). */
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Plus } from 'lucide-react-native';

import { Icone, Texto, useAviso } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

export const ALTURA_BARRA = 64;

const ORDEM = ['index', 'eu', '+', 'casa', 'dinheiro'];
/* telas que moram dentro de uma seção da barra */
const DENTRO: Record<string, string> = { compras: 'casa' };

export function BarraFlutuante({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { cores } = useTema();
  const aviso = useAviso();
  return (
    <View
      className="absolute left-3 right-3 flex-row items-center rounded-full border border-vidro-borda bg-vidro px-1.5"
      style={{ bottom: insets.bottom + 10, height: ALTURA_BARRA }}>
      {ORDEM.map(nomeRota => {
        if (nomeRota === '+')
          return (
            <Pressable
              key="+"
              accessibilityRole="button"
              accessibilityLabel="Criar"
              onPress={() => aviso('O + para anotar e criar chega na fase 1.')}
              className="mx-1 h-[52px] w-[52px] items-center justify-center rounded-full bg-primary active:opacity-70">
              <Icone icone={Plus} cor="primary-foreground" tamanho={24} />
            </Pressable>
          );
        const i = state.routes.findIndex(r => r.name === nomeRota);
        const rota = state.routes[i];
        if (!rota) return null;
        const { options } = descriptors[rota.key];
        const atual = state.routes[state.index]?.name;
        const aberta = state.index === i || DENTRO[atual] === nomeRota;
        const nome = options.title ?? rota.name;
        const cor = aberta ? cores.destaque : cores['muted-foreground'];
        return (
          <Pressable
            key={rota.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: aberta }}
            accessibilityLabel={nome}
            onPress={() => (state.index !== i ? navigateToTab(rota.key) : undefined)}
            className={cn('h-[52px] flex-1 items-center justify-center gap-0.5 rounded-full', aberta && 'bg-muted')}>
            {options.tabBarIcon?.({ focused: aberta, color: cor, size: 21 })}
            <Texto className={cn('text-micro', aberta ? 'font-semi text-foreground' : 'font-media text-muted-foreground')} numberOfLines={1}>
              {nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
