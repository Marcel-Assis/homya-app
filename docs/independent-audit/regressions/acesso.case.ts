const mockReset = jest.fn();
jest.mock('@/dados/supabase', () => ({ supabase: { auth: { resetPasswordForEmail: (...args: unknown[]) => mockReset(...args) } } }));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-linking', () => ({}));
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));

import { esqueciSenha } from '@/dados/entrar';

test('V08 IA-002 F-002: solicitação de recuperação aponta à raiz codificada', async () => {
  mockReset.mockResolvedValueOnce({ error: null });
  await expect(esqueciSenha('teste@example.invalid')).resolves.toEqual({});
  expect(mockReset).toHaveBeenCalledWith('teste@example.invalid', { redirectTo: 'https://homya.app/', captchaToken: undefined });
  mockReset.mockResolvedValueOnce({ error: { message: 'network error' } });
  await expect(esqueciSenha('teste@example.invalid')).resolves.toEqual({ erro: expect.stringContaining('Sem internet') });
});
