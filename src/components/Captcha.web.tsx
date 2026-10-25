/* Captcha na versão web: o script do Turnstile direto na página. Cada entrada gasta o token: a tela troca a `key` do
   Captcha depois de cada tentativa, e ele some e volta com um teste novo (o remove no fim do efeito limpa o anterior). */
import { useEffect } from 'react';
import { View } from 'react-native';

import { CHAVE_CAPTCHA_PADRAO, type PropsCaptcha } from './captcha-comum';

export const chaveCaptcha = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || CHAVE_CAPTCHA_PADRAO;
type Turnstile = { render: (el: string, o: Record<string, unknown>) => string; remove: (id: string) => void };

export function Captcha({ aoResolver, aoErro }: PropsCaptcha) {
  useEffect(() => {
    const w = window as unknown as { turnstile?: Turnstile; homyaCaptcha?: () => void };
    let id = '';
    let vivo = true;
    w.homyaCaptcha = () => {
      if (!vivo || !w.turnstile || !document.getElementById('homya-captcha')) return;
      id = w.turnstile.render('#homya-captcha', {
        sitekey: chaveCaptcha,
        language: 'pt-br',
        callback: (t: string) => { aoErro(''); aoResolver(t); },
        'expired-callback': () => aoResolver(''),
        'error-callback': (codigo: string) => { aoResolver(''); aoErro(String(codigo ?? '')); },
      });
    };
    if (w.turnstile) w.homyaCaptcha();
    else if (!document.getElementById('homya-captcha-js')) {
      const s = document.createElement('script');
      s.id = 'homya-captcha-js';
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=homyaCaptcha&render=explicit';
      s.async = true;
      s.onerror = () => aoErro('script');
      document.head.appendChild(s);
    }
    return () => {
      vivo = false;
      if (id) try { w.turnstile?.remove(id); } catch {}
    };
  }, [aoResolver, aoErro]);
  return <View nativeID="homya-captcha" className="mb-4 min-h-[72px] items-center" />;
}
