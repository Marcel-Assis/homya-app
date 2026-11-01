/* Na web, o Homya se instala na tela inicial e abre sem internet pelo service worker (public/sw.js), como o PWA antigo.
   Só no site publicado: no `expo start` (desenvolvimento), a cópia guardada atrapalharia ver a mudança na hora. */
import { Platform } from 'react-native';

export function registrarPwa() {
  if (Platform.OS !== 'web' || __DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const registrar = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (document.readyState === 'complete') registrar();
  else window.addEventListener('load', registrar, { once: true });
}
