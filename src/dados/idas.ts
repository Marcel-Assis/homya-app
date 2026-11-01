/* Corrigir uma compra do Histórico e registrar pela nota fiscal, como no PWA (js/shop-history.js e js/shop-compartilhar.js):
   o item se corrige pela função do banco (save_purchase_item, delete_purchase_item), que refaz o total; a data e o mercado
   são a própria linha (purchases); o desconto, set_purchase_discount. A tela muda na hora e o total se ajusta junto. */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados, type TudoDaCasa } from './dados';
import { chamarFuncao, gravarLinha, novoId, tirarDaFila } from './fila';
import { mudarLimiteIda } from './mercado';
import { ehTotal, idDaNota, lojaDaNota, nomeConhecido, nomeDaNota, qtdDaNota, type Compra, type ItemCompra, type LidaNota, type Nota, totalQueSobra } from './regras/compras';

/* o total = itens com valor menos o desconto (purchase_recount no banco) */
const recontar = (d: TudoDaCasa, pid: string): TudoDaCasa => {
  const its = d.itensIdas.filter(i => i.purchase_id === pid), com = its.filter(i => i.price != null);
  return {
    ...d,
    idas: d.idas.map(c =>
      c.id === pid
        ? { ...c, item_count: its.length, priced_count: com.length, total: Math.round((com.reduce((s, i) => s + Number(i.price), 0) - Number(c.discount || 0)) * 100) / 100 }
        : c,
    ),
  };
};
const ordenar = (cs: Compra[]) => [...cs].sort((a, b) => b.purchased_on.localeCompare(a.purchased_on) || String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));

