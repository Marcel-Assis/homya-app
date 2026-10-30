/* As mensagens de erro do Entrar: Apple ou Google desligados no Supabase dizem o que fazer, em vez do "tente de novo". */
jest.mock('@/dados/supabase', () => ({ supabase: { auth: {} } }));
import { traduzirErro } from '@/dados/entrar';

test('provedor desligado no Supabase vira uma frase que manda entrar com e-mail', () => {
  const f = 'Esta forma de entrar ainda não está ligada. Entre com e-mail e senha por enquanto.';
  expect(traduzirErro('Provider (issuer "https://appleid.apple.com") is not enabled')).toBe(f);
  expect(traduzirErro('Unsupported provider: provider is not enabled')).toBe(f);
});

test('erro desconhecido continua com o "tente de novo"', () => {
  expect(traduzirErro('algo estranho')).toBe('Não deu para entrar agora. Tente de novo em instantes.');
});
