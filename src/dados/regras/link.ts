/* Links que abrem o app (testados em __tests__/link.test.ts). O convite é o mesmo do PWA, https://homya.app/?convite=CÓDIGO: no iPhone,
   com o app instalado, o link abre o app (public/.well-known/apple-app-site-association e assetlinks.json, publicados com o site); o esquema homya://?convite= também vale. */
export function conviteDoLink(url: unknown): string | null {
  if (typeof url !== 'string' || !url.includes('convite=')) return null;
  const m = /[?&]convite=([^&#]+)/.exec(url);
  if (!m) return null;
  let c = '';
  try {
    c = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  c = c.trim().toUpperCase();
  return /^[A-Z0-9]{4,9}$/.test(c) ? c : null;
}
