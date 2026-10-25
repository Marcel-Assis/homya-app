/* Captcha das telas de entrar (Cloudflare Turnstile, o mesmo do PWA). No celular roda numa WebView com o endereço do
   homya.app, que é o domínio liberado na chave do site. Cada entrada gasta o token: a tela troca a `key` do Captcha
   depois de cada tentativa, e a WebView volta com um teste novo. */
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

import { CHAVE_CAPTCHA_PADRAO, type PropsCaptcha } from './captcha-comum';

export const chaveCaptcha = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || CHAVE_CAPTCHA_PADRAO;

const html = (chave: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=pronto&render=explicit" async></script>
<style>html,body{margin:0;background:transparent;display:flex;justify-content:center}</style></head><body><div id="c"></div>
<script>function pronto(){turnstile.render('#c',{sitekey:${JSON.stringify(chave)},language:'pt-br',
callback:function(t){window.ReactNativeWebView.postMessage(t)},'expired-callback':function(){window.ReactNativeWebView.postMessage('')},
'error-callback':function(c){window.ReactNativeWebView.postMessage('erro:'+c)}})}</script>
</body></html>`;

export function Captcha({ aoResolver, aoErro }: PropsCaptcha) {
  return (
    <View className="mb-4 h-[72px] overflow-hidden">
      <WebView
        originWhitelist={['*']}
        source={{ html: html(chaveCaptcha), baseUrl: 'https://homya.app' }}
        onMessage={e => {
          const d = e.nativeEvent.data;
          if (d.startsWith('erro:')) { aoResolver(''); aoErro(d.slice(5) || 'erro'); }
          else { aoErro(''); aoResolver(d); }
        }}
        onError={() => aoErro('rede')}
        style={{ backgroundColor: 'transparent' }}
        scrollEnabled={false}
      />
    </View>
  );
}
