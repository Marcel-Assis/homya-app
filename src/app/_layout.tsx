/* A raiz: tema, sessão e avisos; e o portão: sem login, Entrar; sem casa escolhida, Suas casas; com casa, as abas. */
import '@/global.css';

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AvisoProvider } from '@/components/ui';
import { SessaoProvider, useSessao } from '@/dados/sessao';
import { TemaProvider, useTema } from '@/tema/TemaProvider';

SplashScreen.preventAutoHideAsync();

function Portao() {
  const { carregando, sessao, casa } = useSessao();
  const { modo, cores } = useTema();
  useEffect(() => {
    if (!carregando) SplashScreen.hideAsync();
  }, [carregando]);
  if (carregando) return null;
  return (
    <>
      <StatusBar style={modo === 'escuro' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.background } }}>
        <Stack.Protected guard={!sessao}>
          <Stack.Screen name="entrar" />
        </Stack.Protected>
        <Stack.Protected guard={!!sessao && !casa}>
          <Stack.Screen name="casas" />
        </Stack.Protected>
        <Stack.Protected guard={!!sessao && !!casa}>
          <Stack.Screen name="(abas)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function Raiz() {
  return (
    <SafeAreaProvider>
      <TemaProvider>
        <SessaoProvider>
          <AvisoProvider>
            <Portao />
          </AvisoProvider>
        </SessaoProvider>
      </TemaProvider>
    </SafeAreaProvider>
  );
}
