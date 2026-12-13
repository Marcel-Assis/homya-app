/* O convite que chegou por link (homya.app/?convite=CÓDIGO ou homya://?convite=): guardado no aparelho até a pessoa entrar
   e chegar às boas-vindas, que já abrem em "Entrar na casa de quem te chamou" com o código preenchido (o código digitado na tela de entrar também fica aqui). Quem já tem casa usa Eu › Minhas casas. */
import { useEffect } from 'react';
import * as Linking from 'expo-linking';

import { gravar, ler } from '@/lib/guardado';
import { conviteDoLink } from './regras/link';

const CHAVE = 'homya-convite-do-link';

export const conviteGuardado = () => ler<string | null>(CHAVE, null);
export const esquecerConvite = () => gravar(CHAVE, null);
/* o código digitado em "Entrar com o código", na tela de entrar (print e1, 12/12/2026) */
export const guardarConvite = (c: string | null) => gravar(CHAVE, c);

/* na raiz: o link que abriu o app (ou chegou com ele aberto) */
export function useConviteDoLink() {
  const url = Linking.useLinkingURL();
  useEffect(() => {
    const c = conviteDoLink(url);
    if (c) gravar(CHAVE, c);
  }, [url]);
}
