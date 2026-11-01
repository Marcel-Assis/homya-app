/* "Mostrar valores no widget" (Seu perfil › Ajustes › Widgets): a tela inicial fica à vista de quem pega o celular, então o widget
   Dinheiro esconde o valor até a pessoa ligar. Fica só neste aparelho, como o tema. */
import { useEffect, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';

const CHAVE = 'homya-widget-valores';
let atual = false;
const ouvintes = new Set<(v: boolean) => void>();
const pronto = ler<boolean>(CHAVE, false).then(v => {
  atual = v;
  ouvintes.forEach(f => f(v));
});

export function useValoresNoWidget() {
  const [v, setV] = useState(atual);
  useEffect(() => {
    ouvintes.add(setV);
    pronto.then(() => setV(atual));
    return () => {
      ouvintes.delete(setV);
    };
  }, []);
  const mudar = (novo: boolean) => {
    atual = novo;
    ouvintes.forEach(f => f(novo));
    gravar(CHAVE, novo);
  };
  return [v, mudar] as const;
}
