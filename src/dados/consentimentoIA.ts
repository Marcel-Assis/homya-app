/* Consentimento da IA (regra 5.1.2(i) da Apple, Gus 05/12/2026): antes do primeiro pedido, o app diz o que vai para a Anthropic e pede o ok.
   O aceite fica por pessoa neste aparelho, com a versão do texto: se o que vai para a IA mudar, a VERSAO sobe e o app pede de novo. */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const VERSAO_CONSENTIMENTO_IA = 1;
const chave = (eu: string) => `homya:consentimento-ia:${eu}`;

export async function lerConsentimentoIA(eu: string): Promise<boolean> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(chave(eu))) ?? 'null') as { versao?: number } | null;
    return (v?.versao ?? 0) >= VERSAO_CONSENTIMENTO_IA;
  } catch {
    return false;
  }
}

export async function aceitarConsentimentoIA(eu: string): Promise<void> {
  await AsyncStorage.setItem(chave(eu), JSON.stringify({ versao: VERSAO_CONSENTIMENTO_IA, em: new Date().toISOString() }));
}

export async function retirarConsentimentoIA(eu: string): Promise<void> {
  await AsyncStorage.removeItem(chave(eu));
}
