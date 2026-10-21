/* As gravações de Compras, como no PWA (addShop, toggleShop, savePrice, deleteShop e finalizePurchase em js/shop.js):
   a tela muda na hora e a gravação vai pela fila. Cada uma devolve o Desfazer. */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados } from './dados';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { lerQtd } from './regras/anotar';
import { jaNaLista, nomeDoFrequente, type Compra, type ItemCompra, type ItemLista } from './regras/compras';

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

  return { anotarItem, alternar, precificar, mudarItem, excluir, finalizar, repetir };
}