export function useIdas() {
  const { dados, eu, casaId, mudar } = useDados();

  /* corrigir (ou incluir) um item: o mesmo id mantém o item; sem id, entra um novo */
  const salvarItem = useCallback(
    (ida: Compra, it: { id?: string; title: string; quantity: string | null; price: number | null; brand: string | null }) => {
      if (!casaId) return null;
      const id = it.id ?? novoId(), antes = dados.itensIdas.find(i => i.id === id) ?? null;
      const novo: ItemCompra = { ...(antes ?? {}), id, purchase_id: ida.id, title: it.title, quantity: it.quantity, price: it.price, brand: it.brand };
      mudar(d => recontar({ ...d, itensIdas: antes ? d.itensIdas.map(i => (i.id === id ? novo : i)) : [novo, ...d.itensIdas] }, ida.id));
      chamarFuncao('save_purchase_item', { p_purchase_id: ida.id, p_item_id: id, p_title: it.title, p_quantity: it.quantity, p_price: it.price, p_brand: it.brand }, casaId);
      /* a compra registrada pelo total: o preço posto num item sai da linha do total, e o que foi pago continua igual */
      const resto = totalQueSobra(dados.itensIdas, ida.id, id, it.price);
      const t = resto != null ? dados.itensIdas.find(i => i.purchase_id === ida.id && ehTotal(i.title)) : null;
      if (t && resto != null && resto !== Number(t.price)) {
        mudar(d => recontar({ ...d, itensIdas: d.itensIdas.map(i => (i.id === t.id ? { ...i, price: resto } : i)) }, ida.id));
        chamarFuncao('save_purchase_item', { p_purchase_id: ida.id, p_item_id: t.id, p_title: t.title, p_quantity: t.quantity, p_price: resto, p_brand: t.brand ?? null }, casaId);
      }
      return { id, novo: !antes };
    },
    [casaId, dados.itensIdas, mudar],
  );

  /* tirar da compra, com Desfazer: devolve o mesmo item (save_purchase_item com o mesmo id) */
  const tirarItem = useCallback(
    (it: ItemCompra) => {
      if (!casaId) return () => {};
      mudar(d => recontar({ ...d, itensIdas: d.itensIdas.filter(i => i.id !== it.id) }, it.purchase_id));
      chamarFuncao('delete_purchase_item', { p_item_id: it.id }, casaId);
      return () => {
        mudar(d => recontar({ ...d, itensIdas: [it, ...d.itensIdas] }, it.purchase_id));
        chamarFuncao(
          'save_purchase_item',
          { p_purchase_id: it.purchase_id, p_item_id: it.id, p_title: it.title, p_quantity: it.quantity, p_price: it.price, p_brand: it.brand ?? null },
          casaId,
        );
      };
    },
    [casaId, mudar],
  );

  /* a data e o mercado: a comparação de preços e o que saiu no mês passam a usar os novos */
  const mudarCompra = useCallback(
    (ida: Compra, patch: { purchased_on: string; store: string | null }) => {
      if (!casaId) return;
      mudar(d => ({ ...d, idas: ordenar(d.idas.map(c => (c.id === ida.id ? { ...c, ...patch } : c))) }));
      gravarLinha('purchases', { id: ida.id }, { patch }, casaId);
    },
    [casaId, mudar],
  );

  /* desconto depois de finalizar (cupom, cashback no caixa): o total vira itens menos o desconto */
  const mudarDesconto = useCallback(
    (ida: Compra, v: number) => {
      if (!casaId) return () => {};
      const antes = Number(ida.discount || 0);
      const por = (x: number) => {
        mudar(d => recontar({ ...d, idas: d.idas.map(c => (c.id === ida.id ? { ...c, discount: x } : c)) }, ida.id));
        chamarFuncao('set_purchase_discount', { p_purchase_id: ida.id, p_discount: x }, casaId);
      };
      por(v);
      return () => por(antes);
    },
    [casaId, mudar],
  );

  /* excluir a compra com Desfazer: some na hora; o Desfazer, enquanto não saiu daqui, tira da fila; depois, devolve a compra */
  const excluirCompra = useCallback(
    (ida: Compra) => {
      if (!casaId) return () => {};
      const its = dados.itensIdas.filter(i => i.purchase_id === ida.id);
      mudar(d => ({ ...d, idas: d.idas.filter(c => c.id !== ida.id), itensIdas: d.itensIdas.filter(i => i.purchase_id !== ida.id) }));
      gravarLinha('purchases', { id: ida.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, idas: ordenar([...d.idas, ida]), itensIdas: [...its, ...d.itensIdas] }));
        if (tirarDaFila(o => 't' in o && o.t === 'purchases' && o.m.id === ida.id && !!o.del)) return;
        chamarFuncao(
          'finish_purchase',
          {
            p_date: ida.purchased_on, p_store: ida.store, p_id: ida.id, p_cnpj: ida.cnpj ?? null,
            p_items: its.map(i => ({ pid: i.id, title: i.title, quantity: i.quantity, price: i.price, brand: i.brand ?? null, added_by: eu, code: i.code ?? null, ean: i.ean ?? null })),
          },
          casaId,
        );
        if (Number(ida.discount) > 0) chamarFuncao('set_purchase_discount', { p_purchase_id: ida.id, p_discount: Number(ida.discount) }, casaId);
      };
    },
    [casaId, eu, dados.itensIdas, mudar],
  );

  /* registrar pela nota fiscal: a compra só com os itens da nota (o nome que a casa já usa vale); o carrinho sai da lista */
  const registrarNota = useCallback(
    (nota: Nota, lida: LidaNota, lojaEscolhida?: string) => {
      if (!eu || !casaId) return null;
      const pid = idDaNota(casaId, lida.chave), ja = dados.idas.find(c => c.id === pid);
      if (ja) return { ida: ja, repetida: true, carrinho: 0, desfazer: undefined };
      const cnpj = lida.chave.slice(6, 20), conhecido = nomeConhecido(cnpj, dados.itensIdas, dados.idas);
      const itens: ItemCompra[] = nota.items.map(i => {
        const k = conhecido(i);
        return {
          id: novoId(), purchase_id: pid, title: k?.title || nomeDaNota(i.name), quantity: qtdDaNota(i), price: Math.round(Number(i.total) * 100) / 100,
          brand: k?.brand ?? null, code: i.code ? String(i.code).slice(0, 20) : null, ean: i.ean || null,
        };
      });
      const soma = itens.reduce((s, i) => s + Number(i.price), 0), desc = Math.min(Number(nota.discount) || 0, soma);
      const dia = nota.date && nota.date <= hojeStr() ? nota.date.slice(0, 10) : hojeStr();
      const ida: Compra = {
        id: pid, purchased_on: dia, store: lojaEscolhida?.trim() || lojaDaNota(nota.store) || null, total: Math.round((soma - desc) * 100) / 100,
        item_count: itens.length, priced_count: itens.length, created_by: eu, created_at: new Date().toISOString(), discount: desc, cnpj,
      };
      const carrinho = dados.compras.filter(i => i.checked);
      const fora = new Set(carrinho.map(i => i.id));
      mudar(d => ({ ...d, idas: ordenar([ida, ...d.idas]), itensIdas: [...itens, ...d.itensIdas], compras: d.compras.filter(i => !fora.has(i.id)) }));
      chamarFuncao(
        'finish_purchase',
        {
          p_date: dia, p_store: ida.store, p_id: pid, p_cnpj: cnpj,
          p_items: itens.map(i => ({ pid: i.id, title: i.title, quantity: i.quantity, price: i.price, brand: i.brand, added_by: eu, code: i.code, ean: i.ean })),
        },
        casaId,
      );
      if (desc > 0) chamarFuncao('set_purchase_discount', { p_purchase_id: pid, p_discount: desc }, casaId);
      carrinho.forEach(i => gravarLinha('shopping_items', { id: i.id }, { del: true }, casaId));
      mudarLimiteIda(null);
      return {
        ida, repetida: false, carrinho: carrinho.length,
        /* o carrinho volta (a compra fica: a nota é o registro) */
        desfazer: carrinho.length
          ? () => {
              mudar(d => ({ ...d, compras: [...d.compras, ...carrinho] }));
              carrinho.forEach(i => {
                const { id: _, created_at: __, ...resto } = i;
                gravarLinha('shopping_items', { id: i.id }, { ins: { ...resto, household_id: casaId } }, casaId);
              });
            }
          : undefined,
      };
    },
    [eu, casaId, dados.idas, dados.itensIdas, dados.compras, mudar],
  );

  return { salvarItem, tirarItem, mudarCompra, mudarDesconto, excluirCompra, registrarNota };
}
