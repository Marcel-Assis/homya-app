/* Aceite de dados de saúde (LGPD art. 11; Gus 12/12/2026, P0 da avaliação, F-011, print s1, DEC-M-104, v220): antes de anotar
   o ciclo ou um remédio pela primeira vez, a janela JanelaAceiteSaude explica que são dados de saúde e pede o aceite.
   O aceite fica no banco com a data (set_aceite_saude, pela fila; o banco recusa criar ciclo, humor ou remédio sem ele; o humor saiu do app, DEC-M-200) e guardado
   neste aparelho para funcionar sem internet.
   Tirar o aceite (Ajustes › Sua conta) apaga os hábitos de ciclo e humor (o antigo, de antes da DEC-M-200) e os remédios da pessoa, no banco. */
import { useCallback, useEffect, useRef, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { chamarFuncao } from './fila';
import { supabase } from './supabase';

export type AssuntoSaude = 'ciclo' | 'remedios';
const chave = (u: string) => `homya-aceite-saude-${u}`;
let ouvir: ((p: { assunto: AssuntoSaude; responder: (ok: boolean) => void }) => void) | null = null;

async function quem() {
  const s = await supabase.auth.getSession().catch(() => null);
  return s?.data.session?.user.id ?? null;
}
/* o aceite: o do banco quando há internet (o aceite pode ter sido tirado em outro aparelho: achado do Codex no #457); sem internet,
   o guardado neste aparelho. O aceite feito aqui há pouco vale enquanto a fila não o leva ao banco (null: não deu para saber) */
const PENDENTE_MS = 10 * 60 * 1000;
export async function lerAceiteSaude(): Promise<boolean | null> {
  const u = await quem();
  if (!u) return null;
  const local = await ler<number | boolean>(chave(u), false);
  const { data, error } = await supabase.rpc('aceite_saude').then(
    r => r,
    () => ({ data: null, error: true }),
  );
  if (error) return local ? true : null;
  const ok = !!(data as { aceito?: boolean } | null)?.aceito;
  if (ok) await gravar(chave(u), Date.now());
  else if (typeof local === 'number' && Date.now() - local < PENDENTE_MS) return true;
  else if (local) await gravar(chave(u), false);
  return ok;
}

/** Antes de abrir o ciclo ou um remédio novo: true = pode seguir (já aceitou ou aceitou agora). */
export async function comAceiteSaude(assunto: AssuntoSaude): Promise<boolean> {
  if (await lerAceiteSaude()) return true;
  const o = ouvir;
  if (!o) return false;
  return new Promise(responder => o({ assunto, responder }));
}

export async function aceitarSaude() {
  const u = await quem();
  if (!u) return;
  await gravar(chave(u), Date.now());
  chamarFuncao('set_aceite_saude', { p_aceito: true }, null);
}
/* tirar o aceite: o banco apaga os dados de saúde; a leitura relê hábitos e tarefas (RPC_TABELAS) */
export async function tirarAceiteSaude() {
  const u = await quem();
  if (!u) return;
  await gravar(chave(u), false);
  chamarFuncao('set_aceite_saude', { p_aceito: false }, null);
}

export function usePedidoDeAceite() {
  const [pedido, setPedido] = useState<{ assunto: AssuntoSaude; responder: (ok: boolean) => void } | null>(null);
  useEffect(() => {
    ouvir = setPedido;
    return () => void (ouvir = null);
  }, []);
  const responder = useCallback(
    (ok: boolean) => {
      if (!pedido) return;
      if (ok) void aceitarSaude();
      pedido.responder(ok);
      setPedido(null);
    },
    [pedido],
  );
  return { pedido, responder };
}

/* Sua conta: mostra a linha "Dados de saúde" só para quem aceitou */
export function useAceiteSaude() {
  const [aceito, setAceito] = useState<boolean | null>(null);
  useEffect(() => void lerAceiteSaude().then(setAceito), []);
  const tirar = useCallback(async () => {
    await tirarAceiteSaude();
    setAceito(false);
  }, []);
  return { aceito, tirar };
}

/** Nas janelas de criar (ciclo, remédio novo): pergunta uma vez ao abrir. assunto null = não precisa. true = pode mostrar. */
export function useLiberadoSaude(assunto: AssuntoSaude | null, aoNegar: () => void) {
  const [liberado, setLiberado] = useState(assunto === null);
  const negar = useRef(aoNegar);
  negar.current = aoNegar;
  useEffect(() => {
    if (assunto === null) return setLiberado(true);
    setLiberado(false);
    let vivo = true;
    void comAceiteSaude(assunto).then(ok => {
      if (!vivo) return;
      if (ok) setLiberado(true);
      else negar.current();
    });
    return () => void (vivo = false);
  }, [assunto]);
  return liberado;
}
