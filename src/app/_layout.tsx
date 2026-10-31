/* A raiz: tema, sessão e avisos; e o portão: sem login, Entrar; sem casa escolhida, Suas casas; com casa, as abas. */
import '@/global.css';

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  HankenGrotesk_300Light,
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AvisoProvider, useAviso } from '@/components/ui';
import { quandoRecusar } from '@/dados/fila';
import { SessaoProvider, useSessao } from '@/dados/sessao';
import { useMedirUso } from '@/dados/uso';
import { TemaProvider, useTema } from '@/tema/TemaProvider';

SplashScreen.preventAutoHideAsync();

function Portao() {
  const { carregando, sessao, casa } = useSessao();
  const { modo, cores } = useTema();
  useMedirUso(); // abertura, abas e erros para o painel do administrador
  /* o banco disse não a uma gravação (regra, permissão): a tela volta ao que está salvo na próxima leitura, então a pessoa
     precisa saber na hora, em vez de ver a coisa sumir sozinha */
  const aviso = useAviso();
  useEffect(() => quandoRecusar(() => aviso('Não deu para salvar a última mudança. Ela vai sumir da tela; tente de novo daqui a pouco.')), [aviso]);
  /* a fonte da marca vem junto com o app (sem internet também); se falhar, segue com a do sistema */
  const [fontes, erroFontes] = useFonts({ HankenGrotesk_300Light, HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold });
  const pronto = !carregando && (fontes || !!erroFontes);
  useEffect(() => {
    if (pronto) SplashScreen.hideAsync();
  }, [pronto]);
  if (!pronto) return null;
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
  /* a raiz dos gestos: deslizar a linha (Amanhã, Pular, Excluir) precisa dela */
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <TemaProvider>
          <SessaoProvider>
            <AvisoProvider>
              <Portao />
            </AvisoProvider>
          </SessaoProvider>
        </TemaProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
