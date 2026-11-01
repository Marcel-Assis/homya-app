/* Na web, o Homya se instala na tela inicial e abre sem internet pelo service worker (public/sw.js), como o PWA antigo.
   Só no site publicado: no `expo start` (desenvolvimento), a cópia guardada atrapalharia ver a mudança na hora. */
import { Platform } from 'react-native';

import { marcarAbertura } from './instalar';

export function registrarPwa() {
  marcarAbertura(); // de qual ícone a pessoa abriu e o "Instalar app" do Chrome (dados/instalar.ts)
  if (Platform.OS !== 'web' || __DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const registrar = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (document.readyState === 'complete') registrar();
  else window.addEventListener('load', registrar, { once: true });
}

/* a abertura (o logo no index.html, à vista antes do JavaScript carregar) sai quando a primeira tela fica pronta */
export function tirarAbertura() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const a = document.getElementById('abertura');
  if (!a) return;
  a.style.opacity = '0';
  setTimeout(() => a.remove(), 200);
}
