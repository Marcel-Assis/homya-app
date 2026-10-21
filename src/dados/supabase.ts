/* O cliente do Supabase: o mesmo banco do PWA (homya.app). A chave pública pode ficar no app porque quem protege os
   dados são as regras RLS por casa. O endereço e a chave vêm do .env (nunca do repositório): veja .env.example. */
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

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

export const supabase = createClient(url || 'https://configure-o-env.supabase.co', chave || 'sem-chave', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
  global: { fetch: comCasa },
});
