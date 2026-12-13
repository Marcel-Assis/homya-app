/* Depois de assinar, abrir o presente ou restaurar (Gus 12/12/2026: "um retorno visual depois da compra pra garantir que ele faz
   parte do plus agora"; prints k1 e k2): a tela BemVindoPlus abre por cima de tudo. Antes, a janela do Plus só fechava com um
   aviso de 3 segundos, e a tela seguia no Grátis até o servidor gravar o plano. Quem compra chama abrirBemVindoPlus; a tela
   espera o plano chegar do servidor (a loja avisa o Homya pelo webhook revenuecat) e só então acende a Mya. */
import { useCallback, useEffect, useState } from 'react';

export type OrigemDoPlus = 'loja' | 'presente' | 'restaurar';
let ouvir: ((o: OrigemDoPlus) => void) | null = null;
let pendente: OrigemDoPlus | null = null;

export function abrirBemVindoPlus(o: OrigemDoPlus) {
  if (ouvir) ouvir(o);
  else pendente = o; // a tela ainda não montou (logo depois de entrar): abre quando montar
}

export function useBemVindoPlus() {
  const [origem, setOrigem] = useState<OrigemDoPlus | null>(null);
  useEffect(() => {
    ouvir = setOrigem;
    if (pendente) {
      setOrigem(pendente);
      pendente = null;
    }
    return () => void (ouvir = null);
  }, []);
  const fechar = useCallback(() => setOrigem(null), []);
  return { origem, fechar };
}

/* a loja confirmou, mas o servidor ainda não: quanto esperar, e de quanto em quanto reler */
export const ESPERA_DO_PLUS_MS = 60_000;
export const RELER_O_PLUS_MS = 2_500;
/* o plano que chegou é o desta compra? Da loja: a fonte é a loja (quem estava no presente já era Plus antes de pagar) */
export const chegouOPlus = (origem: OrigemDoPlus, fonte: string | null | undefined) =>
  !!fonte && (origem === 'presente' ? fonte === 'presente' : fonte === 'apple' || fonte === 'play');
