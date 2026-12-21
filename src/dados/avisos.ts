/* Avisos no celular. No app das lojas (expo-notifications), o aparelho pede a permissão, recebe o código da Expo e grava no banco
   pela fila (save_app_push, na tabela push_subscriptions com kind = 'expo'). Na web (homya.app), o navegador se inscreve no
   Web Push pelo service worker (public/sw.js) e grava a inscrição (save_push_subscription, kind = 'web'); no iPhone, só com o
   Homya aberto pela Tela de Início. A função push do banco manda o mesmo aviso a cada aparelho, com as mesmas regras (o que a
   pessoa escolheu, o limite do dia e o silêncio das 22h às 7h). Desligar aqui vale só para este aparelho. */
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { gravar, ler } from '@/lib/guardado';
import { ehBotaoDoAviso, fazerAcaoDoAviso, registrarBotoesDoAviso } from './acaoDoAviso';
import { chamarFuncao } from './fila';
import { lerAparelho } from './instalar';
import { medirNoPainel as medir } from './medicao';
import { abaDoPainel, avisoTocadoNaWeb } from './uso-regras';
import { bytesDaChave, CHAVE_DO_PUSH_WEB, destinoDoAviso, tokenValido, webPushDoAparelho, type EstadoAvisos, type WebPush } from './regras/avisos';
import { supabase } from './supabase';

const naWeb = Platform.OS === 'web';
export const avisosNoAparelho = true; // no app das lojas e na web; o estado diz se este aparelho deixa ('indisponivel', 'instalar')
const kDesligado = 'homya-avisos-desligado';
let tokenAtual: string | null = null;
let viuOPrimeiro = false; // o toque que abriu o app fechado vale uma vez só

if (!naWeb) {
  /* com o app aberto, o aviso aparece em cima também */
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/* ---------- web: Web Push pelo service worker ---------- */

function webPush(): WebPush {
  if (!naWeb || typeof window === 'undefined') return 'nao';
  const temPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ap = lerAparelho();
  return webPushDoAparelho({ temPush, iphone: ap.plataforma === 'iphone', instalado: ap.instalado });
}

/* o service worker já registrado (registrarPwa); null no `expo start`, que não registra */
async function registro(): Promise<ServiceWorkerRegistration | null> {
  const r = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  if (!r) return null;
  return Promise.race([navigator.serviceWorker.ready, new Promise<null>(ok => setTimeout(() => ok(null), 8000))]);
}

function gravarInscricao(s: PushSubscription) {
  const j = s.toJSON();
  if (!j.endpoint || !j.keys?.p256dh || !j.keys?.auth) return;
  chamarFuncao('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent.slice(0, 200) }, null);
}

async function inscricaoAtual(): Promise<PushSubscription | null> {
  const r = await registro();
  return r ? r.pushManager.getSubscription().catch(() => null) : null;
}

async function inscrever(): Promise<boolean> {
  const r = await registro();
  if (!r) return false;
  try {
    const s =
      (await r.pushManager.getSubscription()) ??
      (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesDaChave(CHAVE_DO_PUSH_WEB) as BufferSource }));
    gravarInscricao(s);
    return true;
  } catch {
    return false;
  }
}

/* ---------- app das lojas: o serviço de avisos da Expo ---------- */

