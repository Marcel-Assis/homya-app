/* Os benefícios das moedas, para o admin (v171 no banco do app novo). Quem vê a página é quem está em app_admins (is_app_admin).
   Salvar e colar códigos esperam o banco, como a troca: o admin precisa ver quantos códigos entraram e quantos já existiam.
   O exemplo (homya-beneficios-exemplo no aparelho) existe para os prints e não toca no banco. */
import { useCallback, useEffect, useState } from 'react';

import { beneficiosDoExemplo, type Beneficio, type FormBeneficio } from './regras/beneficios';
import { useSessao } from './sessao';
import { solto, type Funcao } from './supabase';
import { ler } from '@/lib/guardado';

type Erro = { erro: string };
const msg = (e: unknown) => {
  const m = String((e as { message?: string } | null)?.message || '');
  return /internet|fetch|network/i.test(m) || !m ? 'Precisa de internet para salvar os benefícios.' : m;
};
const rpc = (fn: Funcao, args?: Record<string, unknown>) =>
  Promise.resolve(solto.rpc(fn, args)).then(
    r => r,
    e => ({ data: null, error: e }),
  );

let exemploLido: boolean | null = null;
const lerExemplo = () => (exemploLido !== null ? Promise.resolve(exemploLido) : ler<boolean>('homya-beneficios-exemplo', false).then(v => (exemploLido = v)));

/* é admin do app? (a linha Benefícios do Seu perfil) */
export function useAdminDoApp(): boolean {
  const { sessao } = useSessao();
  const [admin, setAdmin] = useState(false);
  const uid = sessao?.user?.id;
  useEffect(() => {
    let vivo = true;
    if (!uid) return setAdmin(false);
    void lerExemplo().then(ex => {
      if (ex) return vivo && setAdmin(true);
      void rpc('is_app_admin').then(r => vivo && setAdmin(r.data === true));
    });
    return () => {
      vivo = false;
    };
  }, [uid]);
  return admin;
}

export function useBeneficios(): {
  itens: Beneficio[] | null;
  falhou: boolean;
  reler: () => void;
  salvar: (f: FormBeneficio, id: string) => Promise<true | Erro>;
  colar: (id: string, codigos: string[]) => Promise<{ novos: number; repetidos: number } | Erro>;
} {
  const [itens, setItens] = useState<Beneficio[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [exemplo, setExemplo] = useState<boolean | null>(null);
  const [vez, setVez] = useState(0);

  useEffect(() => {
    void lerExemplo().then(setExemplo);
  }, []);

  useEffect(() => {
    if (exemplo === null) return;
    if (exemplo) return setItens(beneficiosDoExemplo());
    let vivo = true;
    void rpc('coin_admin_list').then(r => {
      if (!vivo) return;
      if (r.error || !Array.isArray(r.data)) return setFalhou(true);
      setFalhou(false);
      setItens(r.data as Beneficio[]);
    });
    return () => {
      vivo = false;
    };
  }, [exemplo, vez]);

  const reler = useCallback(() => setVez(v => v + 1), []);

  const salvar = useCallback(
    async (f: FormBeneficio, id: string): Promise<true | Erro> => {
      const coins = Number(f.coins.replace(/\D/g, ''));
      const estoque = f.estoque.trim() ? Number(f.estoque.trim()) : null;
      if (exemplo) {
        setItens(l => {
          const velho = (l ?? []).find(i => i.id === id);
          const novo: Beneficio = {
            ...(velho ?? { livres: 0, usados: 0, noMes: 0, sort: ((l ?? []).length + 1) * 10 }),
            id,
            name: f.name.trim(),
            kind: f.kind,
            coins,
            stock_month: estoque,
            active: f.active,
          };
          return velho ? (l ?? []).map(i => (i.id === id ? novo : i)) : [...(l ?? []), novo];
        });
        return true;
      }
      const r = await rpc('coin_admin_save', { p_id: id, p_name: f.name.trim(), p_kind: f.kind, p_coins: coins, p_stock: estoque, p_active: f.active });
      if (r.error) return { erro: msg(r.error) };
      reler();
      return true;
    },
    [exemplo, reler],
  );

  const colar = useCallback(
    async (id: string, codigos: string[]): Promise<{ novos: number; repetidos: number } | Erro> => {
      if (exemplo) {
        setItens(l => (l ?? []).map(i => (i.id === id ? { ...i, livres: i.livres + codigos.length } : i)));
        return { novos: codigos.length, repetidos: 0 };
      }
      const r = await rpc('coin_admin_codes', { p_item: id, p_codes: codigos });
      if (r.error) return { erro: msg(r.error) };
      reler();
      const d = (r.data ?? {}) as { novos?: number; repetidos?: number };
      return { novos: d.novos ?? 0, repetidos: d.repetidos ?? 0 };
    },
    [exemplo, reler],
  );

  return { itens, falhou, reler, salvar, colar };
}
