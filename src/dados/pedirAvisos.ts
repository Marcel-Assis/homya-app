/* Avisos depois do 1º "pagou" (Gus 12/12/2026, P0 da avaliação, print a1): quando a pessoa marca uma conta como paga pela primeira
   vez, a janela PedirAvisos explica o aviso que a casa recebe ("Gus pagou a luz") e pede para ligar. Uma vez por aparelho: depois
   dela, o aviso do alto do Hoje volta a valer (regras/avisos.ts, cedoParaPedir). */
import { useCallback, useEffect, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';

const CHAVE = 'homya-avisos-depois-do-pagou';
export type PedidoDoPagou = { titulo: string; valor: number | null };
let ouvir: ((p: PedidoDoPagou) => void) | null = null;

export const avisosJaPedidos = () => ler<boolean>(CHAVE, false);
export const marcarAvisosPedidos = () => gravar(CHAVE, true);

/* chamado por quem marca a conta como paga (pagar do Hoje e pagarMes de Finanças) */
export function depoisDoPagou(titulo: string, valor: number | null) {
  if (!ouvir) return;
  const o = ouvir;
  void avisosJaPedidos().then(ja => !ja && o({ titulo, valor }));
}

export function usePedirAvisos() {
  const [pedido, setPedido] = useState<PedidoDoPagou | null>(null);
  useEffect(() => {
    ouvir = setPedido;
    return () => void (ouvir = null);
  }, []);
  const fechar = useCallback(() => {
    void marcarAvisosPedidos();
    setPedido(null);
  }, []);
  return { pedido, fechar };
}
