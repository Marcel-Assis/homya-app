/* Avisos depois da 1ª coisa feita (Gus 12/12/2026, P0 da avaliação, print a1; retenção 21/12/2026, print A, DEC-M-205): quando a
   pessoa marca a primeira conta como paga ou conclui a primeira tarefa, a janela PedirAvisos mostra o aviso de verdade que ela vai
   receber e pede para ligar. Antes só vinha no 1º "pagou", e quase ninguém chegava lá (5 de 49 contas com avisos em 21/12). Uma vez
   por aparelho: depois dela, o aviso do alto do Hoje volta a valer (regras/avisos.ts, cedoParaPedir). */
import { useCallback, useEffect, useRef, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { chegada } from './regras/convite';

const CHAVE = 'homya-avisos-depois-do-pagou';
export type PedidoDoPagou = { titulo: string; valor: number | null; tipo?: 'conta' | 'tarefa' | 'chegou' };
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

/* alguém entrou na casa em que a pessoa estava sozinha (DEC-M-268): a hora em que o aviso passa a servir, mesmo que o pedido da
   1ª tarefa já tenha passado (ali ainda não havia quem avisar) */
const SO_EU = 'homya-casa-de-uma-pessoa';
export function useAlguemChegou(casaId: string | null, outros: number, conta: { titulo: string; valor: number | null } | null) {
  const exemplo = useRef(conta);
  useEffect(() => {
    exemplo.current = conta;
  });
  const tem = outros > 0;
  useEffect(() => {
    if (!casaId) return;
    /* espera a casa assentar: na troca de casa, os moradores da anterior ainda aparecem por um instante */
    const t = setTimeout(() => {
      void ler<Record<string, boolean>>(SO_EU, {}).then(x => {
        const r = chegada(!!x[casaId], tem);
        if (r.lembrar !== !!x[casaId]) void gravar(SO_EU, { ...x, [casaId]: r.lembrar });
        if (r.chegou) ouvir?.({ titulo: exemplo.current?.titulo ?? '', valor: exemplo.current?.valor ?? null, tipo: 'chegou' });
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [casaId, tem]);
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