const projeto = () => (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ?? Constants.easConfig?.projectId;
const appPode = () => !naWeb && Device.isDevice && !!projeto();

/* o código deste aparelho, já com a permissão dada; null quando não dá (simulador, sem permissão, app sem projeto no EAS) */
async function codigo(): Promise<string | null> {
  if (!appPode()) return null;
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
  if (naWeb) {
    if (webPush() !== 'pode') return;
    const s = await inscricaoAtual();
    await s?.unsubscribe().catch(() => false); // a função push apaga a linha na próxima tentativa (410)
    return;
  }
  if (!tokenAtual) return;
  await supabase.rpc('remove_app_push', { p_token: tokenAtual }).then(
    () => {},
    () => {},
  );
  tokenAtual = null;
}

export type { EstadoAvisos } from './regras/avisos';

/* as telas que mostram o estado (a chave dos Ajustes, o aviso do Hoje e o do Seu perfil) se atualizam juntas */
const ouvintes = new Set<() => void>();
const avisarTodos = () => ouvintes.forEach(f => f());

/* a chave de Ajustes › Notificações e o aviso para ligar (Hoje, Seu perfil) */
export function useAvisos() {
  const [estado, setEstado] = useState<EstadoAvisos>('carregando');
  /* desligou na chave, neste aparelho: o aviso para ligar respeita (regras/avisos.ts, pedidoDeAvisos) */
  const [escolheuDesligar, setEscolheu] = useState(false);
  const atualizar = useCallback(async () => {
    const off = await ler<boolean>(kDesligado, false);
    setEscolheu(off);
    if (naWeb) {
      const w = webPush();
      if (w !== 'pode') return setEstado(w === 'instalar' ? 'instalar' : 'indisponivel');
      if (Notification.permission === 'denied') return setEstado('bloqueado');
      const s = Notification.permission === 'granted' ? await inscricaoAtual() : null;
      return setEstado(s && !off ? 'ligado' : 'desligado');
    }
    if (!appPode()) return setEstado('indisponivel');
    const p = await Notifications.getPermissionsAsync();
    setEstado(p.granted ? (off ? 'desligado' : 'ligado') : p.canAskAgain ? 'desligado' : 'bloqueado');
  }, []);
  useEffect(() => {
    atualizar();
    ouvintes.add(atualizar);
    /* quem liberou nos ajustes do celular ou do site e voltou: o estado novo aparece na hora */
    const s = AppState.addEventListener('change', a => void (a === 'active' && atualizar()));
    return () => {
      ouvintes.delete(atualizar);
      s.remove();
    };
  }, [atualizar]);

  /* devolve o estado em que ficou, para quem tocou dizer o que aconteceu */
  const mudar = useCallback(async (ligar: boolean): Promise<EstadoAvisos> => {
    const fim = (e: EstadoAvisos) => (setEstado(e), avisarTodos(), e);
    if (!ligar) {
      setEstado('desligado');
      await gravar(kDesligado, true);
      if (naWeb) {
        const s = await inscricaoAtual();
        await s?.unsubscribe().catch(() => false);
      } else if (tokenAtual) chamarFuncao('remove_app_push', { p_token: tokenAtual }, null);
      return fim('desligado');
    }
    if (naWeb) {
      if (webPush() !== 'pode') return estado;
      const p = await Notification.requestPermission().catch(() => 'default' as NotificationPermission);
      if (p !== 'granted') return fim(p === 'denied' ? 'bloqueado' : 'desligado');
      await gravar(kDesligado, false);
      if (!(await inscrever())) return fim('indisponivel');
      medir('push_on'); // o painel conta quem ligou os avisos (aba Funil e Retenção)
      return fim('ligado');
    }
    const p = await Notifications.requestPermissionsAsync();
    if (!p.granted) {
      /* recusou antes: só nos ajustes do celular dá para liberar */
      if (!p.canAskAgain) Linking.openSettings();
      return fim(p.canAskAgain ? 'desligado' : 'bloqueado');
    }
    await gravar(kDesligado, false);
    const t = await codigo();
    if (!t) return fim('indisponivel');
    registrar(t);
    medir('push_on');
    return fim('ligado');
  }, [estado]);
  return { estado, escolheuDesligar, mudar, naWeb, abrirAjustesDoCelular: () => Linking.openSettings() };
}

/* nas abas: renova o código ao abrir (o celular pode trocar; na web, grava de novo a inscrição, que pode ter mudado de dono
   ao trocar de cadastro) e, no app das lojas, abre a aba do aviso tocado, na casa dele (na web quem abre é o sw.js) */
export function useOuvirAvisos(trocarCasa: (id: string) => void) {
  useEffect(() => {
    let vivo = true;
    if (naWeb) {
      /* tocou num aviso: o sw.js abre o endereço com de=aviso; conta no painel e tira a marca do endereço */
      const tocado = typeof location === 'undefined' ? null : avisoTocadoNaWeb(location.href, u => destinoDoAviso(u).rota);
      if (tocado) {
        medir('aviso', { r: tocado.r });
        history.replaceState(history.state, '', tocado.limpo);
      }
      (async () => {
        if (webPush() !== 'pode' || Notification.permission !== 'granted' || (await ler<boolean>(kDesligado, false))) return;
        const s = await inscricaoAtual();
        if (vivo && s) gravarInscricao(s);
      })();
      return () => {
        vivo = false;
      };
    }
    (async () => {
      const [p, off] = await Promise.all([Notifications.getPermissionsAsync(), ler<boolean>(kDesligado, false)]);
      if (!p.granted || off) return;
      const t = await codigo();
      if (vivo && t) registrar(t);
    })();
    void registrarBotoesDoAviso();
    const abrir = (r: Notifications.NotificationResponse | null) => {
      if (!r) return;
      /* "Feito", "Amanhã" e "Paguei" no próprio aviso: marcam sem abrir a aba (retenção, print B) */
      if (ehBotaoDoAviso(r)) {
        void fazerAcaoDoAviso(r.actionIdentifier, r.notification.request.identifier, r.notification.request.content.data?.acao);
        return;
      }
      const d = destinoDoAviso(r.notification.request.content.data?.url, String(Date.now()));
      medir('aviso', { r: abaDoPainel(d.rota) });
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
