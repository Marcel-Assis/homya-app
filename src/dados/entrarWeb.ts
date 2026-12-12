/* Entrar com Google e Apple no site (homya.app) sem passar pela página do Supabase (Gus 12/12/2026: o login mostrava
   "btxhdniugpyfmhtspiqj.supabase.co"). O Google e a Apple abrem a janela deles a partir do próprio homya.app e devolvem
   o token direto para cá; o Supabase confere o token (signInWithIdToken), como o app instalado já faz.
   Os IDs abaixo são públicos (aparecem na página de login de qualquer site). Precisam, no Google Cloud, de homya.app em
   "Origens JavaScript autorizadas" do cliente da web e, na Apple, de homya.app em "Return URLs" do Services ID. */
import { supabase } from './supabase';

export const GOOGLE_ID_WEB = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '1072230822135-hjif62md5hmi063rbtk5nck9iq0pipdd.apps.googleusercontent.com';
export const APPLE_ID_WEB = process.env.EXPO_PUBLIC_APPLE_SERVICES_ID || 'app.homya.entrar';

/* só no endereço de verdade (e no computador de quem desenvolve): em outro endereço o Google e a Apple recusam a janela,
   e a entrada segue pelo caminho antigo */
export const loginDiretoNaWeb = () =>
  typeof window !== 'undefined' && ['homya.app', 'www.homya.app', 'localhost'].includes(window.location.hostname);

const scripts: Record<string, Promise<void>> = {};
export function carregarScript(src: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.reject(new Error('sem documento'));
  scripts[src] ??= new Promise<void>((ok, falha) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      delete scripts[src];
      falha(new Error('não carregou'));
    };
    document.head.appendChild(s);
  });
  return scripts[src];
}

/* o nonce: o cru vai para o Supabase e o resumo (SHA-256) para o Google e a Apple, que o põem dentro do token */
export async function novoNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const cru = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cru));
  const resumo = Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('');
  return { cru, resumo };
}

type Resultado = { erro?: string };
const errou = (q: 'Google' | 'Apple') => ({ erro: `Não deu para entrar com ${q === 'Apple' ? 'a Apple' : 'o Google'} agora. Tente de novo em instantes.` });

export async function entrarComTokenDoGoogle(token: string, nonce: string): Promise<Resultado> {
  const r = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce });
  return r.error ? errou('Google') : {};
}

type AppleJS = {
  auth: {
    init: (o: Record<string, unknown>) => void;
    signIn: () => Promise<{ authorization?: { id_token?: string }; user?: { name?: { firstName?: string; lastName?: string } } }>;
  };
};

/* Apple: a janelinha da Apple aberta pelo homya.app (usePopup), com o nosso botão de sempre */
export async function entrarComAppleNaWeb(): Promise<Resultado | null> {
  try {
    await carregarScript('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/pt_BR/appleid.auth.js');
  } catch {
    return null; // sem o script da Apple, a tela segue pelo caminho antigo
  }
  const AppleID = (window as unknown as { AppleID?: AppleJS }).AppleID;
  if (!AppleID) return null;
  const n = await novoNonce();
  AppleID.auth.init({ clientId: APPLE_ID_WEB, scope: 'name email', redirectURI: window.location.origin, usePopup: true, nonce: n.resumo });
  try {
    const r = await AppleID.auth.signIn();
    const token = r.authorization?.id_token;
    if (!token) return { erro: 'A Apple não confirmou a entrada. Tente de novo.' };
    const s = await supabase.auth.signInWithIdToken({ provider: 'apple', token, nonce: n.cru });
    if (s.error) return errou('Apple');
    // a Apple só manda o nome na primeira vez: ele vai para o cadastro, como no iPhone
    const nome = [r.user?.name?.firstName, r.user?.name?.lastName].filter(Boolean).join(' ');
    if (nome) supabase.auth.updateUser({ data: { full_name: nome, name: nome } }).catch(() => {});
    return {};
  } catch (e) {
    const c = String((e as { error?: string })?.error ?? '');
    return c === 'popup_closed_by_user' || c === 'user_cancelled_authorize' ? {} : errou('Apple');
  }
}
