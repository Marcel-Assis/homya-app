/* A ordem do jeito da pessoa (L7 do PWA): lida uma vez por cadastro (get_orders), guardada no aparelho para abrir sem internet,
   e gravada pela fila (set_order), por pessoa. As regras (ordenar, ordemNova, mover) moram em src/dados/regras/ordem.ts.
   Uso: const { ordenar, gravar } = useOrdem('bills'); a tela mostra ordenar(lista) e, no modo Ordenar, grava(ids). */
import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { ler, gravar as guardar } from '@/lib/guardado';
import { chamarFuncao } from './fila';
import { ordemNova, ordenar as ordenarPor, type ChaveOrdem, type Ordens } from './regras/ordem';
import { useSessao } from './sessao';
import { supabase } from './supabase';

let dono: string | null = null;
let ordens: Ordens = {};
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
const chave = (u: string) => `homya-ordem-${u}`;

async function carregar(u: string) {
  if (dono === u) return;
  dono = u;
  ordens = await ler<Ordens>(chave(u), {});
  avisar();
  try {
    const r = await supabase.rpc('get_orders');
    if (!r.error && r.data && dono === u) {
      ordens = r.data as Ordens;
      guardar(chave(u), ordens);
      avisar();
    }
  } catch {
    // sem internet: fica a cópia do aparelho
  }
}

export function useOrdem(k: ChaveOrdem) {
  const { sessao } = useSessao();
  const u = sessao?.user.id ?? null;
  useEffect(() => {
    if (u) carregar(u);
  }, [u]);
  const ordem = useSyncExternalStore(
    f => (ouvintes.add(f), () => void ouvintes.delete(f)),
    () => ordens[k],
  );
  const ordenar = useCallback(<T extends { id: string }>(xs: T[]) => ordenarPor(ordem, xs), [ordem]);
  /* ids: a lista à vista, na ordem nova; manter: os de fora que continuam na ordem (as contas de outro mês) */
  const gravar = useCallback(
    (ids: string[], manter?: (id: string) => boolean) => {
      if (!u) return;
      const nova = ordemNova(ids, ordens[k], manter);
      ordens = { ...ordens, [k]: nova };
      guardar(chave(u), ordens);
      avisar();
      chamarFuncao('set_order', { p_key: k, p_ids: nova }, null);
    },
    [u, k],
  );
  return { ordem, ordenar, gravar };
}
