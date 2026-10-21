/* Captcha na versão web: o script do Turnstile direto na página. */
import { useEffect } from 'react';
import { View } from 'react-native';

export const chaveCaptcha = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';
type Turnstile = { render: (el: string, o: Record<string, unknown>) => void };

export function Captcha({ aoResolver }: { aoResolver: (token: string) => void }) {
  useEffect(() => {
    if (!chaveCaptcha) return;
    const w = window as unknown as { turnstile?: Turnstile; homyaCaptcha?: () => void };
    w.homyaCaptcha = () =>
      w.turnstile?.render('#homya-captcha', { sitekey: chaveCaptcha, language: 'pt-br', callback: aoResolver, 'expired-callback': () => aoResolver('') });
    if (w.turnstile) w.homyaCaptcha();
    else {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=homyaCaptcha&render=explicit';
      s.async = true;
      document.head.appendChild(s);
    }
  }, [aoResolver]);
  if (!chaveCaptcha) return null;
  return <View nativeID="homya-captcha" className="mb-4 min-h-[72px] items-center" />;
}
