/* As gravações de Compras, como no PWA (addShop, toggleShop, savePrice, deleteShop e finalizePurchase em js/shop.js):
   a tela muda na hora e a gravação vai pela fila. Cada uma devolve o Desfazer. */
import { BOLSO_CASA, bolsoParaGravar } from './regras/dinheiro';
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados } from './dados';
import { useFinancas } from './perfil';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { mudarLimiteIda } from './mercado';
import { chaveProduto, lerQtd } from './regras/anotar';
import { comodosDe } from './regras/casa';
import { tipoDoGasto } from './regras/dinheiro';
import { comodoNoTexto, diasDeCompra, dietasJuntadas, gastoDaCompra, gastoDaCompraFeita, jaNaLista, linhasColadas, nomeDaLista, nomeDaNota, nomeDoFrequente, voltaDaLista, type Compra, type Frequente, type ItemCompra, type ItemLista, type OutroItem, chavesDoVisto, deProduto, type PrecoVisto } from './regras/compras';
import { supabase } from './supabase';

export function useCompras() {
  const { dados, eu, casaId, mudar } = useDados();
  const trocar = useCallback(
    (id: string, patch: Partial<ItemLista>) => mudar(d => ({ ...d, compras: d.compras.map(x => (x.id === id ? { ...x, ...patch } : x)) })),
    [mudar],
  );

  /* "Ovos 30", "2 kg de batata": o nome e a quantidade. O mesmo item já na lista não entra de novo (devolve o que já está) */
  const anotarItem = useCallback(
    (texto: string, qtdEscolhida?: string | null, o: { carrinho?: boolean } = {}): { ja?: ItemLista; desfazer?: () => void; titulo?: string; id?: string } => {
      if (!eu || !casaId) return {};
      const lido = lerQtd(texto);
      const titulo = nomeDoFrequente(lido.titulo, dados.frequentes).slice(0, 80);
      if (!titulo) return {};
      const ja = jaNaLista(titulo, dados.compras);
      if (ja) return { ja };
      const id = novoId(), quantity = (qtdEscolhida ?? lido.qtd) || (o.carrinho ? '1 un' : null);
      /* no mercado, "Adicionar item" põe direto no carrinho (o que não estava na lista) */
      const row = { household_id: casaId, title: titulo, quantity, added_by: eu, checked: !!o.carrinho, checked_at: o.carrinho ? new Date().toISOString() : null, price: null };
      mudar(d => ({ ...d, compras: [...d.compras, { id, ...row, created_at: new Date().toISOString() }] }));
      gravarLinha('shopping_items', { id }, { ins: row }, casaId);
      const f = dados.frequentes.find(x => x.title === titulo);
      if (f) gravarLinha('shopping_templates', { id: f.id }, { patch: { uses: (f.uses || 0) + 1 } }, casaId); // conta o uso, para "costuma acabar"
      return {
        titulo,
        id,
        desfazer: () => {
          mudar(d => ({ ...d, compras: d.compras.filter(x => x.id !== id) }));
          gravarLinha('shopping_items', { id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, dados.compras, dados.frequentes, mudar],
  );

  /* uma lista colada (a do WhatsApp, receber do PWA): um item por linha; o que já está na lista e o que veio riscado ficam
     de fora. Devolve null quando o texto não é uma lista (uma linha só), para o campo anotar como um item */
  const anotarColada = useCallback(
    (texto: string): { titulos: string[]; fora: number; desfazer: () => void } | null => {
      const linhas = /[\n;]/.test(texto) ? linhasColadas(texto) : [];
      if (linhas.length < 2) return null;
      const novos = linhas.filter(l => !l.feito).map(l => anotarItem(l.titulo, l.qtd)).filter(r => r.titulo);
      return { titulos: novos.map(r => r.titulo!), fora: linhas.length - novos.length, desfazer: () => novos.forEach(r => r.desfazer?.()) };
    },
    [anotarItem],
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

  /* o preço (e a quantidade, a marca e o nome) do item no carrinho; pôr preço também põe no carrinho */
  const precificar = useCallback(
    (i: ItemLista, preco: number | null, quantity?: string | null, mais: { brand?: string | null; title?: string } = {}) => {
      if (!casaId) return () => {};
      const antes = { price: i.price ?? null, quantity: i.quantity, checked: i.checked, checked_at: i.checked_at ?? null, brand: i.brand ?? null, title: i.title };
      const patch: Partial<ItemLista> = {
        price: preco,
        ...(quantity !== undefined ? { quantity } : {}),
        ...(mais.brand !== undefined ? { brand: mais.brand } : {}),
        ...(mais.title && mais.title !== i.title ? { title: mais.title } : {}),
        ...(i.checked ? {} : { checked: true, checked_at: new Date().toISOString() }),
      };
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
    (loja: string, dia = hojeStr(), bolso: string = BOLSO_CASA) => {
      if (!eu || !casaId) return null;
      const carrinho = dados.compras.filter(i => i.checked);
      if (!carrinho.length) return null;
      const pid = novoId(), store = loja.trim() || null;
      const itens: ItemCompra[] = carrinho.map(i => ({ id: novoId(), purchase_id: pid, title: i.title, quantity: i.quantity, price: i.price ?? null, brand: i.brand ?? null }));
      const comPreco = itens.filter(i => i.price != null);
      const ida: Compra = {
        id: pid, purchased_on: dia, store, total: Math.round(comPreco.reduce((s, i) => s + Number(i.price), 0) * 100) / 100,
        item_count: itens.length, priced_count: comPreco.length, created_by: eu, created_at: new Date().toISOString(), ...bolsoParaGravar(bolso),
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
      // o bolso (v172): a compra de outro bolso que não a Casa sai do mercado da casa; vai depois da compra, na mesma fila
      if (bolso !== BOLSO_CASA) gravarLinha('purchases', { id: pid }, { patch: bolsoParaGravar(bolso) }, casaId);
      mudarLimiteIda(null); // o limite só desta ida acaba com a compra
      return ida;
    },
    [eu, casaId, dados.compras, mudar],
  );

  /* Registrar compra (Gus 01/11): a compra que a pessoa já sabe quanto foi, sem passar pelo modo mercado. Item por item
     (o que veio da lista leva o sid e sai dela) ou só o total (a linha "Total da compra" leva o valor). A mesma
     finish_purchase do Finalizar, que aceita item fora da lista. O Desfazer exclui a compra e devolve a lista */
  const registrar = useCallback(
    (loja: string, dia: string, its: { sid?: string; title: string; quantity: string | null; price: number | null }[], bolso: string = BOLSO_CASA) => {
      if (!eu || !casaId || !its.length) return null;
      const pid = novoId(), store = loja.trim() || null;
      const itens: ItemCompra[] = its.map(i => ({ id: novoId(), purchase_id: pid, title: i.title.slice(0, 80), quantity: i.quantity, price: i.price, brand: null }));
      const comPreco = itens.filter(i => i.price != null);
      const ida: Compra = {
        id: pid, purchased_on: dia, store, total: Math.round(comPreco.reduce((s, i) => s + Number(i.price), 0) * 100) / 100,
        item_count: itens.length, priced_count: comPreco.length, created_by: eu, created_at: new Date().toISOString(), ...bolsoParaGravar(bolso),
      };
      const sids = new Set(its.map(i => i.sid).filter(Boolean) as string[]);
      const saiu = dados.compras.filter(i => sids.has(i.id));
      mudar(d => ({
        ...d, compras: d.compras.filter(i => !sids.has(i.id)),
        idas: [ida, ...d.idas].sort((a, b) => b.purchased_on.localeCompare(a.purchased_on)), itensIdas: [...itens, ...d.itensIdas],
      }));
      chamarFuncao(
        'finish_purchase',
        { p_date: dia, p_store: store, p_id: pid, p_items: its.map((i, k) => ({ sid: i.sid ?? null, pid: itens[k].id, title: itens[k].title, quantity: i.quantity, price: i.price, brand: null, added_by: eu })) },
        casaId,
      );
      if (bolso !== BOLSO_CASA) gravarLinha('purchases', { id: pid }, { patch: bolsoParaGravar(bolso) }, casaId);
      return {
        ida,
        desfazer: () => {
          mudar(d => ({ ...d, idas: d.idas.filter(c => c.id !== pid), itensIdas: d.itensIdas.filter(i => i.purchase_id !== pid), compras: [...d.compras, ...saiu] }));
          gravarLinha('purchases', { id: pid }, { del: true }, casaId);
          saiu.forEach(i => {
            const { id: _, created_at: __, ...resto } = i;
            gravarLinha('shopping_items', { id: i.id }, { ins: { ...resto, household_id: casaId } }, casaId);
          });
        },
      };
    },
    [eu, casaId, dados.compras, mudar],
  );

  /* Anotar preço visto (v168, Gus 01/11): o preço de um produto num mercado sem ter comprado ali. Uma linha por produto e
     mercado: anotar de novo troca. Não é gasto. O Desfazer devolve o que estava (ou apaga) */
  const anotarPreco = useCallback(
    (titulo: string, loja: string, preco: number, quantity: string | null) => {
      if (!eu || !casaId) return () => {};
      const store = loja.trim().slice(0, 40), title = titulo.trim().slice(0, 80);
      const { pkey, skey } = chavesDoVisto(title, store);
      const antes = dados.precosVistos.find(v => v.pkey === pkey && v.skey === skey) ?? null;
      const novo: PrecoVisto = { pkey, skey, title, store, price: preco, quantity, seen_on: hojeStr() };
      const por = (v: PrecoVisto | null) => mudar(d => ({ ...d, precosVistos: [...(v ? [v] : []), ...d.precosVistos.filter(x => !(x.pkey === pkey && x.skey === skey))] }));
      const gravar = (v: PrecoVisto) =>
        gravarLinha('store_prices', { household_id: casaId, pkey, skey }, { ins: { title: v.title, store: v.store, price: v.price, quantity: v.quantity, seen_on: v.seen_on, created_by: eu, updated_at: new Date().toISOString() }, up: 'household_id,pkey,skey' }, casaId);
      por(novo);
      gravar(novo);
      return () => {
        por(antes);
        if (antes) gravar(antes);
        else gravarLinha('store_prices', { household_id: casaId, pkey, skey }, { del: true }, casaId);
      };
    },
    [eu, casaId, dados.precosVistos, mudar],
  );

  /* repetir uma compra: o que dela não está na lista volta para a lista */
  const repetir = useCallback(
    (ida: Compra) => {
      if (!eu || !casaId) return 0;
      const novos = dados.itensIdas.filter(i => i.purchase_id === ida.id && deProduto(i) && !jaNaLista(i.title, dados.compras));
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
    (texto: string, lista: string, soEu?: boolean): { ja?: OutroItem; desfazer?: () => void; titulo?: string; lista?: string; comodo?: string | null } => {
      if (!eu || !casaId) return {};
      /* "espelho pro banheiro": o item e o cômodo */
      const achou = comodoNoTexto(texto, comodosDe(dados.casa));
      const title = achou.titulo.slice(0, 80), list = nomeDaLista(lista, dados.outros), room = achou.comodo;
      if (!title || !list) return {};
      const ja = dados.outros.find(o => o.list === list && !o.done && chaveProduto(o.title) === chaveProduto(title));
      if (ja) return { ja };
      /* a lista pronta "só minha" (a Pessoal) também deixa o item só da pessoa */
      const priv = soEu ?? (dados.outros.some(o => o.list === list && o.private) || dados.listasProntas.some(p => p.private && p.created_by === eu && chaveProduto(p.name) === chaveProduto(list)));
      const id = novoId();
      const row = { household_id: casaId, list, title, private: priv, price: null, link: null, done: false, done_at: null, created_by: eu, repeat_days: null, repeat_until: null, room };
      mudar(d => ({ ...d, outros: [...d.outros, { id, ...row, created_at: new Date().toISOString() }] }));
      gravarLinha('shop_others', { id }, { ins: row }, casaId);
      return {
        titulo: title,
        lista: list,
        comodo: room ? (comodosDe(dados.casa).find(r => r.id === room)?.n ?? null) : null,
        desfazer: () => {
          mudar(d => ({ ...d, outros: d.outros.filter(x => x.id !== id) }));
          gravarLinha('shop_others', { id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, dados.outros, dados.listasProntas, dados.casa, mudar],
  );
  /* comprado com preço: vira um gasto do dia a dia em Finanças (quem tem Finanças); desmarcar tira o gasto. Devolve o desfazer e o valor */
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const fin = useFinancas();
  const usaDinheiro = !dep && fin;
  const comprarOutro = useCallback(
    (o: OutroItem): { desfazer: () => void; gasto?: number; saiu?: number } => {
      if (!casaId || !eu) return { desfazer: () => {} };
      const antes = { done: o.done, done_at: o.done_at };
      const agora = new Date().toISOString();
      const patch = o.done ? { done: false, done_at: null } : { done: true, done_at: agora };
      trocarOutro(o.id, patch);
      gravarLinha('shop_others', { id: o.id }, { patch }, casaId);
      let volta = () => {}, gasto: number | undefined, saiu: number | undefined;
      const g = usaDinheiro && !o.done ? gastoDaCompra(o, hojeStr(), tipoDoGasto) : null;
      const x = usaDinheiro && o.done ? gastoDaCompraFeita(o, dados.gastos, eu, o.done_at ? hojeStr(new Date(o.done_at)) : null) : null;
      if (g) {
        const novo = { ...g, id: novoId(), user_id: eu, bill_id: null, created_at: agora };
        mudar(d => ({ ...d, gastos: [novo, ...d.gastos] }));
        gravarLinha('expenses', { id: novo.id }, { ins: { household_id: casaId, user_id: eu, ...g, bill_id: null } }, casaId);
        gasto = g.amount;
        volta = () => {
          mudar(d => ({ ...d, gastos: d.gastos.filter(e => e.id !== novo.id) }));
          gravarLinha('expenses', { id: novo.id }, { del: true }, casaId);
        };
      } else if (x) {
        mudar(d => ({ ...d, gastos: d.gastos.filter(e => e.id !== x.id) }));
        gravarLinha('expenses', { id: x.id }, { del: true }, casaId);
        saiu = Number(x.amount);
        volta = () => {
          mudar(d => ({ ...d, gastos: [x, ...d.gastos] }));
          const { id: _, created_at: __, ...row } = x;
          gravarLinha('expenses', { id: x.id }, { ins: { household_id: casaId, ...row } }, casaId);
        };
      }
      return {
        gasto,
        saiu,
        desfazer: () => {
          trocarOutro(o.id, antes);
          gravarLinha('shop_others', { id: o.id }, { patch: antes }, casaId);
          volta();
        },
      };
    },
    [casaId, eu, usaDinheiro, dados.gastos, trocarOutro, mudar],
  );
  const mudarOutro = useCallback(
    (o: OutroItem, patch: Partial<Pick<OutroItem, 'title' | 'price' | 'link' | 'repeat_days' | 'repeat_until' | 'private' | 'room'>>) => {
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
      /* e a lista pronta com esse nome, se é sua: sem isso, o rótulo e os itens novos ficariam no "Quem vê" antigo */
      const pronta = patch.private !== undefined && dados.listasProntas.find(l => l.name === o.list && l.created_by === eu && l.private !== patch.private);
      if (pronta && patch.private !== undefined) {
        const priv = patch.private;
        mudar(d => ({ ...d, listasProntas: d.listasProntas.map(l => (l.id === pronta.id ? { ...l, private: priv } : l)) }));
        gravarLinha('shop_lists', { id: pronta.id }, { patch: { private: priv } }, casaId);
      }
    },
    [casaId, eu, dados.outros, dados.listasProntas, trocarOutro, mudar],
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

  /* ---------- repetir na lista (saveRepeat do PWA): o prazo mora no frequente do produto (cria se não houver) ---------- */
  const repetirNaLista = useCallback(
    (titulo: string, dias: number | null) => {
      if (!eu || !casaId) return;
      const k = chaveProduto(titulo), f = dados.frequentes.find(x => chaveProduto(x.title) === k);
      const ultima = diasDeCompra(titulo, dados.itensIdas, dados.idas).at(-1);
      const v = voltaDaLista(dias, ultima, hojeStr());
      /* o prazo já passou: entra agora na lista (se ainda não estiver), com a quantidade da última compra */
      if (v.agora && !jaNaLista(titulo, dados.compras)) {
        const id = novoId(), q = [...dados.itensIdas].reverse().find(i => chaveProduto(i.title) === k)?.quantity ?? f?.quantity ?? null;
        const row = { household_id: casaId, title: f?.title ?? titulo, quantity: q, added_by: null, auto: true, checked: false, checked_at: null };
        mudar(d => ({ ...d, compras: [...d.compras, { id, ...row, price: null, created_at: new Date().toISOString() }] }));
        gravarLinha('shopping_items', { id }, { ins: row }, casaId);
      }
      const patch = { repeat_days: dias, repeat_next: v.proxima, ...(dias == null ? {} : { repeat_ask: true }) };
      if (f) {
        mudar(d => ({ ...d, frequentes: d.frequentes.map(x => (x.id === f.id ? { ...x, ...patch } : x)) }));
        gravarLinha('shopping_templates', { id: f.id }, { patch }, casaId);
      } else {
        const id = novoId(), row = { household_id: casaId, title: titulo, created_by: eu, ...patch };
        mudar(d => ({ ...d, frequentes: [...d.frequentes, { id, title: titulo, quantity: null, uses: 0, ...patch }] }));
        gravarLinha('shopping_templates', { id }, { ins: row }, casaId);
      }
    },
    [eu, casaId, dados.frequentes, dados.itensIdas, dados.idas, dados.compras, mudar],
  );

  /* "Agora não" na sugestão de repetir: não sugere de novo este produto (para a casa toda, repeat_ask no frequente) */
  const naoSugerirRepetir = useCallback(
    (titulo: string) => {
      if (!eu || !casaId) return () => {};
      const f = dados.frequentes.find(x => chaveProduto(x.title) === chaveProduto(titulo));
      if (f) {
        const antes = { repeat_ask: f.repeat_ask ?? null };
        mudar(d => ({ ...d, frequentes: d.frequentes.map(x => (x.id === f.id ? { ...x, repeat_ask: false } : x)) }));
        gravarLinha('shopping_templates', { id: f.id }, { patch: { repeat_ask: false } }, casaId);
        return () => {
          mudar(d => ({ ...d, frequentes: d.frequentes.map(x => (x.id === f.id ? { ...x, ...antes } : x)) }));
          gravarLinha('shopping_templates', { id: f.id }, { patch: antes }, casaId);
        };
      }
      const id = novoId(), row = { household_id: casaId, title: titulo, created_by: eu, repeat_ask: false };
      mudar(d => ({ ...d, frequentes: [...d.frequentes, { id, title: titulo, quantity: null, uses: 0, repeat_ask: false }] }));
      gravarLinha('shopping_templates', { id }, { ins: row }, casaId);
      return () => {
        mudar(d => ({ ...d, frequentes: d.frequentes.filter(x => x.id !== id) }));
        gravarLinha('shopping_templates', { id }, { del: true }, casaId);
      };
    },
    [eu, casaId, dados.frequentes, mudar],
  );

  /* juntar dois nomes do mesmo produto (mergeTitles do PWA): o nome menos usado vira o outro no histórico, na lista e nos
     frequentes, pela mesma função do banco (merge_item_titles); os preços passam a se comparar */
  const juntarNomes = useCallback(
    (de: string, para: string) => {
      if (!casaId) return;
      const k = chaveProduto(de), igual = (t: string) => chaveProduto(t) === k;
      const nomes = [...new Set([...dados.itensIdas, ...dados.compras, ...dados.frequentes].filter(r => igual(r.title)).map(r => r.title))];
      mudar(d => ({
        ...d,
        itensIdas: d.itensIdas.map(i => (igual(i.title) ? { ...i, title: para } : i)),
        compras: d.compras.map(i => (igual(i.title) ? { ...i, title: para } : i)),
        frequentes: d.frequentes.filter(f => !igual(f.title) || !d.frequentes.some(x => x.title === para)).map(f => (igual(f.title) ? { ...f, title: para } : f)),
      }));
      chamarFuncao('merge_item_titles', { p_from: nomes, p_to: para }, casaId);
      /* o código de barras guarda o nome: os que apontavam para o antigo passam para o que fica */
      const eans = Object.entries(dados.eans).filter(([, t]) => igual(t));
      if (eans.length) {
        mudar(d => ({ ...d, eans: { ...d.eans, ...Object.fromEntries(eans.map(([e]) => [e, para])) } }));
        eans.forEach(([ean]) => gravarLinha('shop_eans', { household_id: casaId, ean }, { ins: { title: para, updated_at: new Date().toISOString() }, up: 'household_id,ean' }, casaId));
      }
      /* a dieta liga o alimento ao produto pela chave: os alimentos dos nomes juntados apontam para o que fica (não perdem o preço).
         Só a sua: o banco só deixa mudar o hábito quem criou */
      const dietas = dietasJuntadas(dados.habitos.filter(h => h.created_by === eu), nomes.length ? nomes : [de], para);
      if (dietas.length) {
        mudar(d => ({ ...d, habitos: d.habitos.map(h => dietas.find(x => x.id === h.id) ? { ...h, cfg: dietas.find(x => x.id === h.id)!.cfg } : h) }));
        dietas.forEach(x => gravarLinha('goals', { id: x.id }, { patch: { cfg: x.cfg } }, casaId));
      }
    },
    [casaId, eu, dados.itensIdas, dados.compras, dados.frequentes, dados.eans, dados.habitos, mudar],
  );

  /* a seção do mercado de um produto: vale para a casa toda (o dicionário do app fica como padrão) */
  const escolherSecao = useCallback(
    (titulo: string, secao: string) => {
      const key = chaveProduto(titulo);
      if (!casaId || !key) return;
      mudar(d => ({ ...d, secoes: { ...d.secoes, [key]: secao } }));
      gravarLinha('shop_aisles', { household_id: casaId, key }, { ins: { aisle: secao, updated_at: new Date().toISOString() }, up: 'household_id,key' }, casaId);
    },
    [casaId, mudar],
  );

  /* ---------- Em casa: tem, acabando ou acabou; "Acabou" já põe na lista ---------- */
  const marcarEstoque = useCallback(
    (f: Frequente, nivel: number) => {
      if (!casaId) return { desfazer: () => {} };
      const antes = { stock: f.stock ?? null, stock_at: f.stock_at ?? null }, patch = { stock: nivel, stock_at: new Date().toISOString() };
      const troca = (p: Partial<Frequente>) => mudar(d => ({ ...d, frequentes: d.frequentes.map(x => (x.id === f.id ? { ...x, ...p } : x)) }));
      troca(patch);
      gravarLinha('shopping_templates', { id: f.id }, { patch }, casaId);
      const r = nivel === 0 && !jaNaLista(f.title, dados.compras) ? anotarItem(f.title, f.quantity) : null;
      return {
        naLista: !!r?.titulo,
        desfazer: () => {
          troca(antes);
          gravarLinha('shopping_templates', { id: f.id }, { patch: antes }, casaId);
          r?.desfazer?.();
        },
      };
    },
    [casaId, dados.compras, anotarItem, mudar],
  );
  /* tirar de Em casa (o frequente sai; o Histórico continua) */
  const tirarDeEmCasa = useCallback(
    (f: Frequente) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, frequentes: d.frequentes.filter(x => x.id !== f.id) }));
      gravarLinha('shopping_templates', { id: f.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, frequentes: [...d.frequentes, f] }));
        gravarLinha('shopping_templates', { id: f.id }, { ins: { household_id: casaId, title: f.title, quantity: f.quantity, uses: f.uses, repeat_days: f.repeat_days ?? null, repeat_next: f.repeat_next ?? null, stock: f.stock ?? null, stock_at: f.stock_at ?? null } }, casaId);
      };
    },
    [casaId, mudar],
  );

  return {
    anotarItem, anotarColada, alternar, precificar, mudarItem, excluir, finalizar, registrar, anotarPreco, repetir, anotarOutro, comprarOutro, mudarOutro, excluirOutro, lembrarEan, buscarEan,
    repetirNaLista, naoSugerirRepetir, juntarNomes, escolherSecao, marcarEstoque, tirarDeEmCasa,
  };
}
