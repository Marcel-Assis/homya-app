/* Consentimento da IA (regra 5.1.2 da Apple): por pessoa, com versão; retirar volta a pedir. */
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
/* a conta (user_metadata) num supabase falso: a sessão da pessoa 'a' e o updateUser que grava nela */
const conta: { meta: Record<string, unknown>; semRede?: boolean } = { meta: {} };
jest.mock('@/dados/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'a', user_metadata: conta.meta } } } }),
      updateUser: async ({ data }: { data: Record<string, unknown> }) => {
        if (conta.semRede) return { data: {}, error: { message: 'network' } };
        conta.meta = { ...conta.meta, ...data };
        return { data: {}, error: null };
      },
    },
  },
}));
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aceitarConsentimentoIA, lerConsentimentoIA, retirarConsentimentoIA, VERSAO_CONSENTIMENTO_IA } from '@/dados/consentimentoIA';

beforeEach(() => {
  conta.meta = {};
  conta.semRede = false;
  return AsyncStorage.clear();
});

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

test('o ok fica na conta: depois de reinstalar (aparelho limpo), não pede de novo', async () => {
  await aceitarConsentimentoIA('a');
  await new Promise(r => setTimeout(r, 0));
  expect(conta.meta.consentimento_ia).toBe(VERSAO_CONSENTIMENTO_IA);
  await AsyncStorage.clear();
  expect(await lerConsentimentoIA('a')).toBe(true);
  expect(await AsyncStorage.getItem('homya:consentimento-ia:a')).not.toBeNull();
});

test('o ok da conta de outra pessoa não vale; retirar apaga da conta também', async () => {
  conta.meta = { consentimento_ia: VERSAO_CONSENTIMENTO_IA };
  expect(await lerConsentimentoIA('b')).toBe(false);
  await retirarConsentimentoIA('a');
  expect(conta.meta.consentimento_ia).toBe(0);
  expect(await lerConsentimentoIA('a')).toBe(false);
});

test('retirar sem internet: o ok antigo da conta não volta, e a retirada chega à conta quando a rede volta', async () => {
  await aceitarConsentimentoIA('a');
  await new Promise(r => setTimeout(r, 0));
  conta.semRede = true;
  await retirarConsentimentoIA('a');
  expect(conta.meta.consentimento_ia).toBe(VERSAO_CONSENTIMENTO_IA);
  expect(await lerConsentimentoIA('a')).toBe(false);
  conta.semRede = false;
  expect(await lerConsentimentoIA('a')).toBe(false);
  await new Promise(r => setTimeout(r, 0));
  expect(conta.meta.consentimento_ia).toBe(0);
  await aceitarConsentimentoIA('a');
  expect(await lerConsentimentoIA('a')).toBe(true);
});
