/* Abrir um link que veio de dado (o "Link da loja" que alguém da casa escreveu, as fontes da pesquisa da Mya): só página da web.
   Um "javascript:" (ou outro esquema do aparelho) abriria código ou outro app no lugar de uma página; esses ficam parados.
   O banco também barra o link da loja fora de http/https (v230). */
import { Linking } from 'react-native';

export function linkSeguro(url: string | null | undefined): string | null {
  const s = (url ?? '').trim();
  if (!/^https?:\/\//i.test(s)) return null;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Abre só http/https; devolve false quando o link não é de página da web (e não abre nada). */
export async function abrirLink(url: string | null | undefined): Promise<boolean> {
  const ok = linkSeguro(url);
  if (!ok) return false;
  return Linking.openURL(ok).then(
    () => true,
    () => false,
  );
}
