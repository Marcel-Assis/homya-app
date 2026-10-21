/* As cinco abas do conceito novo. O Anotar (botão do meio) chega na fase 1. Abas do mesmo tamanho; a aberta na cor de destaque. */
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, CircleUser, House, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react-native';

import { useTema } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';

const icone = (I: LucideIcon) =>
  function IconeAba({ color }: { color: ColorValue }) {
    return <I color={String(color)} size={24} strokeWidth={2} absoluteStrokeWidth />;
  };

export default function Abas() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.destaque,
        tabBarInactiveTintColor: cores['muted-foreground'],
        tabBarStyle: { backgroundColor: cores.background, borderTopColor: cores.border, height: 58 + insets.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontFamily: FONTE.media },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Agora', tabBarIcon: icone(CalendarClock) }} />
      <Tabs.Screen name="eu" options={{ title: 'Eu', tabBarIcon: icone(CircleUser) }} />
      <Tabs.Screen name="compras" options={{ title: 'Compras', tabBarIcon: icone(ShoppingCart) }} />
      <Tabs.Screen name="dinheiro" options={{ title: 'Dinheiro', tabBarIcon: icone(Wallet) }} />
      <Tabs.Screen name="casa" options={{ title: 'Casa', tabBarIcon: icone(House) }} />
    </Tabs>
  );
}
