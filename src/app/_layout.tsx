/* A raiz: tema, sessão e avisos; e o portão: sem login, Entrar; sem casa escolhida, Suas casas; com casa, as abas. */
import '@/global.css';

import { useEffect } from 'react';
import { Platform,View } from 'react-native';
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

import { AvisoProvider, BarraDoTeclado, ComemorarProvider,Botao,Texto } from '@/components/ui';
import { AvisoDaRecusa } from '@/components/SeloRede';
import { RecuperarSenha } from '@/components/RecuperarSenha';
import { useConviteDoLink } from '@/dados/conviteLink';
import { useRetomarConsentimento } from '@/dados/homya2';
import { SessaoProvider, useSessao } from '@/dados/sessao';
import { marcar } from '@/dados/abertura';
import { ligarErros } from '@/dados/erros';
import { registrarPwa, tirarAbertura } from '@/dados/pwa';
import { useMedirUso } from '@/dados/uso';
import { TemaProvider, useTema } from '@/tema/TemaProvider';

marcar('js'); // o JavaScript do app começou a rodar
ligarErros(); // os erros no Sentry (só no app de verdade, sem dados da pessoa)
SplashScreen.preventAutoHideAsync();
registrarPwa(); // na web: instalar na tela inicial e abrir sem internet

function Portao() {
  const { carregando, sessao, casa, recuperacao, encerrarRecuperacao,acessoH1,trocarContaH1 } = useSessao();
  const { modo, cores } = useTema();
  useMedirUso(); // abertura, abas e erros para o painel do administrador
  useConviteDoLink(); // o link de convite que abriu o app fica guardado até as boas-vindas
  /* a fonte da marca vem junto com o app (sem internet também); se falhar, segue com a do sistema.
     Na web não espera por ela: o Safari do iPhone segurava a abertura por segundos; a letra troca sozinha quando chega */
  const [fontes, erroFontes] = useFonts({ HankenGrotesk_300Light, HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold });
  const pronto = !carregando && (fontes || !!erroFontes || Platform.OS === 'web');
  if (!carregando) marcar('sessao');
  if (fontes) marcar('fontes');
  if (erroFontes) marcar('fontesErro');
  useRetomarConsentimento(!!sessao, pronto); // Homya 2: a IA pediu acesso antes do login
  useEffect(() => {
    if (!pronto) return;
    marcar('pronto');
    SplashScreen.hideAsync();
    tirarAbertura();
  }, [pronto]);
  if (!pronto) return null;
  if(acessoH1==='negado'||acessoH1==='indisponivel')return <View className="flex-1 justify-center p-6 gap-4">
    <Texto estilo="titulo">{acessoH1==='negado'?'Acesso temporariamente restrito':'Não foi possível verificar o acesso'}</Texto>
    <Texto tom="suave">{acessoH1==='negado'?'Esta conta ainda não está autorizada durante a manutenção. Seus dados foram preservados.':'Confira sua conexão e tente novamente.'}</Texto>
    <Botao titulo="Entrar com outra conta" onPress={()=>void trocarContaH1()}/>
    <Botao titulo="Voltar à manutenção" tipo="contorno" onPress={()=>{if(Platform.OS==='web')window.location.assign('/sair-homya');}}/>
  </View>;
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
        {/* Homya 2: a IA da pessoa pede acesso por aqui (OAuth do Supabase Auth); com sessão, com ou sem casa */}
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
