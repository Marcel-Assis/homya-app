/* A raiz: tema, sessão e avisos; e o portão: build antigo, Atualize o Homya; sem login, Entrar; sem casa escolhida, Suas casas; com casa, as abas. */
import '@/global.css';

import { useEffect } from 'react';
import { Platform } from 'react-native';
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
/* a letra dos títulos do Caderno (o estilo do Nivo, DEC-M-242) */
import { BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AvisoProvider, BarraDoTeclado, ComemorarProvider } from '@/components/ui';
import { AvisoDaRecusa } from '@/components/SeloRede';
import { RecuperarSenha } from '@/components/RecuperarSenha';
import { AtualizeOHomya } from '@/components/seda/AtualizeOHomya';
import { usePrecisaAtualizar } from '@/dados/atualizar';
import { useConviteDoLink } from '@/dados/conviteLink';
import { useRetomarConsentimento } from '@/dados/homya2';
import { SessaoProvider, useSessao } from '@/dados/sessao';
import { marcar } from '@/dados/abertura';
import { ligarBotoesEmSegundoPlano } from '@/dados/acaoDoAviso';
import { ligarErros } from '@/dados/erros';
import { registrarPwa, tirarAbertura } from '@/dados/pwa';
import { useMedirUso } from '@/dados/uso';
import { TemaProvider, useTema } from '@/tema/TemaProvider';

marcar('js'); // o JavaScript do app começou a rodar
ligarErros(); // os erros no Sentry (só no app de verdade, sem dados da pessoa)
SplashScreen.preventAutoHideAsync();
registrarPwa(); // na web: instalar na tela inicial e abrir sem internet
ligarBotoesEmSegundoPlano(); // Android: os botões do aviso (Feito, Amanhã, Paguei) com o app fechado

function Portao() {
  const { carregando, sessao, casa, recuperacao, encerrarRecuperacao } = useSessao();
  const { modo, cores } = useTema();
  useMedirUso(); // abertura, abas e erros para o painel do administrador
  useConviteDoLink(); // o link de convite que abriu o app fica guardado até as boas-vindas
  const atualizar = usePrecisaAtualizar(); // build abaixo do mínimo do painel: só a tela de atualizar (nunca na web)
  /* a fonte da marca vem junto com o app (sem internet também); se falhar, segue com a do sistema.
     Na web não espera por ela: o Safari do iPhone segurava a abertura por segundos; a letra troca sozinha quando chega */
  const [fontes, erroFontes] = useFonts({ HankenGrotesk_300Light, HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold });
  const pronto = !carregando && (fontes || !!erroFontes || Platform.OS === 'web');
  useRetomarConsentimento(!!sessao, pronto); // a IA pediu acesso antes do login
  if (!carregando) marcar('sessao');
  if (fontes) marcar('fontes');
  if (erroFontes) marcar('fontesErro');
  useEffect(() => {
    if (!pronto) return;
    marcar('pronto');
    SplashScreen.hideAsync();
    tirarAbertura();
  }, [pronto]);
  if (!pronto) return null;
  if (atualizar && (Platform.OS === 'android' || Platform.OS === 'ios'))
    return (
      <>
        <StatusBar style={modo === 'escuro' ? 'light' : 'dark'} />
        <AtualizeOHomya plataforma={Platform.OS} />
      </>
    );
  if (recuperacao) return <RecuperarSenha recuperacao={recuperacao} aoSair={encerrarRecuperacao} />;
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
        {/* a IA da pessoa pede acesso por aqui (OAuth do Supabase Auth); com sessão, com ou sem casa */}
        <Stack.Protected guard={!!sessao}>
          <Stack.Screen name="oauth/consent" />
        </Stack.Protected>
      </Stack>
      <BarraDoTeclado />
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
              <ComemorarProvider>
                <AvisoDaRecusa />
                <Portao />
              </ComemorarProvider>
            </AvisoProvider>
          </SessaoProvider>
        </TemaProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
