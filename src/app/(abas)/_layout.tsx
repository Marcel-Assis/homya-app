/* A barra flutuante de vidro (BarraFlutuante): Hoje, Eu, o + no meio, Casa e Dinheiro. Compras abre pela Casa. */
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { CircleUser, House, Sun, Wallet, type LucideIcon } from 'lucide-react-native';

import { BarraFlutuante } from '@/components/BarraFlutuante';
import { useTema } from '@/tema/TemaProvider';

const icone = (I: LucideIcon) =>
  function IconeAba({ color, size }: { color: ColorValue; size: number }) {
    return <I color={String(color)} size={size} strokeWidth={2} absoluteStrokeWidth />;
  };

export default function Abas() {
  const { cores } = useTema();
  return (
    <Tabs tabBar={p => <BarraFlutuante {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: cores.background } }}>
      <Tabs.Screen name="index" options={{ title: 'Hoje', tabBarIcon: icone(Sun) }} />
      <Tabs.Screen name="eu" options={{ title: 'Eu', tabBarIcon: icone(CircleUser) }} />
      <Tabs.Screen name="casa" options={{ title: 'Casa', tabBarIcon: icone(House) }} />
      <Tabs.Screen name="dinheiro" options={{ title: 'Dinheiro', tabBarIcon: icone(Wallet) }} />
      <Tabs.Screen name="compras" options={{ title: 'Compras' }} />
    </Tabs>
  );
}
