/* Captcha das telas de entrar: a chave pública do homya.app quando o .env não tem a dele, e a frase de cada erro do Cloudflare. */
import { CHAVE_CAPTCHA_PADRAO, fraseDoCaptcha } from '../src/components/captcha-comum';

test('a chave padrão é a chave pública do site do Turnstile', () => {
  expect(CHAVE_CAPTCHA_PADRAO).toMatch(/^0x4AAAAAA/);
});

test('cada erro do captcha vira uma frase que diz o que fazer', () => {
  expect(fraseDoCaptcha('')).toBe('');
  expect(fraseDoCaptcha('110200')).toContain('não vale neste endereço');
  expect(fraseDoCaptcha('script')).toContain('Confira a internet');
  expect(fraseDoCaptcha('300030')).toContain('Tentar de novo');
});
