/* As moedas do Plus (v170 no banco do app novo): a página Recompensas e Como ganhar moedas leem coin_state, que traz o saldo, o
   "a liberar", o mês, o andamento de cada regra, o extrato e o catálogo. O app nunca dá moedas: quem dá é a contagem de madrugada
   no banco. Trocar espera o banco (precisa do código do cupom ou do vale e do saldo novo) e usa a chave da operação contra repetir;
   escolher o objetivo vai pela fila. O exemplo (homya-moedas-exemplo no aparelho) existe para os prints e não toca no banco. */
import { useCallback, useEffect, useState } from 'react';

import { useDados } from './dados';
import { chamarFuncao, novoId } from './fila';
import { estadoDoExemplo, type EstadoDasMoedas } from './regras/moedas';
import { supabase } from './supabase';
import { ler } from '@/lib/guardado';

/* liga a linha Recompensas no Seu perfil (precisa da v170 no banco do app novo; até lá, a página só abre pelo endereço) */
export const MOEDAS_LIGADAS = false;

type Erro = { erro: string };
const msg = (e: unknown) => {
  const m = String((e as { message?: string } | null)?.message || '');
  return /internet|fetch|network/i.test(m) || !m ? 'Precisa de internet para trocar. Suas moedas continuam aqui.' : m;
};

export function useMoedas(): {
  estado: EstadoDasMoedas | null;
  carregando: boolean;
  falhou: boolean;
  reler: () => void;
  trocar: (item: string) => Promise<{ code: string | null } | Erro>;
  escolher: (item: string | null) => void;
} {
  const { casaId } = useDados();
  const [estado, setEstado] = useState<EstadoDasMoedas | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [exemplo, setExemplo] = useState<boolean | null>(null);
  const [vez, setVez] = useState(0);

  useEffect(() => {
    void ler<boolean>('homya-moedas-exemplo', false).then(setExemplo);
  }, []);

  useEffect(() => {
    if (exemplo === null) return;
    if (exemplo) {
      setEstado(estadoDoExemplo());
      setCarregando(false);
      return;
    }
    let vivo = true;
    setCarregando(true);
    Promise.resolve(supabase.rpc('coin_state')).then(
      r => {
        if (!vivo) return;
        setCarregando(false);
        if (r.error || !r.data) return setFalhou(true);
        setFalhou(false);
        setEstado(r.data as EstadoDasMoedas);
      },
      () => vivo && (setCarregando(false), setFalhou(true)),
    );
    return () => {
      vivo = false;
    };
  }, [exemplo, vez]);

  const reler = useCallback(() => setVez(v => v + 1), []);

  const trocar = useCallback(
    async (item: string): Promise<{ code: string | null } | Erro> => {
      if (exemplo) {
        const it = estado?.catalogo.find(i => i.id === item);
        if (!estado || !it) return { erro: 'Esse item não está mais no catálogo.' };
        if (estado.saldo < it.coins) return { erro: 'Faltam moedas para este item.' };
        setEstado({ ...estado, saldo: estado.saldo - it.coins });
        return { code: it.kind === 'cupom' || it.kind === 'vale' ? 'HOMYA-EXEMPLO' : null };
      }
      const r = await Promise.resolve(supabase.rpc('coin_redeem', { p_item: item, p_op: novoId() })).then(
        x => x,
        e => ({ data: null, error: e }),
      );
      if (r.error) return { erro: msg(r.error) };
      reler();
      return { code: (r.data as { code?: string | null } | null)?.code ?? null };
    },
    [exemplo, estado, reler],
  );

  const escolher = useCallback(
    (item: string | null) => {
      setEstado(e => (e ? { ...e, objetivo: item } : e));
      if (!exemplo) chamarFuncao('coin_set_goal', { p_item: item }, casaId);
    },
    [exemplo, casaId],
  );

  return { estado, carregando, falhou, reler, trocar, escolher };
}
