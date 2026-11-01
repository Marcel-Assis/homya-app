/* Editar casa: o que a casa já liberou (house_unlocks e my_house_titles, lidos ao abrir a janela, como o loadUnlocks do PWA) e a
   gravação do emoji, do nome, do título, da borda e das ligas (households, pela fila, com Desfazer). */
import { useCallback, useEffect, useState } from 'react';

import { useLiberarTudo } from './chavesDoAdmin';
import { useDados } from './dados';
import { gravarLinha } from './fila';
import { mudancasDaCasa, type CasaEditada, type Liberados } from './regras/editarCasa';
import { supabase } from './supabase';

export function useLiberados(aberta: boolean): Liberados {
  const { dados, casaId } = useDados();
  const tudo = useLiberarTudo().ligado;
  const [x, setX] = useState<{ titulos: string[]; itens: string[] }>({ titulos: ['h0'], itens: [] });
  useEffect(() => {
    if (!aberta || !casaId) return;
    let vivo = true;
    /* cada leitura por si: sem uma delas, a outra ainda vale */
    const itens = Promise.resolve(supabase.from('house_unlocks').select('item').eq('household_id', casaId)).then(
      u => (u.error ? [] : ((u.data ?? []) as { item: string }[]).map(r => r.item)),
      () => [] as string[],
    );
    const titulos = Promise.resolve(supabase.rpc('my_house_titles')).then(
      t => (!t.error && Array.isArray(t.data) ? (t.data as string[]) : ['h0']),
      () => ['h0'],
    );
    Promise.all([itens, titulos]).then(([i, t]) => vivo && setX({ itens: i, titulos: t }));
    return () => {
      vivo = false;
    };
  }, [aberta, casaId]);
  const c = dados.casa;
  return { ...x, harmonia: c.harmonia, liga: c.liga, ligaMelhor: c.ligaMelhor, publica: c.ligaPublica, tudo };
}

const COL: Record<string, string> = { avatar: 'avatar', name: 'nome', house_title: 'titulo', frame: 'moldura', rank_public: 'ligaPublica' };
export function useSalvarCasa() {
  const { dados, casaId, mudar } = useDados();
  return useCallback(
    (f: CasaEditada): { erro: string | null; desfazer?: () => void } => {
      const c = dados.casa;
      const [p, erro] = mudancasDaCasa({ avatar: c.avatar, nome: c.nome, titulo: c.titulo, moldura: c.moldura, publica: c.ligaPublica }, f);
      if (erro || !p || !casaId) return { erro };
      if (!Object.keys(p).length) return { erro: null };
      const antes = Object.fromEntries(Object.keys(p).map(k => [k, (c as Record<string, unknown>)[COL[k]] ?? null]));
      const aplicar = (q: Record<string, unknown>) => {
        mudar(d => ({ ...d, casa: { ...d.casa, ...Object.fromEntries(Object.entries(q).map(([k, v]) => [COL[k], k === 'rank_public' ? v !== false : v])) } }));
        gravarLinha('households', { id: casaId }, { patch: q }, casaId);
      };
      aplicar(p);
      return { erro: null, desfazer: () => aplicar(antes) };
    },
    [dados.casa, casaId, mudar],
  );
}
