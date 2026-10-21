/* As gravações de Compras, como no PWA (addShop, toggleShop, savePrice, deleteShop e finalizePurchase em js/shop.js):
   a tela muda na hora e a gravação vai pela fila. Cada uma devolve o Desfazer. */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados } from './dados';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { chaveProduto, lerQtd } from './regras/anotar';
import { jaNaLista, nomeDaLista, nomeDaNota, nomeDoFrequente, type Compra, type ItemCompra, type ItemLista, type OutroItem } from './regras/compras';
import { supabase } from './supabase';

export function useCompras() {
  const { dados, eu, casaId, mudar } = useDados();
  const trocar = useCallback(
    (id: string, patch: Partial<ItemLista>) => mudar(d => ({ ...d, compras: d.compras.map(x => (x.id === id ? { ...x, ...patch } : x)) })),
    [mudar],
  );

  /* "Ovos 30", "2 kg de batata": o nome e a quantidade. O mesmo item já na lista não entra de novo (devolve o que já está) */
  const anotarItem = useCallback(
    (texto: string, qtdEscolhida?: string | null): { ja?: ItemLista; desfazer?: () => void; titulo?: string } => {
      if (!eu || !casaId) return {};
      const lido = lerQtd(texto);
      const titulo = nomeDoFrequente(lido.titulo, dados.frequentes).slice(0, 80);
      if (!titulo) return {};
      const ja = jaNaLista(titulo, dados.compras);
      if (ja) return { ja };
      const id = novoId(), quantity = (qtdEscolhida ?? lido.qtd) || null;
      const row = { household_id: casaId, title: titulo, quantity, added_by: eu, checked: false, checked_at: null, price: null };
      mudar(d => ({ ...d, compras: [...d.compras, { id, ...row, created_at: new Date().toISOString() }] }));
      gravarLinha('shopping_items', { id }, { ins: row }, casaId);
      const f = dados.frequentes.find(x => x.title === titulo);
      if (f) gravarLinha('shopping_templates', { id: f.id }, { patch: { uses: (f.uses || 0) + 1 } }, casaId); // conta o uso, para "costuma acabar"
      return {
        titulo,
        desfazer: () => {
          mudar(d => ({ ...d, compras: d.compras.filter(x => x.id !== id) }));
          gravarLinha('shopping_items', { id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, dados.compras, dados.frequentes, mudar],
  );

  /* mercado em um toque: o círculo põe no carrinho (sem quantidade, vale 1 un); de novo, volta para a lista */
  const alternar = useCallback(
    (i: ItemLista) => {
      if (!casaId) return () => {};
      const antes = { checked: i.checked, checked_at: i.checked_at ?? null, quantity: i.quantity };
      const patch = i.checked ? { checked: false, checked_at: null } : { checked: true, checked_at: new Date().toISOString(), ...(i.quantity ? {} : { quantity: '1 un' }) };
      trocar(i.id, patch);
      gravarLinha('shopping_items', { id: i.id }, { patch }, casaId);
      return () => {
        trocar(i.id, antes);
        gravarLinha('shopping_items', { id: i.id }, { patch: antes }, casaId);
      };
    },
    [casaId, trocar],
  );

  /* o preço (e a quantidade) do item no carrinho; pôr preço também põe no carrinho */
  const precificar = useCallback(
    (i: ItemLista, preco: number | null, quantity?: string | null) => {
      if (!casaId) return () => {};
      const antes = { price: i.price ?? null, quantity: i.quantity, checked: i.checked, checked_at: i.checked_at ?? null };
      const patch: Partial<ItemLista> = { price: preco, ...(quantity !== undefined ? { quantity } : {}), ...(i.checked ? {} : { checked: true, checked_at: new Date().toISOString() }) };
      trocar(i.id, patch);
      gravarLinha('shopping_items', { id: i.id }, { patch }, casaId);
      return () => {
        trocar(i.id, antes);
        gravarLinha('shopping_items', { id: i.id }, { patch: antes }, casaId);
      };
    },
    [casaId, trocar],
  );

  const mudarItem = useCallback(
    (i: ItemLista, patch: { title?: string; quantity?: string | null }) => {
      if (!casaId) return () => {};
      const antes = { title: i.title, quantity: i.quantity };
      trocar(i.id, patch);
      gravarLinha('shopping_items', { id: i.id }, { patch }, casaId);
      return () => {
        trocar(i.id, antes);
        gravarLinha('shopping_items', { id: i.id }, { patch: antes }, casaId);
      };
    },
    [casaId, trocar],
  );

  /* excluir com Desfazer: sai da lista na hora; o Desfazer devolve a mesma linha (com o mesmo id) */
  const excluir = useCallback(
    (i: ItemLista) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, compras: d.compras.filter(x => x.id !== i.id) }));
      gravarLinha('shopping_items', { id: i.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, compras: [...d.compras, i] }));
        const { id: _, created_at: __, ...resto } = i;
        gravarLinha('shopping_items', { id: i.id }, { ins: { ...resto, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* finalizar: a mesma função do banco que o PWA usa (finish_purchase), com o carrinho daquela hora e o código da compra;
     sem internet, a compra aparece no Histórico na hora e o banco registra quando der */
  const finalizar = useCallback(
    (loja: string, dia = hojeStr()) => {
      if (!eu || !casaId) return null;
      const carrinho = dados.compras.filter(i => i.checked);
      if (!carrinho.length) return null;
      const pid = novoId(), store = loja.trim() || null;
      const itens: ItemCompra[] = carrinho.map(i => ({ id: novoId(), purchase_id: pid, title: i.title, quantity: i.quantity, price: i.price ?? null, brand: i.brand ?? null }));
      const comPreco = itens.filter(i => i.price != null);
      const ida: Compra = {
        id: pid, purchased_on: dia, store, total: Math.round(comPreco.reduce((s, i) => s + Number(i.price), 0) * 100) / 100,
        item_count: itens.length, priced_count: comPreco.length, created_by: eu, created_at: new Date().toISOString(),
      };
      const fora = new Set(carrinho.map(i => i.id));
      mudar(d => ({ ...d, compras: d.compras.filter(i => !fora.has(i.id)), idas: [ida, ...d.idas], itensIdas: [...itens, ...d.itensIdas] }));
      chamarFuncao(
        'finish_purchase',
        {
          p_date: dia, p_store: store, p_id: pid,
          p_items: carrinho.map((i, k) => ({ sid: i.id, pid: itens[k].id, title: i.title, quantity: i.quantity, price: itens[k].price, brand: i.brand ?? null, added_by: i.added_by ?? null })),
        },
        casaId,
      );
      return ida;
    },
    [eu, casaId, dados.compras, mudar],
  );

  /* repetir uma compra: o que dela não está na lista volta para a lista */
  const repetir = useCallback(
    (ida: Compra) => {
      if (!eu || !casaId) return 0;
      const novos = dados.itensIdas.filter(i => i.purchase_id === ida.id && !jaNaLista(i.title, dados.compras));
      const rows = novos.map(i => ({ id: novoId(), title: i.title, quantity: i.quantity }));
      mudar(d => ({ ...d, compras: [...d.compras, ...rows.map(r => ({ ...r, checked: false, added_by: eu, created_at: new Date().toISOString() }))] }));
      rows.forEach(r => gravarLinha('shopping_items', { id: r.id }, { ins: { household_id: casaId, title: r.title, quantity: r.quantity, added_by: eu, checked: false } }, casaId));
      return rows.length;
    },
    [eu, casaId, dados.itensIdas, dados.compras, mudar],
  );

  /* ---------- outras listas: sem carrinho, cada item tem o "comprei" ---------- */
  const trocarOutro = useCallback(
    (id: string, patch: Partial<OutroItem>) => mudar(d => ({ ...d, outros: d.outros.map(x => (x.id === id ? { ...x, ...patch } : x)) })),
    [mudar],
  );
  /* o item novo segue o "Quem vê" da lista (a lista nova escolhe) */
  const anotarOutro = useCallback(
    (texto: string, lista: string, soEu?: boolean): { ja?: OutroItem; desfazer?: () => void; titulo?: string; lista?: string } => {
      if (!eu || !casaId) return {};
      const title = texto.replace(/\s+/g, ' ').trim().slice(0, 80), list = nomeDaLista(lista, dados.outros);
      if (!title || !list) return {};
      const ja = dados.outros.find(o => o.list === list && !o.done && chaveProduto(o.title) === chaveProduto(title));
      if (ja) return { ja };
      const priv = soEu ?? dados.outros.some(o => o.list === list && o.private);
      const id = novoId();
      const row = { household_id: casaId, list, title, private: priv, price: null, link: null, done: false, done_at: null, created_by: eu, repeat_days: null, repeat_until: null, room: null };
      mudar(d => ({ ...d, outros: [...d.outros, { id, ...row, created_at: new Date().toISOString() }] }));
      gravarLinha('shop_others', { id }, { ins: row }, casaId);
      return {
        titulo: title,
        lista: list,
        desfazer: () => {
          mudar(d => ({ ...d, outros: d.outros.filter(x => x.id !== id) }));
          gravarLinha('shop_others', { id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, dados.outros, mudar],
  );
  const comprarOutro = useCallback(
    (o: OutroItem) => {
      if (!casaId) return () => {};
      const antes = { done: o.done, done_at: o.done_at };
      const patch = o.done ? { done: false, done_at: null } : { done: true, done_at: new Date().toISOString() };
      trocarOutro(o.id, patch);
      gravarLinha('shop_others', { id: o.id }, { patch }, casaId);
      return () => {
        trocarOutro(o.id, antes);
        gravarLinha('shop_others', { id: o.id }, { patch: antes }, casaId);
      };
    },
    [casaId, trocarOutro],
  );
  const mudarOutro = useCallback(
    (o: OutroItem, patch: Partial<Pick<OutroItem, 'title' | 'price' | 'link' | 'repeat_days' | 'repeat_until' | 'private'>>) => {
      if (!casaId) return;
      trocarOutro(o.id, patch);
      gravarLinha('shop_others', { id: o.id }, { patch }, casaId);
      /* "Quem vê" vale para a lista toda (os itens dela que são seus) */
      if (patch.private !== undefined)
        dados.outros
          .filter(x => x.list === o.list && x.id !== o.id && x.created_by === eu && x.private !== patch.private)
          .forEach(x => {
            trocarOutro(x.id, { private: patch.private });
            gravarLinha('shop_others', { id: x.id }, { patch: { private: patch.private } }, casaId);
          });
    },
    [casaId, eu, dados.outros, trocarOutro],
  );
  const excluirOutro = useCallback(
    (o: OutroItem) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, outros: d.outros.filter(x => x.id !== o.id) }));
      gravarLinha('shop_others', { id: o.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, outros: [...d.outros, o] }));
        const { id: _, created_at: __, ...resto } = o;
        gravarLinha('shop_others', { id: o.id }, { ins: { ...resto, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* ---------- código de barras: o nome que a casa deu ao código vale para todos ---------- */
  const lembrarEan = useCallback(
    (ean: string, title: string) => {
      if (!casaId) return;
      mudar(d => ({ ...d, eans: { ...d.eans, [ean]: title } }));
      gravarLinha('shop_eans', { household_id: casaId, ean }, { ins: { title, updated_at: new Date().toISOString() }, up: 'household_id,ean' }, casaId);
    },
    [casaId, mudar],
  );
  /* ninguém da casa leu: o nome que saiu nas notas de outras casas (só com internet) */
  const buscarEan = useCallback(
    async (ean: string) => {
      try {
        const r = await supabase.rpc('ean_nome', { p_ean: ean });
        if (r.error || !r.data) return null;
        const t = nomeDaNota(String(r.data));
        lembrarEan(ean, t);
        return t;
      } catch {
        return null;
      }
    },
    [lembrarEan],
  );

  return { anotarItem, alternar, precificar, mudarItem, excluir, finalizar, repetir, anotarOutro, comprarOutro, mudarOutro, excluirOutro, lembrarEan, buscarEan };
}
