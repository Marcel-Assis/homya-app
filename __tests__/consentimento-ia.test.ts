/* Consentimento da IA (regra 5.1.2 da Apple): por pessoa, com versão; retirar volta a pedir. */
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aceitarConsentimentoIA, lerConsentimentoIA, retirarConsentimentoIA, VERSAO_CONSENTIMENTO_IA } from '@/dados/consentimentoIA';

beforeEach(() => AsyncStorage.clear());

test('sem ok, a IA não está liberada; com ok, está, só para quem aceitou', async () => {
  expect(await lerConsentimentoIA('a')).toBe(false);
  await aceitarConsentimentoIA('a');
  expect(await lerConsentimentoIA('a')).toBe(true);
  expect(await lerConsentimentoIA('b')).toBe(false);
});

test('retirar o ok volta a pedir', async () => {
  await aceitarConsentimentoIA('a');
  await retirarConsentimentoIA('a');
  expect(await lerConsentimentoIA('a')).toBe(false);
});

test('ok de uma versão antiga do texto não vale', async () => {
  await AsyncStorage.setItem('homya:consentimento-ia:a', JSON.stringify({ versao: VERSAO_CONSENTIMENTO_IA - 1 }));
  expect(await lerConsentimentoIA('a')).toBe(false);
});
