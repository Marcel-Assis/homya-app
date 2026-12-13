/* Finanças completa (lote 1, Gus 12/12/2026): a renda em fontes e partes, o que caiu de uma fonte que varia, as dívidas com
   juros e o plano pessoal das dívidas (quanto dá por mês e a ordem). Toda gravação passa pela fila e devolve o Desfazer;
   tudo pode ser mudado depois (regra do Gus). As contas sem tela moram em regras/renda.ts e regras/dividas.ts. */
import { useCallback, useMemo } from 'react';

import { useGuardar } from '@/components/dinheiro/Guardar';
import { useDados } from './dados';
import { diasNoMes, hojeStr, mesChave, somarMeses } from '@/lib/datas';
import { carroDe, carroVence, historico, itensDo, logs, valorDoItem } from './regras/carro';
import { useDadosDinheiro } from './dinheiro';
import { aPagarDoMes, mesDinheiro, paga } from './regras/dinheiro';
import { vencimento } from './regras/hoje';
import { diaADia, diaQueAperta, type Movimento } from './regras/mesFlexivel';
import { gravarLinha, novoId } from './fila';
import { centavos } from './regras/partes';
import { diaDaParte, fontesDaRendaAntiga, lerFontes, rendaCerta, type Fonte } from './regras/renda';
import { cfgDaDivida, type Divida, type Ordem } from './regras/dividas';
import type { Extra, Gasto } from './regras/dinheiro';
import { diaDaParcela, lerParcela, nomeDaParcela } from './regras/parcelas';
import type { Objetivo } from './regras/guardar';

