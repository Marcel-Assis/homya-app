/* Consentimento da IA (regra 5.1.2(i) da Apple, Gus 05/12/2026): antes do primeiro pedido, o app diz o que vai para a Anthropic e pede o ok.
   O aceite fica por pessoa, com a versão do texto: se o que vai para a IA mudar, a VERSAO sobe e o app pede de novo.
   Fica no aparelho E na conta (user_metadata.consentimento_ia, sem migração): a testadora do Android aceitou e a janela voltou depois
   (07/12/2026), então o ok da conta vale também depois de reinstalar, trocar de aparelho ou o aparelho perder o guardado. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from './supabase';

export const VERSAO_CONSENTIMENTO_IA = 1;
const chave = (eu: string) => `homya:consentimento-ia:${eu}`;

/* o ok guardado na conta, se a sessão aberta for desta pessoa */
async function versaoDaConta(eu: string): Promise<number> {
  try {
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    if (!u || u.id !== eu) return 0;
    const v = (u.user_metadata as Record<string, unknown> | undefined)?.consentimento_ia;
    return typeof v === 'number' ? v : 0;
  } catch {
    return 0;
  }
}

async function versaoDoAparelho(eu: string): Promise<number> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(chave(eu))) ?? 'null') as { versao?: number } | null;
    return v?.versao ?? 0;
  } catch {
    return 0;
  }
}

export async function lerConsentimentoIA(eu: string): Promise<boolean> {
  if ((await versaoDoAparelho(eu)) >= VERSAO_CONSENTIMENTO_IA) return true;
  if ((await versaoDaConta(eu)) < VERSAO_CONSENTIMENTO_IA) return false;
  /* aceitou em outro aparelho ou antes de reinstalar: guarda aqui também */
  await AsyncStorage.setItem(chave(eu), JSON.stringify({ versao: VERSAO_CONSENTIMENTO_IA, em: new Date().toISOString() })).catch(() => {});
  return true;
}

export async function aceitarConsentimentoIA(eu: string): Promise<void> {
  /* o aparelho primeiro (vale na hora, até sem internet); a conta sem esperar, e um erro de rede não desfaz o ok */
  await AsyncStorage.setItem(chave(eu), JSON.stringify({ versao: VERSAO_CONSENTIMENTO_IA, em: new Date().toISOString() })).catch(() => {});
  supabase.auth.updateUser({ data: { consentimento_ia: VERSAO_CONSENTIMENTO_IA } }).catch(() => {});
}

export async function retirarConsentimentoIA(eu: string): Promise<void> {
  await AsyncStorage.removeItem(chave(eu)).catch(() => {});
  await supabase.auth.updateUser({ data: { consentimento_ia: 0 } }).catch(() => {});
}
