/* O convite que chegou por link (homya.app/?convite=CÓDIGO ou homya://?convite=): guardado no aparelho até a pessoa entrar
   e chegar às boas-vindas, que já abrem em "Recebi um convite" com o código preenchido. Quem já tem casa usa Eu › Minhas casas. */
import { useEffect } from 'react';
import * as Linking from 'expo-linking';

import { gravar, ler } from '@/lib/guardado';
import { conviteDoLink } from './regras/link';

const CHAVE = 'homya-convite-do-link';

export const conviteGuardado = () => ler<string | null>(CHAVE, null);
export const esquecerConvite = () => gravar(CHAVE, null);

/* na raiz: o link que abriu o app (ou chegou com ele aberto) */
export function useConviteDoLink() {
  const url = Linking.useLinkingURL();
  useEffect(() => {
    const c = conviteDoLink(url);
    if (c) gravar(CHAVE, c);
  }, [url]);
}
