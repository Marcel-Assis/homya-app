/* Os valores no widget (Seu perfil › Ajustes › Widgets): o widget mostra os valores das contas, como o app. Quem não quer que se vejam
   na tela inicial (ela fica à vista de quem pega o celular) liga "Esconder valores no widget". Fica só neste aparelho, como o tema.
   Até 08/12/2026 o padrão era esconder ("Mostrar valores no widget", desligado); o Gus pediu os valores à vista: a chave nova
   começa desligada para todo mundo, e a antiga fica sem uso. */
import { useEffect, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';

const CHAVE = 'homya-widget-esconder-valores';
let esconder = false;
const ouvintes = new Set<(v: boolean) => void>();
const pronto = ler<boolean>(CHAVE, false).then(v => {
  esconder = v;
  ouvintes.forEach(f => f(v));
});

/* [mostrar, mudar(mostrar)]: true = o widget mostra os valores (o padrão) */
export function useValoresNoWidget() {
  const [v, setV] = useState(esconder);
  useEffect(() => {
    ouvintes.add(setV);
    pronto.then(() => setV(esconder));
    return () => {
      ouvintes.delete(setV);
    };
  }, []);
  const mudar = (mostrar: boolean) => {
    esconder = !mostrar;
    ouvintes.forEach(f => f(esconder));
    gravar(CHAVE, esconder);
  };
  return [!v, mudar] as const;
}
