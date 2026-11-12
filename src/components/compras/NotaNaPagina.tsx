/* A página da nota aberta no app, escondida, como no Safari (Gus 12/11: no TestFlight a busca simples não trazia os itens do RJ, e no
   Safari do mesmo celular a nota abria). A Sefaz de SP tem um filtro de robôs e a do RJ recusa pedidos que não parecem de navegador;
   a WebView é o mesmo motor do navegador do celular, com cookies, redirecionamentos e o JavaScript da página.
   Cada página que carrega manda o HTML (e o dos quadros do mesmo site) para o app, que lê com o mesmo leitor da busca pelo celular
   (passoDaPagina): achou os itens, terminou; página de bloqueio, terminou com o motivo; página curta, segue para a próxima (só gov.br).
   Sem resposta em 15 s, termina sem nota. Na web não existe (NotaNaPagina.web.tsx). */
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

import { passoDaPagina, type ResultadoDaPagina } from '@/dados/regras/paginaDaNota';

const TEMPO = 15000;
// manda a página logo que carrega e de novo depois (a do RJ pode montar a tabela por script); os quadros do mesmo site vão juntos
const LER = `(function(){function m(){try{var h=document.documentElement.outerHTML;var f=document.querySelectorAll('iframe,frame');
for(var i=0;i<f.length;i++){try{h+=f[i].contentDocument.documentElement.outerHTML}catch(e){}}
window.ReactNativeWebView.postMessage(JSON.stringify({u:location.href,h:h.slice(0,1500000)}))}catch(e){}}
m();setTimeout(m,1500);setTimeout(m,4000)})();true;`;

export function NotaNaPagina({ url, aoTerminar }: { url: string; aoTerminar: (r: ResultadoDaPagina) => void }) {
  const [at, setAt] = useState(url);
  const vistos = useRef(new Set([url]));
  const fim = useRef(aoTerminar);
  const feito = useRef(false);
  fim.current = aoTerminar;
  const terminar = (r: ResultadoDaPagina) => {
    if (feito.current) return;
    feito.current = true;
    fim.current(r);
  };
  useEffect(() => {
    const t = setTimeout(() => terminar(null), TEMPO);
    return () => clearTimeout(t);
  }, []);

  return (
    <View pointerEvents="none" className="absolute left-0 top-0 h-96 w-80 overflow-hidden opacity-0" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <WebView
        source={{ uri: at }}
        injectedJavaScript={LER}
        javaScriptEnabled
        sharedCookiesEnabled
        // só páginas do governo: o que sair do gov.br não carrega
        onShouldStartLoadWithRequest={r => /^about:/.test(r.url) || /^https?:\/\/([^/]+\.)?gov\.br(:\d+)?(\/|$)/i.test(r.url)}
        onMessage={e => {
          let d: { u?: string; h?: string };
          try {
            d = JSON.parse(e.nativeEvent.data);
          } catch {
            return;
          }
          const p = passoDaPagina(String(d.h ?? ''), String(d.u || at));
          if (!p) return;
          if ('nota' in p || 'motivo' in p) return terminar(p);
          if (vistos.current.size < 4 && !vistos.current.has(p.prox)) {
            vistos.current.add(p.prox);
            setAt(p.prox);
          }
        }}
        onError={() => terminar(null)}
      />
    </View>
  );
}
