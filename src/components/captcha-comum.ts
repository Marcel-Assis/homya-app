/* O que as duas versões do captcha dividem. A chave do site do Turnstile é pública (a mesma do config.js do homya.app);
   a do .env vale por cima dela, e a secreta fica só no Supabase. */
export const CHAVE_CAPTCHA_PADRAO = '0x4AAAAAAFPrOcBFXvb8lpG7';

export type PropsCaptcha = {
  aoResolver: (token: string) => void;
  /* '' quando voltou a funcionar; senão o código do Cloudflare ('script' quando o script nem carregou) */
  aoErro: (codigo: string) => void;
};

/* a frase embaixo do captcha: o 1102xx é o endereço fora da lista da chave (Cloudflare › Turnstile › Hostnames) */
export function fraseDoCaptcha(codigo: string): string {
  if (!codigo) return '';
  if (codigo.startsWith('1102')) return 'O teste de robô não vale neste endereço. Entre pelo app ou pelo homya.app.';
  return 'O teste de robô não abriu. Confira a internet e toque em Tentar de novo.';
}
