/* Avisos no celular (expo-notifications). O aparelho pede a permissão, recebe o código da Expo e grava no banco pela fila
   (save_app_push, a mesma tabela push_subscriptions do site, com kind = 'expo'); a função push do banco manda a cada aparelho
   o mesmo aviso que manda ao site, com as mesmas regras (o que a pessoa escolheu, o limite do dia e o silêncio das 22h às 7h).
   Desligar aqui vale só para este aparelho. Na web não há: o site continua com o Web Push do homya.app. */
import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { gravar, ler } from '@/lib/guardado';
import { chamarFuncao } from './fila';
import { destinoDoAviso, tokenValido } from './regras/avisos';
import { supabase } from './supabase';

export const avisosNoAparelho = Platform.OS !== 'web';
const kDesligado = 'homya-avisos-desligado';
let tokenAtual: string | null = null;
let viuOPrimeiro = false; // o toque que abriu o app fechado vale uma vez só

if (avisosNoAparelho) {
  /* com o app aberto, o aviso aparece em cima também */
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

const projeto = () => (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ?? Constants.easConfig?.projectId;

/* o código deste aparelho, já com a permissão dada; null quando não dá (simulador, sem permissão, app sem projeto no EAS) */
async function codigo(): Promise<string | null> {
  if (!avisosNoAparelho || !Device.isDevice || !projeto()) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Avisos do Homya', importance: Notifications.AndroidImportance.HIGH });
  }
  try {
    const t = (await Notifications.getExpoPushTokenAsync({ projectId: projeto() })).data;
    return tokenValido(t) ? t : null;
  } catch {
    return null; // sem internet na primeira vez: tenta de novo ao abrir o app
  }
}

function registrar(t: string) {
  tokenAtual = t;
  chamarFuncao('save_app_push', { p_token: t, p_platform: Platform.OS }, null);
}

/* ao sair do cadastro: este aparelho para de receber os avisos de quem saiu (antes do signOut, ainda com o login) */
export async function esquecerAparelho() {
  if (!tokenAtual) return;
  await supabase.rpc('remove_app_push', { p_token: tokenAtual }).then(
    () => {},
    () => {},
  );
  tokenAtual = null;
}

export type EstadoAvisos = 'carregando' | 'ligado' | 'desligado' | 'bloqueado' | 'indisponivel';

/* a chave de Ajustes › Notificações */
export function useAvisos() {
  const [estado, setEstado] = useState<EstadoAvisos>('carregando');
  const atualizar = useCallback(async () => {
    if (!avisosNoAparelho || !Device.isDevice || !projeto()) return setEstado('indisponivel');
    const [p, off] = await Promise.all([Notifications.getPermissionsAsync(), ler<boolean>(kDesligado, false)]);
    setEstado(p.granted ? (off ? 'desligado' : 'ligado') : p.canAskAgain ? 'desligado' : 'bloqueado');
  }, []);
  useEffect(() => {
    atualizar();
  }, [atualizar]);

  const mudar = useCallback(
    async (ligar: boolean) => {
      if (!ligar) {
        setEstado('desligado');
        await gravar(kDesligado, true);
        if (tokenAtual) chamarFuncao('remove_app_push', { p_token: tokenAtual }, null);
        return;
      }
      const p = await Notifications.requestPermissionsAsync();
      if (!p.granted) {
        /* recusou antes: só nos ajustes do celular dá para liberar */
        if (!p.canAskAgain) Linking.openSettings();
        return setEstado(p.canAskAgain ? 'desligado' : 'bloqueado');
      }
      await gravar(kDesligado, false);
      const t = await codigo();
      if (!t) return setEstado('indisponivel');
      registrar(t);
      setEstado('ligado');
    },
    [],
  );
  return { estado, mudar, abrirAjustesDoCelular: () => Linking.openSettings() };
}

/* nas abas: renova o código ao abrir (o celular pode trocar) e abre a aba do aviso tocado, na casa dele */
export function useOuvirAvisos(trocarCasa: (id: string) => void) {
  useEffect(() => {
    if (!avisosNoAparelho) return;
    let vivo = true;
    (async () => {
      const [p, off] = await Promise.all([Notifications.getPermissionsAsync(), ler<boolean>(kDesligado, false)]);
      if (!p.granted || off) return;
      const t = await codigo();
      if (vivo && t) registrar(t);
    })();
    const abrir = (r: Notifications.NotificationResponse | null) => {
      if (!r) return;
      const d = destinoDoAviso(r.notification.request.content.data?.url);
      if (d.casa) trocarCasa(d.casa);
      router.navigate(d.rota as never);
    };
    if (!viuOPrimeiro) {
      viuOPrimeiro = true;
      abrir(Notifications.getLastNotificationResponse());
    }
    const s = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => {
      vivo = false;
      s.remove();
    };
  }, [trocarCasa]);
}
