/* Avisos depois da 1ª coisa feita (Gus 12/12/2026, P0 da avaliação, print a1; retenção 21/12/2026, print A, DEC-M-205): quando a
   pessoa marca a primeira conta como paga ou conclui a primeira tarefa, a janela PedirAvisos mostra o aviso de verdade que ela vai
   receber e pede para ligar. Antes só vinha no 1º "pagou", e quase ninguém chegava lá (5 de 49 contas com avisos em 21/12). Uma vez
   por aparelho: depois dela, o aviso do alto do Hoje volta a valer (regras/avisos.ts, cedoParaPedir). */
import { useCallback, useEffect, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';

const CHAVE = 'homya-avisos-depois-do-pagou';
export type PedidoDoPagou = { titulo: string; valor: number | null; tipo?: 'conta' | 'tarefa' };
let ouvir: ((p: PedidoDoPagou) => void) | null = null;

export const avisosJaPedidos = () => ler<boolean>(CHAVE, false);
export const marcarAvisosPedidos = () => gravar(CHAVE, true);

/* chamado por quem marca a conta como paga (pagar do Hoje e pagarMes de Finanças) */
export function depoisDoPagou(titulo: string, valor: number | null) {
  if (!ouvir) return;
  const o = ouvir;
  void avisosJaPedidos().then(ja => !ja && o({ titulo, valor, tipo: 'conta' }));
}

/* chamado por quem conclui uma tarefa (concluir de dados.tsx): a 1ª tarefa feita também pede os avisos */
export function depoisDaTarefa(titulo: string) {
  if (!ouvir) return;
  const o = ouvir;
  /* depois da comemoração do check, para a janela não cobrir o retorno da tarefa feita */
  void avisosJaPedidos().then(ja => !ja && setTimeout(() => o({ titulo, valor: null, tipo: 'tarefa' }), 1200));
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
