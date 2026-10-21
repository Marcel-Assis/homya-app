/* Entrar, criar cadastro, esqueci a senha e Google, com as mensagens de erro em uma frase que diz o que fazer. */
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export function traduzirErro(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'E-mail ou senha não conferem. Confira e tente de novo.';
  if (m.includes('email not confirmed')) return 'Falta confirmar o e-mail: abra o link que enviamos e tente de novo.';
  if (m.includes('already registered')) return 'Este e-mail já tem cadastro. Toque em Entrar.';
  if (m.includes('captcha')) return 'Confirme que você não é um robô e tente de novo.';
  if (m.includes('password')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (m.includes('network') || m.includes('fetch')) return 'Sem internet. Conecte e tente de novo.';
  if (m.includes('rate limit')) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
  return 'Não deu para entrar agora. Tente de novo em instantes.';
}

export async function entrarComSenha(modo: 'entrar' | 'criar', email: string, senha: string, captchaToken?: string) {
  const op = { email, password: senha, options: captchaToken ? { captchaToken } : undefined };
  const r = modo === 'entrar' ? await supabase.auth.signInWithPassword(op) : await supabase.auth.signUp(op);
  if (r.error) return { erro: traduzirErro(r.error.message) };
  if (modo === 'criar' && !r.data.session) return { aviso: 'Enviamos um link para o seu e-mail. Abra e volte para entrar.' };
  return {};
}

export async function esqueciSenha(email: string, captchaToken?: string) {
  const r = await supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://homya.app/', captchaToken });
  return r.error ? { erro: traduzirErro(r.error.message) } : {};
}

/* Google: na web, o redirecionamento normal; no celular, o navegador do sistema volta para homya:// com o código.
   Precisa do endereço homya:// liberado no Supabase (Authentication › URL Configuration › Redirect URLs). */
export async function entrarComGoogle() {
  if (Platform.OS === 'web') {
    const r = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } } });
    return r.error ? { erro: traduzirErro(r.error.message) } : {};
  }
  const volta = Linking.createURL('/');
  const r = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: volta, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } });
  if (r.error || !r.data.url) return { erro: traduzirErro(r.error?.message ?? '') };
  const res = await WebBrowser.openAuthSessionAsync(r.data.url, volta);
  if (res.type !== 'success') return {};
  const codigo = new URL(res.url).searchParams.get('code');
  if (!codigo) return { erro: 'O Google não confirmou a entrada. Tente de novo.' };
  const s = await supabase.auth.exchangeCodeForSession(codigo);
  return s.error ? { erro: traduzirErro(s.error.message) } : {};
}
