/* As peças da casca do Homya 2 (Gus, 03/12): a tela (o alto com a marca e você, o conteúdo rolando, espaço para o menu) e o menu de
   baixo com as quatro abas da área: Hoje, Minha vida, Planejar e Perfil. Sóbrias de propósito: superfícies escuras, borda fina,
   a cor de destaque só no que se toca, ícones de traço fino. */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarRange, CircleUserRound, House, LayoutGrid, type LucideIcon } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import { cn } from '@/lib/cn';

export const ALTURA_MENU_H2 = 64;

/** A marca no alto: "homya." em minúsculas, com o ponto em prata. */
export function Marca() {
  return (
    <Texto estilo="titulo" className="font-semi tracking-tight" accessibilityRole="header" accessibilityLabel="Homya">
      homya<Texto estilo="titulo" tom="destaque">.</Texto>
    </Texto>
  );
}

export function TelaH2({ children, direita }: { children: ReactNode; direita?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: ALTURA_MENU_H2 + insets.bottom + 32 }}>
      <View className="mx-auto w-full max-w-[640px] px-5">
        <View className="mb-8 min-h-toque flex-row items-center justify-between">
          <Marca />
          {direita ?? (
            <Pressable accessibilityRole="button" accessibilityLabel="Abrir o seu perfil" onPress={() => router.navigate('/h2/perfil')} className="min-h-toque min-w-toque items-center justify-center">
              <View className="h-9 w-9 items-center justify-center rounded-full border border-border bg-card">
                <Icone icone={CircleUserRound} cor="muted-foreground" tamanho={20} fino />
              </View>
            </Pressable>
          )}
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

/** Um cartão da área: superfície grafite, borda fina, cantos de 16. */
export function CartaoH2({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn('rounded-lg border border-border bg-card p-4', className)}>{children}</View>;
}

const ABAS: [string, string, LucideIcon][] = [
  ['index', 'Hoje', House],
  ['vida', 'Minha vida', LayoutGrid],
  ['planejar', 'Planejar', CalendarRange],
  ['perfil', 'Perfil', CircleUserRound],
];

export function MenuH2({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const atual = state.routes[state.index]?.name;
  if (atual === 'conversa') return null; // a conversa ocupa a tela toda, com o campo embaixo
  return (
    <View
      accessibilityRole="tablist"
      className="absolute bottom-0 left-0 right-0 border-t border-border bg-background"
      style={{ height: ALTURA_MENU_H2 + insets.bottom }}>
      <View className="mx-auto w-full max-w-[640px] flex-row px-2 pt-2">
        {ABAS.map(([nome, rotulo, icone]) => {
          const aberta = atual === nome;
          const rota = state.routes.find(r => r.name === nome);
          if (!rota) return null;
          return (
            <Pressable
              key={nome}
              accessibilityRole="tab"
              accessibilityState={{ selected: aberta }}
              accessibilityLabel={rotulo}
              onPress={() => navigateToTab(rota.key)}
              className="min-h-toque flex-1 items-center gap-1">
              <Icone icone={icone} cor={aberta ? 'foreground' : 'muted-foreground'} tamanho={22} fino />
              <Texto className={cn('text-micro', aberta ? 'font-semi text-foreground' : 'font-media text-muted-foreground')} numberOfLines={1}>
                {rotulo}
              </Texto>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
