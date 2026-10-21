/* O menu de baixo (MenuBrilho): Hoje, Eu, o + no meio, Casa e Dinheiro, com os ícones próprios. Compras abre pela Casa. */
import { Tabs } from 'expo-router';

import { MenuBrilho } from '@/components/MenuBrilho';
import { useTema } from '@/tema/TemaProvider';

export default function Abas() {
  const { cores } = useTema();
  return (
    <Tabs tabBar={p => <MenuBrilho {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: cores.background } }}>
      <Tabs.Screen name="index" options={{ title: 'Hoje' }} />
      <Tabs.Screen name="eu" options={{ title: 'Eu' }} />
      <Tabs.Screen name="casa" options={{ title: 'Casa' }} />
      <Tabs.Screen name="dinheiro" options={{ title: 'Dinheiro' }} />
      <Tabs.Screen name="compras" options={{ title: 'Compras' }} />
    </Tabs>
  );
}
