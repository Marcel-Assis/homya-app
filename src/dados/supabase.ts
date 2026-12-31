/* O cliente do Supabase: o mesmo banco do PWA (homya.app). A chave pública pode ficar no app porque quem protege os
   dados são as regras RLS por casa. O endereço e a chave vêm do .env (nunca do repositório): veja .env.example. */
import './voltaDoGoogle'; // primeiro: guarda a volta do Google e limpa o endereço antes de o Supabase ler
import 'react-native-url-polyfill/auto';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './banco.tipos';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const chave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const configurado = !!url && !!chave;

/* casa aberta NESTE aparelho (C3 do PWA): cada leitura e gravação em /rest/v1 leva o cabeçalho x-casa; o banco confere
   que a pessoa é membro e, se não for, usa a casa padrão dela. Login e funções (push, conta) não levam. */
let casaDoAparelho: string | null = null;
export const definirCasaDoAparelho = (id: string | null) => {
  casaDoAparelho = id;
};

const comCasa: typeof fetch = (entrada, opcoes) => {
  const alvo = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
  if (!casaDoAparelho || !/\/rest\/v1\//.test(alvo)) return fetch(entrada, opcoes);
  const h = new Headers(opcoes?.headers);
  if (!h.has('x-casa')) h.set('x-casa', casaDoAparelho);
  return fetch(entrada, { ...opcoes, headers: h });
};

export const supabase = createClient<Database>(url || 'https://configure-o-env.supabase.co', chave || 'sem-chave', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
  global: { fetch: comCasa },
});

/* no celular, o login renova só com o app à vista (como o Supabase manda fazer no React Native): ao voltar para o app,
   renova na hora, em vez de a primeira gravação sair com o login vencido; em segundo plano, não tenta à toa */
if (configurado && Platform.OS !== 'web') {
  AppState.addEventListener('change', estado => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/* O login guardado neste aparelho, mesmo vencido. Sem internet, o login vencido não renova e o Supabase avisa "sem sessão"
   na abertura, mas o guarda: só apaga quando o servidor recusa de verdade (senha trocada, saiu em outro lugar). Enquanto ele
   estiver guardado, o app abre com a cópia do aparelho em vez de cair em Entrar, e renova sozinho quando a internet volta. */
export async function sessaoGuardada(): Promise<Session | null> {
  try {
    const chaveDoLogin = (supabase.auth as unknown as { storageKey?: string }).storageKey;
    if (!chaveDoLogin) return null;
    const s = JSON.parse((await AsyncStorage.getItem(chaveDoLogin)) ?? 'null') as Session | null;
    return s?.access_token && s.refresh_token && s.user?.id ? s : null;
  } catch {
    return null;
  }
}

/* A troca do código do link de recuperação começa quando o cliente nasce; numa rede rápida o evento PASSWORD_RECOVERY sai antes de a
   sessão (sessao.tsx) se inscrever e se perderia, e o link válido viraria "inválido". Guardamos aqui o uid desse evento. */
let recuperacaoCedo: string | null = null;
if (configurado && Platform.OS === 'web') {
  supabase.auth.onAuthStateChange((evento, s) => { if (evento === 'PASSWORD_RECOVERY' && s) recuperacaoCedo = s.user.id; });
}
export const pegarRecuperacaoCedo = () => { const u = recuperacaoCedo; recuperacaoCedo = null; return u; };

/* nomes que existem no banco: a fila só aceita estes, e o npm run tipos barra o nome errado */
export type Funcao = keyof Database['public']['Functions'];
export type Tabela = keyof Database['public']['Tables'];
/* o mesmo cliente sem os tipos, só para quem monta a chamada com nome e argumentos já conferidos (a fila, os wrappers
   de rpc com nome em Funcao): os tipos gerados dizem que argumento com padrão nunca é null, e o app manda null de propósito */
export const solto = supabase as unknown as SupabaseClient;
