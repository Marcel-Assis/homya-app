/* Entrar, criar cadastro, esqueci a senha, Apple e Google, com as mensagens de erro em uma frase que diz o que fazer. */
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

/* quem já entrou neste aparelho volta a ver Entrar; quem nunca entrou abre em Criar cadastro (quem nunca usou achava
   que "Entrar" era o cadastro e era barrado, Gus 02/11). A sessão grava a marca (dados/sessao.tsx). */
export const JA_ENTROU = 'homya-ja-entrou';

/* erros que trocam de caminho: a tela oferece o outro (Criar cadastro com este e-mail, Entrar com este e-mail) */
export type Desvio = 'criar' | 'entrar';

export function traduzirErro(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Não achamos este e-mail com esta senha. Confira a senha ou crie o seu cadastro.';
  if (m.includes('email not confirmed')) return 'Falta confirmar o e-mail: abra o link que enviamos e tente de novo.';
  if (m.includes('already registered')) return 'Este e-mail já tem cadastro. Entre com a sua senha.';
  if (m.includes('captcha')) return 'Confirme que você não é um robô e tente de novo.';
  if (m.includes('password')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (m.includes('network') || m.includes('fetch')) return 'Sem internet. Conecte e tente de novo.';
  if (m.includes('rate limit')) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
  return 'Não deu para entrar agora. Tente de novo em instantes.';
}

export async function entrarComSenha(modo: 'entrar' | 'criar', email: string, senha: string, captchaToken?: string) {
  const op = { email, password: senha, options: captchaToken ? { captchaToken } : undefined };
  const r = modo === 'entrar' ? await supabase.auth.signInWithPassword(op) : await supabase.auth.signUp(op);
  if (r.error) {
    const m = r.error.message.toLowerCase();
    const desvio: Desvio | undefined = m.includes('invalid login') ? 'criar' : m.includes('already registered') ? 'entrar' : undefined;
    return { erro: traduzirErro(r.error.message), desvio };
  }
  /* com a confirmação de e-mail ligada, o Supabase não diz que o e-mail já existe: devolve um cadastro sem identidades */
  if (modo === 'criar' && r.data.user && !r.data.user.identities?.length)
    return { erro: traduzirErro('already registered'), desvio: 'entrar' as Desvio };
  if (modo === 'criar' && !r.data.session) return { confirmar: true };
  return {};
}

export async function esqueciSenha(email: string, captchaToken?: string) {
  const r = await supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://homya.app/', captchaToken });
  return r.error ? { erro: traduzirErro(r.error.message) } : {};
}

type Resultado = { erro?: string };

/* Apple ou Google pelo navegador: na web, o redirecionamento normal; no celular, o navegador do sistema volta para
   homya:// com o código. Precisa do endereço homya:// liberado no Supabase (Authentication › URL Configuration › Redirect URLs). */
async function entrarPeloNavegador(provider: 'apple' | 'google'): Promise<Resultado> {
  const extra = provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {};
  if (Platform.OS === 'web') {
    const r = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin, ...extra } });
    return r.error ? { erro: traduzirErro(r.error.message) } : {};
  }
  const volta = Linking.createURL('/');
  const r = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: volta, skipBrowserRedirect: true, ...extra } });
  if (r.error || !r.data.url) return { erro: traduzirErro(r.error?.message ?? '') };
  const res = await WebBrowser.openAuthSessionAsync(r.data.url, volta);
  if (res.type !== 'success') return {};
  const codigo = new URL(res.url).searchParams.get('code');
  if (!codigo) return { erro: `${provider === 'apple' ? 'A Apple' : 'O Google'} não confirmou a entrada. Tente de novo.` };
  const s = await supabase.auth.exchangeCodeForSession(codigo);
  return s.error ? { erro: traduzirErro(s.error.message) } : {};
}

const cancelou = (e: unknown) => {
  const c = (e as { code?: string })?.code ?? '';
  return c === 'ERR_REQUEST_CANCELED' || c === 'ERR_CANCELED' || c === 'SIGN_IN_CANCELLED' || c === '-5' || c === '12501';
};

/* Apple: no iPhone, a folha da própria Apple (Face ID, sem senha) e o token vai direto ao Supabase; no Android e na web,
   o navegador. A Apple só manda o nome na primeira vez: ele vai para o cadastro (full_name), como o do Google. */
export const appleNoAparelho = Platform.OS === 'ios';

export async function entrarComApple(): Promise<Resultado> {
  if (!appleNoAparelho) return entrarPeloNavegador('apple');
  try {
    const c = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!c.identityToken) return { erro: 'A Apple não confirmou a entrada. Tente de novo.' };
    const r = await supabase.auth.signInWithIdToken({ provider: 'apple', token: c.identityToken });
    if (r.error) return { erro: traduzirErro(r.error.message) };
    const nome = [c.fullName?.givenName, c.fullName?.familyName].filter(Boolean).join(' ');
    if (nome) supabase.auth.updateUser({ data: { full_name: nome, name: nome } }).catch(() => {});
    return {};
  } catch (e) {
    return cancelou(e) ? {} : { erro: 'Não deu para entrar com a Apple agora. Tente de novo em instantes.' };
  }
}

/* Google: a janela do próprio Google no celular (escolhe a conta, sem senha), quando o build tem o módulo e o .env
   tem os IDs do Google Cloud (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID e, no iPhone, EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID).
   Sem eles (ou no Expo Go, sem o módulo), o navegador, como antes. */
const idWeb = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const idIos = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
type ModuloGoogle = typeof import('@react-native-google-signin/google-signin');
let googleConfigurado = false;

function googleNativo(): ModuloGoogle | null {
  if (Platform.OS === 'web' || !idWeb || (Platform.OS === 'ios' && !idIos)) return null;
  try {
    const g: ModuloGoogle = require('@react-native-google-signin/google-signin');
    if (!googleConfigurado) g.GoogleSignin.configure({ webClientId: idWeb, iosClientId: idIos || undefined });
    googleConfigurado = true;
    return g;
  } catch {
    return null;
  }
}

export async function entrarComGoogle(): Promise<Resultado> {
  const g = googleNativo();
  if (!g) return entrarPeloNavegador('google');
  try {
    await g.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await g.GoogleSignin.signIn();
    if (!g.isSuccessResponse(res)) return {};
    if (!res.data.idToken) return { erro: 'O Google não confirmou a entrada. Tente de novo.' };
    const r = await supabase.auth.signInWithIdToken({ provider: 'google', token: res.data.idToken });
    return r.error ? { erro: traduzirErro(r.error.message) } : {};
  } catch (e) {
    if (cancelou(e)) return {};
    if (g.isErrorWithCode(e) && e.code === g.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return entrarPeloNavegador('google');
    return { erro: 'Não deu para entrar com o Google agora. Tente de novo em instantes.' };
  }
}

/* ao sair, o Google esquece a conta escolhida, para a próxima entrada mostrar a lista de contas de novo */
export function sairDoGoogle() {
  googleNativo()?.GoogleSignin.signOut().catch(() => {});
}
