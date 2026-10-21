/* Captcha das telas de entrar (Cloudflare Turnstile, o mesmo do PWA). No celular roda numa WebView com o endereço do
   homya.app, que é o domínio liberado na chave do site. Sem chave no .env, não aparece (o Supabase decide se exige). */
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export const chaveCaptcha = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';

const html = (chave: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=pronto&render=explicit" async></script>
<style>html,body{margin:0;background:transparent;display:flex;justify-content:center}</style></head><body><div id="c"></div>
<script>function pronto(){turnstile.render('#c',{sitekey:${JSON.stringify(chave)},language:'pt-br',
callback:function(t){window.ReactNativeWebView.postMessage(t)},'expired-callback':function(){window.ReactNativeWebView.postMessage('')}})}</script>
</body></html>`;

export function Captcha({ aoResolver }: { aoResolver: (token: string) => void }) {
  if (!chaveCaptcha) return null;
  return (
    <View className="mb-4 h-[72px] overflow-hidden">
      <WebView
        originWhitelist={['*']}
        source={{ html: html(chaveCaptcha), baseUrl: 'https://homya.app' }}
        onMessage={e => aoResolver(e.nativeEvent.data)}
        style={{ backgroundColor: 'transparent' }}
        scrollEnabled={false}
      />
    </View>
  );
}
