/* O que os formulários de Tarefa, Gasto e Conta fazem de diferente dentro da janela do + (DEC-M-257): contam o que já foi escrito, para
   o nome e o valor passarem de um tipo para o outro, e põem o cursor no primeiro campo. */
import { useEffect, useRef } from 'react';

import type { CampoRef } from '@/components/ui/Campo';

export type Escrito = { titulo?: string; valor?: string };
export type DentroDoAdicionar = {
  aoEscrever: (e: Escrito) => void;
  /* quanto esperar para abrir o teclado: ao abrir a janela, ela termina de subir antes; ao trocar de tipo, na hora */
  espera: number;
};

export function useNoAdicionar(dentro: DentroDoAdicionar | undefined, { titulo, valor }: Escrito) {
  const campo = useRef<CampoRef>(null);
  const espera = dentro?.espera,
    aoEscrever = dentro?.aoEscrever;
  useEffect(() => aoEscrever?.({ titulo, valor }), [aoEscrever, titulo, valor]);
  useEffect(() => {
    if (espera == null) return;
    const t = setTimeout(() => campo.current?.focus(), espera);
    return () => clearTimeout(t);
    // só ao montar: a espera é a de quando o formulário entrou
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return campo;
}