/* ---------- as fontes de renda ---------- */
export function useFontes() {
  const { dados, eu, casaId, mudar } = useDados();
  const minha = dados.rendas.find(r => r.user_id === eu) ?? null;
  const guardadas = useMemo(() => lerFontes(minha?.sources), [minha?.sources]);
  /* sem fontes guardadas, a renda de antes vira a fonte "Salário" (só na tela, até a pessoa salvar) */
  const fontes = useMemo(() => (guardadas.length || minha?.sources ? guardadas : fontesDaRendaAntiga(minha?.currency ? 0 : minha?.amount)), [guardadas, minha]);
  const implicitas = !guardadas.length && !minha?.sources && fontes.length > 0;
  const caiu = useMemo(() => dados.extras.filter(x => x.user_id === eu && x.source), [dados.extras, eu]);
  const casaVe = minha ? minha.shared : true;

  /* grava as fontes e o total certo do mês (incomes.amount); a renda em dólar ou euro passa a ser em reais */
  const salvarFontes = useCallback(
    (fs: Fonte[], shared = casaVe) => {
      if (!eu || !casaId) return () => {};
      const me = { household_id: casaId, user_id: eu },
        oc = 'household_id,user_id';
      const antiga = minha;
      /* o valor escrito para um mês na janela antiga venceria as fontes (rendaDoMes usa months[k] antes de amount): do mês atual em
         diante ele sai; os meses que já passaram ficam como estavam (o histórico não muda) */
      const agora = mesChave();
      const months = Object.fromEntries(Object.entries(antiga?.months ?? {}).filter(([m]) => m < agora));
      const amount = rendaCerta(fs);
      const r = { user_id: eu, amount, shared, currency: null, months, sources: fs };
      mudar(d => ({ ...d, rendas: [...d.rendas.filter(x => x.user_id !== eu), r] }));
      gravarLinha('incomes', me, { ins: { amount, shared, months, currency: null, sources: fs, updated_at: new Date().toISOString() }, up: oc }, casaId);
      return () => {
        mudar(d => ({ ...d, rendas: [...d.rendas.filter(x => x.user_id !== eu), ...(antiga ? [antiga] : [])] }));
        if (antiga)
          gravarLinha(
            'incomes',
            me,
            { ins: { amount: antiga.amount, shared: antiga.shared, months: antiga.months ?? {}, currency: antiga.currency ?? null, sources: antiga.sources ?? null, updated_at: new Date().toISOString() }, up: oc },
            casaId,
          );
        else gravarLinha('incomes', me, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar, minha, casaVe],
  );

  /* "Caiu R$ 650": a entrada do mês, ligada à fonte (aparece no extrato e conta no mês). Só a pessoa vê quando a renda é só dela */
  const anotarCaiu = useCallback(
    (f: Fonte, valor: number, k: string) => {
      if (!eu || !casaId || !(valor > 0)) return () => {};
      const nova: Extra = { id: novoId(), user_id: eu, title: f.nome.slice(0, 40), amount: centavos(valor), currency: null, month: k, recurring: false, private: !casaVe, source: f.id, created_at: new Date().toISOString() };
      mudar(d => ({ ...d, extras: [nova, ...d.extras] }));
      const { id: _, created_at: __, ...row } = nova;
      gravarLinha('income_extras', { id: nova.id }, { ins: { household_id: casaId, ...row } }, casaId);
      return () => {
        mudar(d => ({ ...d, extras: d.extras.filter(e => e.id !== nova.id) }));
        gravarLinha('income_extras', { id: nova.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar, casaVe],
  );

  return { minha, fontes, implicitas, caiu, casaVe, salvarFontes, anotarCaiu };
}

/* ---------- o plano pessoal das dívidas (money_coach, só da pessoa) ---------- */
export type DadosDoCoach = { porMes?: number; ordem?: Ordem; [k: string]: unknown };
export function useCoach() {
  const { dados, eu, casaId, mudar } = useDados();
  const coach = (dados.coach ?? {}) as DadosDoCoach;
  const mudarCoach = useCallback(
    (patch: Partial<DadosDoCoach>) => {
      if (!eu || !casaId) return () => {};
      const antes = dados.coach;
      const novo = { ...(antes ?? {}), ...patch };
      mudar(d => ({ ...d, coach: novo }));
      gravarLinha('money_coach', { household_id: casaId, user_id: eu }, { ins: { data: novo, updated_at: new Date().toISOString() }, up: 'household_id,user_id' }, casaId);
      return () => {
        mudar(d => ({ ...d, coach: antes }));
        gravarLinha('money_coach', { household_id: casaId, user_id: eu }, { ins: { data: antes ?? {}, updated_at: new Date().toISOString() }, up: 'household_id,user_id' }, casaId);
      };
    },
    [eu, casaId, mudar, dados.coach],
  );
  return { coach, mudarCoach };
}

/* ---------- as dívidas, com juros e mínima ---------- */
export type DividaComObjetivo = Divida & { g: Objetivo; alvo: number; tem: number; dia: number | null };
export function useDividas() {
  const { eu, casaId, mudar } = useDados();
  const { lista, prog } = useGuardar('tudo');
  /* as dívidas que você vê e ainda têm saldo (a de outra pessoa da casa só aparece se for da casa) */
  const dividas: DividaComObjetivo[] = lista
        .filter(g => g.kind === 'debt')
        .map(g => {
          const P = prog(g);
          const c = cfgDaDivida(g.cfg);
          return { id: g.id, nome: g.title, saldo: P.resta, juros: c.juros, minimo: c.minimo || P.conta?.amount || 0, dia: c.dia ?? P.conta?.due_day ?? null, g, alvo: P.alvo, tem: P.tem };
        })
        .filter(d => d.saldo > 0);
  const quitadas = lista.filter(g => g.kind === 'debt' && prog(g).resta <= 0 && prog(g).alvo > 0);

  /* criar ou mudar a dívida: o nome, quanto falta hoje, os juros, a mínima e o dia. Quanto falta muda o alvo (o que já foi pago fica) */
  const salvarDivida = useCallback(
    (f: { nome: string; falta: number; juros: number; minimo: number; dia: number | null; soEu?: boolean; cfg?: Record<string, unknown> }, antiga?: DividaComObjetivo | null) => {
      if (!eu || !casaId) return () => {};
      /* f.cfg: o resto do cfg que muda junto (o negociar limpa as propostas ao aceitar uma, lote 4) */
      const cfg = { ...(antiga?.g.cfg ?? {}), juros: f.juros || undefined, minimo: f.minimo || undefined, dia: f.dia || undefined, ...(f.cfg ?? {}) };
      if (antiga) {
        /* falta 0 = quitei: o alvo vira o que já foi pago; Quem vê muda quando a pessoa escolhe (lote 2) */
        const row = { title: f.nome, target: centavos(antiga.tem + f.falta), cfg, ...(f.soEu != null ? { private: f.soEu } : {}) };
        const volta = { title: antiga.g.title, target: antiga.g.target, cfg: antiga.g.cfg ?? null, private: antiga.g.private };
        mudar(d => ({ ...d, objetivos: d.objetivos.map(g => (g.id === antiga.id ? { ...g, ...row } : g)) }));
        gravarLinha('goals', { id: antiga.id }, { patch: row }, casaId);
        return () => {
          mudar(d => ({ ...d, objetivos: d.objetivos.map(g => (g.id === antiga.id ? antiga.g : g)) }));
          gravarLinha('goals', { id: antiga.id }, { patch: volta }, casaId);
        };
      }
      /* a dívida nasce "Só eu" (lote 2 da proposta aprovada: para a casa, aparece só como compromisso pessoal) */
      const g: Objetivo = {
        id: novoId(),
        title: f.nome,
        emoji: '💳',
        kind: 'debt',
        target: centavos(f.falta),
        due: null,
        private: f.soEu ?? true,
        contrib: 'me',
        contributors: [],
        bill_id: null,
        status: 'active',
        created_by: eu,
        created_at: new Date().toISOString(),
        cfg,
      };
      mudar(d => ({ ...d, objetivos: [...d.objetivos, g] }));
      const { id: _, created_at: __, ...ins } = g;
      gravarLinha('goals', { id: g.id }, { ins: { household_id: casaId, ...ins } }, casaId);
      return () => {
        mudar(d => ({ ...d, objetivos: d.objetivos.filter(x => x.id !== g.id) }));
        gravarLinha('goals', { id: g.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  /* parte da linha da dívida (o cfg das propostas do negociar; ao aceitar, também a conta ligada e o alvo, lote 4); volta com o Desfazer */
  const mudarLinha = useCallback(
    (d: DividaComObjetivo, patch: Partial<Pick<Objetivo, 'target' | 'bill_id' | 'cfg'>>) => {
      if (!casaId) return () => {};
      const volta = Object.fromEntries(Object.keys(patch).map(k => [k, (d.g as Record<string, unknown>)[k] ?? null]));
      mudar(x => ({ ...x, objetivos: x.objetivos.map(g => (g.id === d.id ? { ...g, ...patch } : g)) }));
      gravarLinha('goals', { id: d.id }, { patch }, casaId);
      return () => {
        mudar(x => ({ ...x, objetivos: x.objetivos.map(g => (g.id === d.id ? d.g : g)) }));
        gravarLinha('goals', { id: d.id }, { patch: volta }, casaId);
      };
    },
    [casaId, mudar],
  );
  const mudarCfg = useCallback((d: DividaComObjetivo, patch: Record<string, unknown>) => mudarLinha(d, { cfg: { ...(d.g.cfg ?? {}), ...patch } }), [mudarLinha]);
  return { dividas, quitadas, salvarDivida, mudarCfg, mudarLinha, prog };
}

/* ---------- as compras parceladas (lote 1b, Gus 12/12/2026 10:15Z) ----------
   Uma compra em n vezes vira n gastos, um por mês, com expenses.parcela = {g, i, n} (v217). Pago com o cartão, cada parcela
   cai na fatura do mês dela. Tudo pode ser mudado depois: cada parcela abre como qualquer gasto, e o grupo muda inteiro
   (nome, valor das que faltam) ou apaga as que faltam, sempre com o Desfazer. */
export type NovaParcelada = Pick<Gasto, 'title' | 'category' | 'day' | 'private'> & Partial<Pick<Gasto, 'pocket' | 'bill_id'>>;

export function useParcelas() {
  const { dados, eu, casaId, mudar } = useDados();

  const voltarLinhas = useCallback(
    (antes: Gasto[]) => {
      if (!casaId) return;
      const ids = new Set(antes.map(x => x.id));
      mudar(d => ({ ...d, gastos: [...antes, ...d.gastos.filter(x => !ids.has(x.id))] }));
      for (const x of antes) {
        const { id, title, amount, day, bill_id } = x;
        gravarLinha('expenses', { id }, { patch: { title, amount, day, bill_id: bill_id ?? null } }, casaId);
      }
    },
    [casaId, mudar],
  );

  /* anota as n parcelas de uma vez (valores[i] é a parcela i+1) */
  const anotarParcelado = useCallback(
    (base: NovaParcelada, valores: number[]) => {
      if (!eu || !casaId || valores.length < 2) return () => {};
      const g = novoId(),
        n = valores.length,
        agora = new Date().toISOString();
      const linhas: Gasto[] = valores.map((v, k) => ({
        bill_id: null,
        ...base,
        id: novoId(),
        user_id: eu,
        title: nomeDaParcela(base.title, k + 1, n),
        amount: centavos(v),
        day: diaDaParcela(base.day, k + 1),
        created_at: agora,
        parcela: { g, i: k + 1, n },
      }));
      mudar(d => ({ ...d, gastos: [...linhas, ...d.gastos] }));
      for (const x of linhas)
        gravarLinha(
          'expenses',
          { id: x.id },
          {
            ins: {
              household_id: casaId,
              user_id: eu,
              title: x.title,
              amount: x.amount,
              category: x.category,
              day: x.day,
              private: x.private,
              ...(x.pocket ? { pocket: x.pocket } : {}),
              bill_id: x.bill_id ?? null,
              parcela: x.parcela as { g: string; i: number; n: number },
            },
          },
          casaId,
        );
      return () => {
        const ids = new Set(linhas.map(x => x.id));
        mudar(d => ({ ...d, gastos: d.gastos.filter(x => !ids.has(x.id)) }));
        for (const x of linhas) gravarLinha('expenses', { id: x.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  /* as parcelas de um grupo do mês k em diante (só as suas) */
  const doGrupo = useCallback(
    (g: string, k: string) => dados.gastos.filter(x => x.user_id === eu && x.day >= k && lerParcela(x.parcela)?.g === g),
    [dados.gastos, eu],
  );

  /* muda o nome de todas e o valor das que faltam (do mês k em diante) */
  const mudarGrupo = useCallback(
    (g: string, k: string, o: { titulo: string; valor: number | null }) => {
      if (!casaId) return () => {};
      const antes = dados.gastos.filter(x => x.user_id === eu && lerParcela(x.parcela)?.g === g);
      const novos = antes.map(x => {
        const p = lerParcela(x.parcela)!;
        return { ...x, title: nomeDaParcela(o.titulo, p.i, p.n), amount: o.valor && x.day >= k ? centavos(o.valor) : x.amount };
      });
      const porId = new Map(novos.map(x => [x.id, x]));
      mudar(d => ({ ...d, gastos: d.gastos.map(x => porId.get(x.id) ?? x) }));
      for (const x of novos) gravarLinha('expenses', { id: x.id }, { patch: { title: x.title, amount: x.amount } }, casaId);
      return () => voltarLinhas(antes);
    },
    [casaId, dados.gastos, eu, mudar, voltarLinhas],
  );

  /* apaga as parcelas que faltam (do mês k em diante): a compra foi devolvida ou quitada antes */
  const apagarRestantes = useCallback(
    (g: string, k: string) => {
      if (!casaId) return () => {};
      const antes = doGrupo(g, k);
      const ids = new Set(antes.map(x => x.id));
      mudar(d => ({ ...d, gastos: d.gastos.filter(x => !ids.has(x.id)) }));
      for (const x of antes) gravarLinha('expenses', { id: x.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, gastos: [...antes, ...d.gastos] }));
        for (const x of antes) {
          const { id, created_at: _c, review: _r, split: _s, split_parts: _sp, parcela, ...row } = x;
          gravarLinha('expenses', { id }, { ins: { household_id: casaId, ...row, parcela: parcela as { g: string; i: number; n: number } } }, casaId);
        }
      };
    },
    [casaId, doGrupo, mudar],
  );

  return { anotarParcelado, mudarGrupo, apagarRestantes, doGrupo };
}

/* ---------- o calendário do dinheiro (lote 3, tela c3) ---------- */
/* as entradas (as partes das fontes de dia certo; a que cai quando cai não tem dia e fica fora) e as saídas (as contas do mês no
   vencimento: a paga pelo que pagou, a que falta pelo que falta; morando junto, as suas e a sua parte das da casa), o saldo do mês
   dia a dia e o dia que aperta. Usado pela página e pela linha "Calendário do dinheiro" de Finanças */
export function useCalendario() {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { fontes } = useFontes();
  const k = mesChave(),
    hoje = hojeStr();
  const varios = dados.membros.length > 1;
  return useMemo(() => {
    const movs: Movimento[] = [];
    for (const f of fontes) if (f.jeito !== 'cai') for (const p of f.partes) if (p.v > 0) movs.push({ dia: diaDaParte(f, p, k), nome: f.nome, v: p.v });
    /* o que falta (na dividida, só a sua parte que falta) e o que você já pagou (na dividida, as suas partes; senão, a conta paga
       por você): a parte dos outros moradores nunca entra */
    const M = mesDinheiro(d, k, eu ?? '', hoje, false, varios ? 'eu' : 'tudo');
    const saida = new Map<string, Movimento>();
    const somar = (c: { id: string; title: string; due_day: number }, v: number) => {
      if (!(v > 0)) return;
      const x = saida.get(c.id);
      if (x) x.v = centavos(x.v - v);
      else saida.set(c.id, { dia: vencimento(c as Parameters<typeof vencimento>[0], k), nome: c.title, v: -v });
    };
    for (const x of aPagarDoMes(d, M, eu ?? '', hoje)) somar(x.c, x.falta);
    const T = mesDinheiro(d, k, eu ?? '', hoje, false, 'tudo');
    T.lista.forEach((c, i) => {
      const P = T.partes[i], p = T.pgs[i];
      somar(c, P && P.soma ? P.por[eu ?? ''] || 0 : paga(p) && p!.paid_by === eu ? Number(p!.amount) : 0);
    });
    movs.push(...saida.values());
    /* o mercado e o carro também saem do seu dinheiro (Gus 13/12/2026): as compras do mercado que você fez, no dia delas; o carro
       que você pagou (abastecimento e manutenção) e a manutenção que vence no mês, que já conta em Falta pagar */
    const fim = somarMeses(k, 1);
    for (const p of d.idas) if (p.created_by === eu && p.purchased_on >= k && p.purchased_on < fim && Number(p.total) > 0) movs.push({ dia: p.purchased_on.slice(0, 10), nome: p.store || 'Mercado', v: -centavos(Number(p.total)) });
    const car = carroDe(d.carros);
    if (car && (!car.private || car.created_by === eu)) {
      for (const l of logs(car, d.abastecimentos)) if ((l.paid_by || l.created_by) === eu && l.on_day >= k && l.on_day < fim) movs.push({ dia: l.on_day.slice(0, 10), nome: l.fuel === 'k' ? 'Recarga' : 'Abastecimento', v: -centavos(Number(l.amount)) });
      for (const it of itensDo(car, d.itensCarro)) for (const h of historico(it)) if (h.by === eu && h.d >= k && h.d < fim && Number(h.v) > 0) movs.push({ dia: String(h.d).slice(0, 10), nome: it.title || car.name || 'Carro', v: -centavos(Number(h.v)) });
      for (const x of carroVence(d.carros, d.abastecimentos, d.itensCarro, k, hoje, () => true)) if (valorDoItem(x.it) > 0) movs.push({ dia: x.vence, nome: x.it.title, v: -centavos(valorDoItem(x.it)) });
    }
    const dias = diaADia(k, movs, diasNoMes(k));
    return { k, dias, aperta: diaQueAperta(dias), temEntrada: movs.some(m => m.v > 0) };
  }, [fontes, d, k, eu, hoje, varios]);
}
