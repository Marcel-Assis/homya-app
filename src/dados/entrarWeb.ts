/* Entrar com Google e Apple no site (homya.app) sem passar pela página do Supabase (Gus 12/12/2026: o login mostrava
   "btxhdniugpyfmhtspiqj.supabase.co"). O Google (na mesma aba) e a Apple (numa janelinha) abrem a partir do próprio homya.app e devolvem
   o token direto para cá; o Supabase confere o token (signInWithIdToken), como o app instalado já faz.
   Os IDs abaixo são públicos (aparecem na página de login de qualquer site). Precisam, no Google Cloud, de homya.app em
   "URIs de redirecionamento autorizados" do cliente da web e, na Apple, de homya.app em "Return URLs" do Services ID. */
import { supabase } from './supabase';
import { CHAVE_IDA, type Ida, type Volta } from './voltaDoGoogle';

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

/* Google: a página do Google aberta na mesma aba e devolvida ao homya.app com o token no endereço (OpenID, response_type=id_token).
   Não carrega script nem abre janelinha: o botão oficial de antes demorava, e quem tocava antes de ele carregar caía no caminho
   antigo e via o endereço do Supabase (PWA do iPhone, Marcel 31/12/2026). O endereço de volta tem de estar, igualzinho, em
   "URIs de redirecionamento autorizados" do cliente web no Google Cloud; nos outros endereços, o caminho antigo. */
const VOLTA_DO_GOOGLE = 'https://homya.app/';

export function enderecoDoGoogle(volta: string, state: string, resumo: string) {
  const p = new URLSearchParams({
    client_id: GOOGLE_ID_WEB,
    redirect_uri: volta,
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: resumo,
    state,
    prompt: 'select_account',
    hl: 'pt-BR',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p.toString()}`;
}

/* devolve false quando este endereço não pode ir direto: quem chamou segue pelo caminho antigo */
export async function irAoGoogle(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (`${window.location.origin}/` !== VOLTA_DO_GOOGLE) return false;
  try {
    const n = await novoNonce();
    const { cru: state } = await novoNonce();
    const ida: Ida = { state, cru: n.cru, quando: Date.now() };
    window.localStorage.setItem(CHAVE_IDA, JSON.stringify(ida));
    window.location.assign(enderecoDoGoogle(VOLTA_DO_GOOGLE, state, n.resumo));
    return true;
  } catch {
    return false;
  }
}

export async function entrarComVoltaDoGoogle(v: Volta): Promise<Resultado> {
  if ('erro' in v) return v.erro === 'cancelou' ? {} : errou('Google');
  try {
    const r = await supabase.auth.signInWithIdToken({ provider: 'google', token: v.token, nonce: v.cru });
    return r.error ? errou('Google') : {};
  } catch {
    return errou('Google');
  }
}

type AppleJS = {
  auth: {
    init: (o: Record<string, unknown>) => void;
    signIn: () => Promise<{ authorization?: { id_token?: string }; user?: { name?: { firstName?: string; lastName?: string } } }>;
  };
};

/* Apple: a janelinha da Apple aberta pelo homya.app (usePopup), com o nosso botão de sempre.
   O navegador só deixa abrir a janelinha logo depois do toque: por isso o script, o nonce e o init ficam prontos antes
   (prepararAppleNaWeb, chamado ao abrir a tela), e o toque chama o signIn sem esperar nada. Janelinha bloqueada: caminho antigo. */
const SCRIPT_APPLE = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/pt_BR/appleid.auth.js';
let appleNaMao: { AppleID: AppleJS; cru: string } | null = null;
let preparando: Promise<void> | null = null;

export function prepararAppleNaWeb(): Promise<void> {
  if (appleNaMao) return Promise.resolve();
  preparando ??= (async () => {
    await carregarScript(SCRIPT_APPLE);
    const AppleID = (window as unknown as { AppleID?: AppleJS }).AppleID;
    if (!AppleID) throw new Error('sem AppleID');
    const n = await novoNonce();
    AppleID.auth.init({ clientId: APPLE_ID_WEB, scope: 'name email', redirectURI: window.location.origin, usePopup: true, nonce: n.resumo });
    appleNaMao = { AppleID, cru: n.cru };
  })().finally(() => {
    preparando = null;
  });
  return preparando;
}

export async function entrarComAppleNaWeb(): Promise<Resultado | null> {
  const pronto = appleNaMao;
  if (!pronto) {
    // ainda não ficou pronto (internet lenta, script bloqueado): segue pelo caminho antigo e deixa pronto para a próxima
    prepararAppleNaWeb().catch(() => {});
    return null;
  }
  appleNaMao = null; // cada nonce vale uma vez
  try {
    const r = await pronto.AppleID.auth.signIn(); // sem nenhum await antes: a janelinha abre no mesmo toque
    const token = r.authorization?.id_token;
    if (!token) return { erro: 'A Apple não confirmou a entrada. Tente de novo.' };
    const s = await supabase.auth.signInWithIdToken({ provider: 'apple', token, nonce: pronto.cru });
    if (s.error) return errou('Apple');
    // a Apple só manda o nome na primeira vez: ele vai para o cadastro, como no iPhone
    const nome = [r.user?.name?.firstName, r.user?.name?.lastName].filter(Boolean).join(' ');
    if (nome) supabase.auth.updateUser({ data: { full_name: nome, name: nome } }).catch(() => {});
    return {};
  } catch (e) {
    const c = String((e as { error?: string })?.error ?? '');
    if (c === 'popup_closed_by_user' || c === 'user_cancelled_authorize') return {};
    if (c === 'popup_blocked_by_browser') return null; // o navegador barrou a janelinha: caminho antigo
    return errou('Apple');
  } finally {
    prepararAppleNaWeb().catch(() => {}); // nonce novo para a próxima tentativa
  }
}
