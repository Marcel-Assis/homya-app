/* As gravações de Finanças: pagar o mês de uma conta (bill_payments), criar e mudar a conta (bills), encerrar ou excluir,
   anotar, mudar e excluir um gasto (expenses) e a renda (incomes, house_contribs). As mesmas linhas que o PWA grava
   (payBill, billSave, endBill, gastoSave e saveIncome em js/bills.js e js/gastos.js), a parte da conta dividida (bill_shares,
   payShare), o acerto entre moradores (settlements), a chave Pix (members.pix), o mercado no acerto (households.money_plan)
   o gasto do carro feito (car_items.hist) e Guardar e quitar (goals, goal_entries e a conta "Guardar: …", saveGoal_ em js/goals.js). Tudo pela fila: a tela muda na hora, e cada uma devolve o Desfazer. */
import { useCallback, useMemo } from 'react';

import { brl, hojeStr, mesChave } from '@/lib/datas';
import { useDados, type TudoDaCasa } from './dados';
import { gravarLinha, novoId } from './fila';
import type { ItemCarro, Vez } from './regras/carro';
import { guardarPorMes, type Lancamento, type Objetivo } from './regras/guardar';
import {
  centavos,
  dividasDaConta,
  guardarValorAntigo,
  novaRegra,
  pagamentoDe,
  paga,
  partesDaConta,
  partesPagas,
  valorDoMes,
  type DadosDinheiro,
  type Extra,
  type Gasto,
  type ParteConta,
} from './regras/dinheiro';
import { inicioDaConta, type Conta, type Pagamento } from './regras/hoje';
import { tipoDaConta, type Parte, type PlanoDinheiro } from './regras/plano';
import { depoisDoPagou } from './pedirAvisos';

/* os dados da casa com a cotação do dia, do jeito que as regras de Finanças leem */
export const paraDinheiro = (d: TudoDaCasa, cotacao: DadosDinheiro['cotacao']): DadosDinheiro => ({ ...d, cotacao, dividirMercado: !!d.planoDinheiro?.mk, previsaoMercado: !d.planoDinheiro?.sp });
export function useDadosDinheiro() {
  const { dados, cotacao } = useDados();
  return useMemo(() => paraDinheiro(dados, cotacao), [dados, cotacao]);
}

/* o banco aceita valores abaixo de 1 milhão nas contas (v18) e de 10 milhões nos gastos (v126) */
export const CONTA_MAX = 1000000;
export const GASTO_MAX = 10000000;

/* a janela da conta: "1" todo mês · "y" todo ano · "p" parcelado · "0" uma vez */
export type Repete = '1' | 'y' | 'p' | '0';
export const repeteDe = (c: Conta): Repete => (c.installments ? 'p' : c.recurring === false ? '0' : c.yearly ? 'y' : '1');
export type FormConta = {
  titulo: string;
  valor: number | null;
  varia: boolean;
  dia: number;
  repete: Repete;
  parcelas: number | null;
  /* o mês da primeira (ou da única) */
  mes: string;
  soEu: boolean;
  /* o bolso criado (Empresa…), só no "só eu"; sem o campo, fica como estava (v172) */
  bolso?: string | null;
  quemPaga: string | null;
  /* o tipo (Energia, Cartão…; na nova, sem escolha, vem do nome) e a parte do Plano só desta conta (sem ela, a do tipo) */
  tipo?: string | null;
  parte?: Parte | null;
  /* dólar ou euro (null = real; a que varia é sempre em reais), a chave Pix ou o boleto, a divisão entre moradores
     ({ mode, parts }; null = não divide) e quem mais recebe o lembrete (só com quem paga). Sem o campo, fica como estava */
  moeda?: string | null;
  codigo?: string | null;
  dividir?: Divisao | null;
  avisar?: string[] | null;
  /* o dia em que a fatura do cartão fecha (v215, IA-021; null = 7 dias antes do vencimento). Sem o campo, fica como estava */
  fecha?: number | null;
};
export type Divisao = { mode: 'eq' | 'val' | 'pct'; parts: { u: string; v: number | null }[] };

/* o objetivo de juntar dinheiro ou quitar dívida (o formulário) */
export type FormObjetivo = {
  titulo: string;
  tipo: 'save' | 'debt';
  alvo: number;
  prazo: string | null;
  soEu: boolean;
  /* juntar: criar a conta "Guardar: …" com quanto guardar por mês (null: o alvo dividido pelos meses do prazo) */
  criarConta: boolean;
  porMes: number | null;
  /* quitar: a conta que abate a dívida */
  conta: string | null;
};

/* moeda, Pix, divisão e lembrete (billSave): só entram na linha quando a janela mexeu neles ou a conta já tinha, para a conta
   comum gravar igual a antes. A que varia é sempre em reais; "Só eu" não divide nem avisa ninguém */
export function extrasDaConta(f: FormConta, antiga?: Conta | null) {
  const o: Record<string, unknown> = {};
  const varia = f.varia && f.repete !== 'p';
  if (f.moeda !== undefined || antiga?.currency) o.currency = varia ? null : f.moeda !== undefined ? f.moeda || null : (antiga?.currency ?? null);
  if (f.codigo !== undefined) o.pay_code = (f.codigo ?? '').trim().slice(0, 300) || null;
  if (f.dividir !== undefined || antiga?.split) o.split = f.soEu ? null : f.dividir !== undefined ? f.dividir : (antiga?.split ?? null);
  if (f.avisar !== undefined || antiga?.remind_also)
    o.remind_also = f.soEu || !(f.quemPaga ?? antiga?.assigned_to) ? null : f.avisar !== undefined ? (f.avisar?.length ? f.avisar : null) : (antiga?.remind_also ?? null);
  if (f.fecha !== undefined) o.close_day = f.fecha;
  return o;
}

export function useDinheiro() {
  const { eu, casaId, mudar, dados, cotacao } = useDados();
  const nome = useCallback((u: string) => (u === eu ? 'você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'alguém')), [eu, dados.membros]);

  /* pagar (ou só anotar o valor de) um mês: o lançamento do mês muda, ou entra um novo */
  const pagarMes = useCallback(
    /* quem: quem pagou e o dia (a janela de pagar); sem ele, fica o que estava, ou você e hoje */
    (c: Conta, k: string, valor: number, pago = true, quem?: { por?: string; dia?: string }) => {
      if (!eu || !casaId) return () => {};
      if (pago && (quem?.por ?? eu) === eu) depoisDoPagou(c.title, valor); // o 1º "pagou" pede os avisos (print a1)
      const antes = pagamentoDe(c, k, dados.pagamentos);
      const row = {
        bill_id: c.id,
        month: k,
        amount: valor,
        paid: pago,
        paid_by: pago ? (quem?.por ?? antes?.paid_by ?? eu) : null,
        paid_on: pago ? (quem?.dia ?? antes?.paid_on ?? hojeStr()) : null,
      };
      if (antes) {
        mudar(d => ({ ...d, pagamentos: d.pagamentos.map(p => (p.id === antes.id ? { ...p, ...row } : p)) }));
        gravarLinha('bill_payments', { id: antes.id }, { patch: row }, casaId);
        return () => {
          mudar(d => ({ ...d, pagamentos: d.pagamentos.map(p => (p.id === antes.id ? antes : p)) }));
          const { id: _, ...volta } = antes;
          gravarLinha('bill_payments', { id: antes.id }, { patch: volta }, casaId);
        };
      }
      const p: Pagamento = { id: novoId(), ...row };
      mudar(d => ({ ...d, pagamentos: [...d.pagamentos, p] }));
      gravarLinha('bill_payments', { id: p.id }, { ins: { household_id: casaId, ...row } }, casaId);
      return () => {
        mudar(d => ({ ...d, pagamentos: d.pagamentos.filter(x => x.id !== p.id) }));
        gravarLinha('bill_payments', { id: p.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar, dados.pagamentos],
  );

  /* deixar o mês sem pagar ("Deixar em outubro", Gus 04/11): a conta fica no mês dela como não paga e para de seguir como
     atrasada nos meses seguintes; deixar = false volta a lembrar. valor: o que o mês já mostrava (o lançamento precisa de um) */
  const deixarMes = useCallback(
    (c: Conta, k: string, valor: number, deixar = true) => {
      if (!eu || !casaId) return () => {};
      const antes = pagamentoDe(c, k, dados.pagamentos);
      if (antes) {
        if (antes.paid !== false) return () => {};
        mudar(d => ({ ...d, pagamentos: d.pagamentos.map(p => (p.id === antes.id ? { ...p, left_unpaid: deixar } : p)) }));
        gravarLinha('bill_payments', { id: antes.id }, { patch: { left_unpaid: deixar } }, casaId);
        return () => {
          mudar(d => ({ ...d, pagamentos: d.pagamentos.map(p => (p.id === antes.id ? antes : p)) }));
          gravarLinha('bill_payments', { id: antes.id }, { patch: { left_unpaid: !!antes.left_unpaid } }, casaId);
        };
      }
      if (!deixar) return () => {};
      const row = { bill_id: c.id, month: k, amount: Math.max(0, centavos(valor)), paid: false, paid_by: null, paid_on: null, left_unpaid: true };
      const p: Pagamento = { id: novoId(), ...row };
      mudar(d => ({ ...d, pagamentos: [...d.pagamentos, p] }));
      gravarLinha('bill_payments', { id: p.id }, { ins: { household_id: casaId, ...row } }, casaId);
      return () => {
        mudar(d => ({ ...d, pagamentos: d.pagamentos.filter(x => x.id !== p.id) }));
        gravarLinha('bill_payments', { id: p.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar, dados.pagamentos],
  );

  /* desfazer o pagamento de um mês (o círculo da conta paga) */
  const despagar = useCallback(
    (p: Pagamento) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, pagamentos: d.pagamentos.filter(x => x.id !== p.id) }));
      gravarLinha('bill_payments', { id: p.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, pagamentos: [...d.pagamentos, p] }));
        const { id: _, ...row } = p;
        gravarLinha('bill_payments', { id: p.id }, { ins: { household_id: casaId, ...row } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* a conta nova ou mudada (billSave). Mudar o valor fixo guarda o antigo nos meses de antes ainda sem pagamento */
  const salvarConta = useCallback(
    (f: FormConta, antiga?: Conta | null) => {
      if (!eu || !casaId) return { desfazer: () => {} };
      const row = {
        title: f.titulo,
        private: f.soEu,
        ...(f.bolso !== undefined ? { pocket: f.soEu && f.bolso ? f.bolso : null } : {}),
        amount: f.valor, // na que varia, o valor de costume (se a pessoa escreveu) fica como estimativa
        variable: f.repete === 'p' ? false : f.varia,
        due_day: f.dia,
        recurring: f.repete !== '0',
        month: f.repete === '0' ? f.mes : null,
        installments: f.repete === 'p' ? f.parcelas : null,
        start_month: f.repete === '0' ? null : f.mes,
        assigned_to: f.soEu ? null : f.quemPaga,
        category: f.tipo !== undefined ? f.tipo : antiga ? (antiga.category ?? null) : tipoDaConta(f.titulo),
        plan_group: f.parte !== undefined ? f.parte : (antiga?.plan_group ?? null),
        ...(f.repete === 'y' || antiga?.yearly ? { yearly: f.repete === 'y' } : {}),
        ...extrasDaConta(f, antiga),
      };
      if (antiga) {
        /* "Desde quando" sem mexer e a mesma repetição: o mês da conta fica como estava. Antes, a conta antiga sem start_month
           ganhava o mês aberto (ou a "uma vez" com start_month trocava de mês) e sumia da lista (Gus 10/12/2026, aluguel) */
        if (f.repete === repeteDe(antiga) && f.mes === inicioDaConta(antiga)) {
          row.month = antiga.month ?? null;
          row.start_month = antiga.start_month ?? null;
        }
        const hist =
          !antiga.variable && !row.variable && antiga.amount != null && row.amount != null && Number(antiga.amount) !== row.amount && !antiga.currency
            ? guardarValorAntigo(antiga, mesChave(), dados.pagamentos)
            : undefined;
        const patch = { ...row, ...(hist !== undefined ? { amount_hist: hist } : {}) };
        const volta = Object.fromEntries(Object.keys(patch).map(k => [k, (antiga as Record<string, unknown>)[k] ?? null]));
        mudar(d => ({ ...d, contas: d.contas.map(c => (c.id === antiga.id ? { ...c, ...patch } : c)) }));
        // F-027: se outro morador mudou a conta antes, a dele fica e aparece o aviso, com "Usar a minha"
        gravarLinha('bills', { id: antiga.id }, { patch, visto: (antiga as { updated_at?: string | null }).updated_at ?? null }, casaId);
        return {
          conta: { ...antiga, ...patch } as Conta,
          desfazer: () => {
            mudar(d => ({ ...d, contas: d.contas.map(c => (c.id === antiga.id ? antiga : c)) }));
            gravarLinha('bills', { id: antiga.id }, { patch: volta }, casaId);
          },
        };
      }
      const id = novoId(),
        agora = new Date().toISOString();
      const ins = { currency: null, ...row, active: true, created_by: eu };
      mudar(d => ({ ...d, contas: [...d.contas, { split: null, ...ins, yearly: f.repete === 'y', id, created_at: agora }] }));
      gravarLinha('bills', { id }, { ins: { household_id: casaId, ...ins } }, casaId);
      return {
        id,
        desfazer: () => {
          mudar(d => ({ ...d, contas: d.contas.filter(c => c.id !== id) }));
          gravarLinha('bills', { id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, mudar, dados.pagamentos],
  );

  /* mudou a repetição de uma conta que já tem pagamento (billNewRule): encerra a antiga e cria a nova a partir do primeiro mês
     sem pagamento dela, do mês aberto (K) em diante. Devolve o mês em que a regra nova começa (ou, na "Uma vez" já paga, null) */
  const mudarRepeticao = useCallback(
    (f: FormConta, antiga: Conta, K: string) => {
      if (!eu || !casaId) return { m: K, criou: false, id: null as string | null, desfazer: () => {} };
      const row = {
        title: f.titulo,
        private: f.soEu,
        ...(f.bolso !== undefined ? { pocket: f.soEu && f.bolso ? f.bolso : null } : {}),
        amount: f.valor, // na que varia, o valor de costume (se a pessoa escreveu) fica como estimativa
        variable: f.repete === 'p' ? false : f.varia,
        due_day: f.dia,
        recurring: f.repete !== '0',
        month: f.repete === '0' ? f.mes : null,
        installments: f.repete === 'p' ? f.parcelas : null,
        start_month: f.repete === '0' ? null : f.mes,
        assigned_to: f.soEu ? null : f.quemPaga,
        category: f.tipo !== undefined ? f.tipo : (antiga.category ?? null),
        plan_group: f.parte !== undefined ? f.parte : (antiga.plan_group ?? null),
        currency: antiga.currency ?? null,
        split: antiga.split ?? null,
        yearly: f.repete === 'y',
        ...extrasDaConta(f, antiga),
      };
      const { m, nova } = novaRegra(antiga, row, K, dados.pagamentos);
      const id = novoId(),
        agora = new Date().toISOString();
      mudar(d => ({ ...d, contas: [...d.contas.map(c => (c.id === antiga.id ? { ...c, active: false } : c)), ...(nova ? [{ ...nova, id, active: true, created_by: eu, created_at: agora }] : [])] }));
      gravarLinha('bills', { id: antiga.id }, { patch: { active: false } }, casaId);
      if (nova) gravarLinha('bills', { id }, { ins: { household_id: casaId, ...nova, active: true, created_by: eu } }, casaId);
      return {
        m,
        criou: !!nova,
        /* o id da conta nova (o negociar religa a dívida a ela, lote 4) */
        id: nova ? id : null,
        desfazer: () => {
          mudar(d => ({ ...d, contas: d.contas.filter(c => c.id !== id).map(c => (c.id === antiga.id ? { ...c, active: true } : c)) }));
          if (nova) gravarLinha('bills', { id }, { del: true }, casaId);
          gravarLinha('bills', { id: antiga.id }, { patch: { active: true } }, casaId);
        },
      };
    },
    [eu, casaId, mudar, dados.pagamentos],
  );

  /* sem nenhum pagamento, a conta sai de vez; com pagamento, encerra (some dos próximos meses, o histórico fica) */
  const tirarConta = useCallback(
    (c: Conta) => {
      if (!casaId) return { encerrou: false, desfazer: () => {} };
      const usada = dados.pagamentos.some(p => p.bill_id === c.id);
      if (usada) {
        mudar(d => ({ ...d, contas: d.contas.map(x => (x.id === c.id ? { ...x, active: false } : x)) }));
        gravarLinha('bills', { id: c.id }, { patch: { active: false } }, casaId);
        return {
          encerrou: true,
          desfazer: () => {
            mudar(d => ({ ...d, contas: d.contas.map(x => (x.id === c.id ? { ...x, active: true } : x)) }));
            gravarLinha('bills', { id: c.id }, { patch: { active: true } }, casaId);
          },
        };
      }
      mudar(d => ({ ...d, contas: d.contas.filter(x => x.id !== c.id) }));
      gravarLinha('bills', { id: c.id }, { del: true }, casaId);
      return {
        encerrou: false,
        desfazer: () => {
          mudar(d => ({ ...d, contas: [...d.contas, c] }));
          const { id: _, split, amount_hist, ...row } = c;
          gravarLinha('bills', { id: c.id }, { ins: { household_id: casaId, ...row, split, amount_hist } }, casaId);
        },
      };
    },
    [casaId, mudar, dados.pagamentos],
  );

  /* gasto do dia a dia: quem anota é quem pagou */
  const anotarGasto = useCallback(
    /* bill_id: pago com o cartão (soma na fatura); split_parts: a conta dividida (bar, pizza) */
    (g: Pick<Gasto, 'title' | 'amount' | 'category' | 'day' | 'private'> & Partial<Pick<Gasto, 'pocket' | 'bill_id' | 'split' | 'split_parts'>>) => {
      if (!eu || !casaId) return () => {};
      const x: Gasto = { bill_id: null, ...g, id: novoId(), user_id: eu, created_at: new Date().toISOString() };
      mudar(d => ({ ...d, gastos: [x, ...d.gastos] }));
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
            ...(x.split_parts ? { split: !!x.split, split_parts: x.split_parts } : {}),
          },
        },
        casaId,
      );
      return () => {
        mudar(d => ({ ...d, gastos: d.gastos.filter(e => e.id !== x.id) }));
        gravarLinha('expenses', { id: x.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const mudarGasto = useCallback(
    (g: Gasto, patch: Partial<Pick<Gasto, 'title' | 'amount' | 'category' | 'day' | 'private' | 'pocket' | 'bill_id' | 'split' | 'split_parts'>>) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, gastos: d.gastos.map(e => (e.id === g.id ? { ...e, ...patch } : e)) }));
      gravarLinha('expenses', { id: g.id }, { patch }, casaId);
      const volta = Object.fromEntries(Object.keys(patch).map(k => [k, (g as Record<string, unknown>)[k] ?? null]));
      return () => {
        mudar(d => ({ ...d, gastos: d.gastos.map(e => (e.id === g.id ? g : e)) }));
        gravarLinha('expenses', { id: g.id }, { patch: volta }, casaId);
      };
    },
    [casaId, mudar],
  );
  const excluirGasto = useCallback(
    (g: Gasto) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, gastos: d.gastos.filter(e => e.id !== g.id) }));
      gravarLinha('expenses', { id: g.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, gastos: [g, ...d.gastos] }));
        const { id: _, ...row } = g;
        gravarLinha('expenses', { id: g.id }, { ins: { household_id: casaId, ...row } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* a sua renda por mês, se a casa vê, e (só com a renda "só eu") quanto você põe na casa; sem valor, sai */
  /* quanto você põe na casa por mês (house_contribs; DEC-M-231): null tira o valor. Devolve o Desfazer */
  const salvarAporte = useCallback(
    (valor: number | null) => {
      if (!eu || !casaId) return () => {};
      const me = { household_id: casaId, user_id: eu },
        oc = 'household_id,user_id';
      const antes = dados.aportes.find(a => a.user_id === eu);
      const por = (v: number | null) => {
        mudar(d => ({ ...d, aportes: [...d.aportes.filter(a => a.user_id !== eu), ...(v != null ? [{ user_id: eu, amount: v }] : [])] }));
        if (v != null) gravarLinha('house_contribs', me, { ins: { amount: v, updated_at: new Date().toISOString() }, up: oc }, casaId);
        else gravarLinha('house_contribs', me, { del: true }, casaId);
      };
      // 0 tira o valor, como o mudar_quanto_ponho da Mya: o banco só aceita amount > 0
      por(valor != null && valor > 0 ? centavos(valor) : null);
      return () => por(antes ? Number(antes.amount) : null);
    },
    [eu, casaId, dados.aportes, mudar],
  );
  const salvarRenda = useCallback(
    /* moeda: null = real (US$ e € entram em reais pela cotação do dia); doMes: o valor só do mês aberto (v122), null volta à renda por mês */
    (valor: number | null, casaVe: boolean, naCasa: number | null, moeda: string | null = null, doMes?: { k: string; v: number | null }) => {
      if (!eu || !casaId) return () => {};
      const me = { household_id: casaId, user_id: eu },
        oc = 'household_id,user_id',
        agora = new Date().toISOString();
      const antiga = dados.rendas.find(r => r.user_id === eu),
        aporte0 = dados.aportes.find(a => a.user_id === eu);
      // o Desfazer: a renda, as rendas por mês, a moeda e o que põe na casa voltam como eram
      const desfazer = () => {
        mudar(d => ({ ...d, rendas: [...d.rendas.filter(x => x.user_id !== eu), ...(antiga ? [antiga] : [])], aportes: [...d.aportes.filter(a => a.user_id !== eu), ...(aporte0 ? [aporte0] : [])] }));
        if (antiga) gravarLinha('incomes', me, { ins: { amount: antiga.amount, shared: antiga.shared, months: antiga.months ?? {}, currency: antiga.currency ?? null, updated_at: new Date().toISOString(), ...(antiga.sources ? { sources: antiga.sources } : {}) }, up: oc }, casaId);
        else gravarLinha('incomes', me, { del: true }, casaId);
        if (aporte0) gravarLinha('house_contribs', me, { ins: { amount: aporte0.amount, updated_at: new Date().toISOString() }, up: oc }, casaId);
        else gravarLinha('house_contribs', me, { del: true }, casaId);
      };
      if (valor == null) {
        mudar(d => ({ ...d, rendas: d.rendas.filter(r => r.user_id !== eu), aportes: d.aportes.filter(a => a.user_id !== eu) }));
        gravarLinha('incomes', me, { del: true }, casaId);
        gravarLinha('house_contribs', me, { del: true }, casaId);
        return desfazer;
      }
      const months = { ...(antiga?.months ?? {}) };
      if (doMes) {
        if (doMes.v == null || doMes.v === valor) delete months[doMes.k];
        else months[doMes.k] = doMes.v;
      }
      /* com as fontes de renda (Sua renda, v217): escrever outro total aqui (a janela antiga, o Montar o mês) vale mais que as fontes,
         que saem; só mudar quem vê ou o que põe na casa mantém as fontes */
      const tiraFontes = !!antiga?.sources && valor !== antiga.amount;
      const r = { user_id: eu, amount: valor, shared: casaVe, currency: moeda, months, ...(antiga?.sources && !tiraFontes ? { sources: antiga.sources } : {}) };
      mudar(d => ({ ...d, rendas: [...d.rendas.filter(x => x.user_id !== eu), r] }));
      gravarLinha('incomes', me, { ins: { amount: valor, shared: casaVe, months, currency: moeda, updated_at: agora, ...(tiraFontes ? { sources: null } : {}) }, up: oc }, casaId);
      const aporte = !casaVe && naCasa ? naCasa : null;
      mudar(d => ({ ...d, aportes: [...d.aportes.filter(a => a.user_id !== eu), ...(aporte ? [{ user_id: eu, amount: aporte }] : [])] }));
      if (aporte) gravarLinha('house_contribs', me, { ins: { amount: aporte, updated_at: agora }, up: oc }, casaId);
      else if (dados.aportes.some(a => a.user_id === eu)) gravarLinha('house_contribs', me, { del: true }, casaId);
      return desfazer;
    },
    [eu, casaId, mudar, dados.rendas, dados.aportes],
  );

  /* a entrada extra (freela, venda, presente): só neste mês ou todo mês, além da renda (xsave e xdel do PWA). A nova entra no mês aberto */
  const salvarExtra = useCallback(
    (x: Pick<Extra, 'title' | 'amount' | 'currency' | 'recurring' | 'private'> & Partial<Pick<Extra, 'pocket'>>, k: string, antiga?: Extra | null) => {
      if (!eu || !casaId) return () => {};
      if (antiga) {
        mudar(d => ({ ...d, extras: d.extras.map(e => (e.id === antiga.id ? { ...e, ...x } : e)) }));
        gravarLinha('income_extras', { id: antiga.id }, { patch: x }, casaId);
        const { title, amount, currency, recurring, private: priv, pocket } = antiga;
        return () => {
          mudar(d => ({ ...d, extras: d.extras.map(e => (e.id === antiga.id ? antiga : e)) }));
          gravarLinha('income_extras', { id: antiga.id }, { patch: { title, amount, currency, recurring, private: priv, ...('pocket' in x ? { pocket: pocket ?? null } : {}) } }, casaId);
        };
      }
      const nova: Extra = { ...x, id: novoId(), user_id: eu, month: k, created_at: new Date().toISOString() };
      mudar(d => ({ ...d, extras: [nova, ...d.extras] }));
      gravarLinha('income_extras', { id: nova.id }, { ins: { household_id: casaId, user_id: eu, month: k, ...x } }, casaId);
      return () => {
        mudar(d => ({ ...d, extras: d.extras.filter(e => e.id !== nova.id) }));
        gravarLinha('income_extras', { id: nova.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const excluirExtra = useCallback(
    (x: Extra) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, extras: d.extras.filter(e => e.id !== x.id) }));
      gravarLinha('income_extras', { id: x.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, extras: [x, ...d.extras] }));
        const { id: _, ...row } = x;
        gravarLinha('income_extras', { id: x.id }, { ins: { household_id: casaId, ...row } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* o Plano (households.money_plan, para a casa toda): grava o novo e devolve o Desfazer, que volta ao de antes */
  const gravarPlano = useCallback(
    (novo: PlanoDinheiro | null) => {
      if (!casaId) return () => {};
      const antes = dados.planoDinheiro;
      const por = (v: PlanoDinheiro | null) => {
        mudar(d => ({ ...d, planoDinheiro: v }));
        gravarLinha('households', { id: casaId }, { patch: { money_plan: v } }, casaId);
      };
      por(novo);
      return () => por(antes);
    },
    [casaId, mudar, dados.planoDinheiro],
  );
  /* "Usar R$ X como verba do mercado no mês" (planoverba): a verba de Compras passa a ser por mês */
  const usarComoVerba = useCallback(
    (v: number) => {
      if (!casaId) return () => {};
      const antes = { market_budget: dados.mercado.valor, market_budget_period: dados.mercado.periodo };
      const por = (x: { market_budget: number | null; market_budget_period: string | null }) => {
        mudar(d => ({ ...d, mercado: { ...d.mercado, valor: x.market_budget, periodo: x.market_budget_period } }));
        gravarLinha('households', { id: casaId }, { patch: x }, casaId);
      };
      por({ market_budget: v, market_budget_period: 'month' });
      return () => por(antes);
    },
    [casaId, mudar, dados.mercado],
  );

  /* pagar uma parte da conta dividida (payShare): se a conta já está coberta e quem paga devia, a parte passa para quem pagou
     a mais (é um acerto e o total não muda); senão soma na parte dela e, cobrindo a conta, ela vira paga. Devolve a frase do aviso */
  const pagarParte = useCallback(
    (c: Conta, k: string, uid: string, v: number) => {
      if (!eu || !casaId) return { frase: '', desfazer: () => {} };
      const hoje = hojeStr(),
        doMes = (l: ParteConta[]) => l.filter(y => y.bill_id === c.id && y.month === k);
      const antes = doMes(dados.partes),
        pg0 = pagamentoDe(c, k, dados.pagamentos);
      let partes = [...dados.partes],
        pagamentos = [...dados.pagamentos];
      const somar = (u: string, x: number) => {
        const ex = partes.find(y => y.bill_id === c.id && y.month === k && y.user_id === u);
        if (ex) {
          const amount = centavos(ex.amount + x);
          if (amount < 0.005) {
            partes = partes.filter(y => y.id !== ex.id);
            gravarLinha('bill_shares', { id: ex.id }, { del: true }, casaId);
          } else {
            partes = partes.map(y => (y.id === ex.id ? { ...y, amount, paid_on: hoje } : y));
            gravarLinha('bill_shares', { id: ex.id }, { patch: { amount, paid_on: hoje } }, casaId);
          }
        } else if (x > 0) {
          const row: ParteConta = { id: novoId(), bill_id: c.id, month: k, user_id: u, amount: centavos(x), paid_on: hoje };
          partes = [...partes, row];
          gravarLinha('bill_shares', { id: row.id }, { ins: { household_id: casaId, bill_id: c.id, month: k, user_id: u, amount: row.amount, paid_on: hoje } }, casaId);
        }
      };
      const total = valorDoMes(c, k, dados.pagamentos, dados.gastos, hoje, cotacao).v;
      const deve = dividasDaConta(partesDaConta(c, k, total, { partes: dados.partes, membros: dados.membros, cotacao })).filter(x => x.de === uid);
      let frase: string;
      if (deve.length) {
        let resto = v;
        for (const x of deve) {
          const t = Math.min(resto, x.v);
          if (t < 0.005) break;
          somar(uid, t);
          somar(x.para, -t);
          resto = centavos(resto - t);
        }
        frase = `Acerto anotado: ${deve.map(x => nome(x.para)).join(' e ')} ${deve.length === 1 ? 'recebeu' : 'receberam'} ${brl(centavos(v - resto))}${resto > 0.004 ? `. Os ${brl(resto)} a mais não foram anotados: a dívida era menor` : ''}`;
      } else {
        somar(uid, v);
        if (partesPagas(c, k, partes).soma + 0.004 >= total && total > 0 && !paga(pg0)) {
          const row = { bill_id: c.id, month: k, amount: total, paid: true, paid_by: uid, paid_on: hoje };
          if (pg0) {
            pagamentos = pagamentos.map(p => (p.id === pg0.id ? { ...p, ...row } : p));
            gravarLinha('bill_payments', { id: pg0.id }, { patch: row }, casaId);
          } else {
            const id = novoId();
            pagamentos = [...pagamentos, { id, ...row }];
            gravarLinha('bill_payments', { id }, { ins: { household_id: casaId, ...row } }, casaId);
          }
          frase = `${c.title}: paga`;
        } else frase = uid === eu ? `Sua parte: ${brl(v)}` : `Parte de ${nome(uid)}: ${brl(v)}`;
      }
      mudar(d => ({ ...d, partes, pagamentos }));
      const pg1 = pagamentoDe(c, k, pagamentos),
        depois = doMes(partes);
      return {
        frase,
        /* as partes e o pagamento da conta voltam como estavam */
        desfazer: () => {
          mudar(d => ({
            ...d,
            partes: [...d.partes.filter(y => !(y.bill_id === c.id && y.month === k)), ...antes],
            pagamentos: [...d.pagamentos.filter(p => p.id !== pg1?.id), ...(pg0 ? [pg0] : [])],
          }));
          depois.forEach(x => {
            const o = antes.find(y => y.id === x.id);
            if (!o) gravarLinha('bill_shares', { id: x.id }, { del: true }, casaId);
            else if (o.amount !== x.amount) gravarLinha('bill_shares', { id: x.id }, { patch: { amount: o.amount, paid_on: o.paid_on } }, casaId);
          });
          antes
            .filter(o => !depois.some(x => x.id === o.id))
            .forEach(o =>
              gravarLinha(
                'bill_shares',
                { id: o.id },
                { ins: { household_id: casaId, bill_id: o.bill_id, month: o.month, user_id: o.user_id, amount: o.amount, paid_on: o.paid_on } },
                casaId,
              ),
            );
          if (!pg0 && pg1) gravarLinha('bill_payments', { id: pg1.id }, { del: true }, casaId);
          else if (pg0 && pg1 && (pg1.paid !== pg0.paid || pg1.amount !== pg0.amount))
            gravarLinha('bill_payments', { id: pg0.id }, { patch: { amount: pg0.amount, paid: pg0.paid, paid_by: pg0.paid_by, paid_on: pg0.paid_on } }, casaId);
        },
      };
    },
    [eu, casaId, mudar, dados, cotacao, nome],
  );

  /* desfazer a parte paga de alguém (unpayShare): a parte sai e, se a conta deixou de estar coberta, ela volta a ficar a pagar */
  const despagarParte = useCallback(
    (c: Conta, k: string, uid: string) => {
      if (!casaId) return () => {};
      const ex = dados.partes.find(y => y.bill_id === c.id && y.month === k && y.user_id === uid);
      if (!ex) return () => {};
      const pg = pagamentoDe(c, k, dados.pagamentos),
        corta = paga(pg) && partesPagas(c, k, dados.partes).soma - Number(ex.amount) + 0.004 < Number(pg!.amount);
      mudar(d => ({ ...d, partes: d.partes.filter(y => y.id !== ex.id), pagamentos: corta ? d.pagamentos.filter(p => p.id !== pg!.id) : d.pagamentos }));
      gravarLinha('bill_shares', { id: ex.id }, { del: true }, casaId);
      if (corta) gravarLinha('bill_payments', { id: pg!.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, partes: [...d.partes, ex], pagamentos: corta ? [...d.pagamentos, pg!] : d.pagamentos }));
        const { id: _, ...row } = ex;
        gravarLinha('bill_shares', { id: ex.id }, { ins: { household_id: casaId, ...row } }, casaId);
        if (corta) {
          const { id: __, ...rp } = pg!;
          gravarLinha('bill_payments', { id: pg!.id }, { ins: { household_id: casaId, ...rp } }, casaId);
        }
      };
    },
    [casaId, mudar, dados.partes, dados.pagamentos],
  );

  /* a pessoa diz a parte dela numa conta dividida por valor ou % que ficou em branco (setMyPart) */
  const minhaParte = useCallback(
    (c: Conta, v: number) => {
      if (!eu || !casaId || !c.split) return () => {};
      const sp = c.split as Divisao,
        split = { ...sp, parts: sp.parts.map(p => (p.u === eu ? { ...p, v } : p)) };
      mudar(d => ({ ...d, contas: d.contas.map(x => (x.id === c.id ? { ...x, split } : x)) }));
      gravarLinha('bills', { id: c.id }, { patch: { split } }, casaId);
      return () => {
        mudar(d => ({ ...d, contas: d.contas.map(x => (x.id === c.id ? { ...x, split: sp } : x)) }));
        gravarLinha('bills', { id: c.id }, { patch: { split: sp } }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  /* o acerto entre moradores (acertoGrava): recebi = quem anota recebeu; senão, quem anota pagou */
  const acertar = useCallback(
    (u: string, v: number, recebi: boolean) => {
      if (!eu || !casaId) return () => {};
      const x = { id: novoId(), user_id: eu, other_id: u, inbound: recebi, amount: centavos(v), day: hojeStr() };
      mudar(d => ({ ...d, acertos: [x, ...d.acertos] }));
      gravarLinha('settlements', { id: x.id }, { ins: { household_id: casaId, user_id: eu, other_id: u, inbound: recebi, amount: x.amount, day: x.day } }, casaId);
      return () => {
        mudar(d => ({ ...d, acertos: d.acertos.filter(a => a.id !== x.id) }));
        gravarLinha('settlements', { id: x.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  /* a sua chave Pix (members.pix): a casa vê; só você muda a sua. null tira */
  const salvarPix = useCallback(
    (pix: string | null) => {
      if (!eu || !casaId) return () => {};
      const antes = dados.membros.find(m => m.user_id === eu)?.pix ?? null;
      const por = (x: string | null) => {
        mudar(d => ({ ...d, membros: d.membros.map(m => (m.user_id === eu ? { ...m, pix: x } : m)) }));
        gravarLinha('members', { user_id: eu, household_id: casaId }, { patch: { pix: x } }, casaId);
      };
      por(pix);
      return () => por(antes);
    },
    [eu, casaId, mudar, dados.membros],
  );

  /* o mercado no acerto, para a casa toda (money_plan.mk, como o Plano do homya.app) */
  const dividirMercado = useCallback(
    (on: boolean) => {
      if (!casaId) return () => {};
      const antes = dados.planoDinheiro;
      const por = (v: TudoDaCasa['planoDinheiro']) => {
        mudar(d => ({ ...d, planoDinheiro: v }));
        gravarLinha('households', { id: casaId }, { patch: { money_plan: v } }, casaId);
      };
      const { mk: _, ...resto } = antes ?? {};
      por(on ? { ...resto, mk: true } : Object.keys(resto).length ? resto : null);
      return () => por(antes);
    },
    [casaId, mudar, dados.planoDinheiro],
  );

  /* a previsão do mercado no mês atual, para a casa toda (money_plan.sp = sem previsão; Gus 10/11) */
  const preverMercado = useCallback(
    (on: boolean) => {
      if (!casaId) return () => {};
      const antes = dados.planoDinheiro;
      const por = (v: TudoDaCasa['planoDinheiro']) => {
        mudar(d => ({ ...d, planoDinheiro: v }));
        gravarLinha('households', { id: casaId }, { patch: { money_plan: v } }, casaId);
      };
      const { sp: _, ...resto } = antes ?? {};
      por(on ? (Object.keys(resto).length ? resto : null) : { ...resto, sp: true });
      return () => por(antes);
    },
    [casaId, mudar, dados.planoDinheiro],
  );

  /* o gasto do carro feito (carfsave): entra no histórico do item, com o valor, o dia e o km do painel */
  const carroFeito = useCallback(
    /* onde: a oficina (opcional), que a próxima vez já sugere */
    (it: ItemCarro, v: number, dia: string, km: number | null, onde?: string) => {
      if (!eu || !casaId) return () => {};
      const antes = it.hist,
        h: Vez = { d: dia, v: centavos(v), by: eu, ...(km != null ? { km } : {}), ...(onde?.trim() ? { w: onde.trim().slice(0, 40) } : {}) };
      const hist = [...(Array.isArray(antes) ? antes : []), h].slice(-200);
      const por = (x: Vez[] | null) => {
        mudar(d => ({ ...d, itensCarro: d.itensCarro.map(i => (i.id === it.id ? { ...i, hist: x } : i)) }));
        gravarLinha('car_items', { id: it.id }, { patch: { hist: x } }, casaId);
      };
      por(hist);
      return () => por(antes);
    },
    [eu, casaId, mudar],
  );

  /* Guardei, Tirei (valor negativo) ou Paguei */
  const lancar = useCallback(
    (g: Objetivo, v: number, dia: string) => {
      if (!eu || !casaId) return () => {};
      const e: Lancamento = { id: novoId(), goal_id: g.id, user_id: eu, amount: centavos(v), note: null, on_day: dia, created_at: new Date().toISOString() };
      mudar(d => ({ ...d, lancamentos: [...d.lancamentos, e] }));
      const { id: _, created_at: __, ...row } = e;
      gravarLinha('goal_entries', { id: e.id }, { ins: { household_id: casaId, ...row } }, casaId);
      return () => {
        mudar(d => ({ ...d, lancamentos: d.lancamentos.filter(x => x.id !== e.id) }));
        gravarLinha('goal_entries', { id: e.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const apagarLancamento = useCallback(
    (e: Lancamento) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, lancamentos: d.lancamentos.filter(x => x.id !== e.id) }));
      gravarLinha('goal_entries', { id: e.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, lancamentos: [...d.lancamentos, e] }));
        const { id: _, created_at: __, ...row } = e;
        gravarLinha('goal_entries', { id: e.id }, { ins: { household_id: casaId, ...row } }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* criar ou mudar o objetivo; o novo de juntar pode criar a conta "Guardar: …", que sobe o objetivo a cada pagamento */
  const salvarObjetivo = useCallback(
    (f: FormObjetivo, antigo?: Objetivo | null) => {
      if (!eu || !casaId) return { conta: false, id: '', desfazer: () => {} };
      const sozinho = dados.membros.length < 2,
        priv = f.soEu || sozinho;
      const row = {
        title: f.titulo,
        target: f.alvo,
        due: f.prazo,
        private: priv,
        contrib: priv ? 'me' : (antigo?.contrib ?? 'all'),
        ...(f.tipo === 'debt' ? { bill_id: f.conta } : {}),
      };
      if (antigo) {
        const volta = Object.fromEntries(Object.keys(row).map(k => [k, (antigo as Record<string, unknown>)[k] ?? null]));
        mudar(d => ({ ...d, objetivos: d.objetivos.map(g => (g.id === antigo.id ? { ...g, ...row } : g)) }));
        gravarLinha('goals', { id: antigo.id }, { patch: row }, casaId);
        return {
          conta: false,
          id: antigo.id,
          desfazer: () => {
            mudar(d => ({ ...d, objetivos: d.objetivos.map(g => (g.id === antigo.id ? antigo : g)) }));
            gravarLinha('goals', { id: antigo.id }, { patch: volta }, casaId);
          },
        };
      }
      const agora = new Date().toISOString(),
        hoje = hojeStr();
      const g: Objetivo = {
        id: novoId(),
        emoji: f.tipo === 'debt' ? '💳' : '🐷',
        kind: f.tipo,
        bill_id: null,
        contributors: [],
        status: 'active',
        created_by: eu,
        created_at: agora,
        ...row,
      };
      let conta: Conta | null = null;
      const pm = f.tipo === 'save' && f.criarConta ? guardarPorMes(f.alvo, f.porMes, f.prazo, hoje) : null;
      if (pm) {
        conta = {
          id: novoId(),
          title: `Guardar: ${f.titulo}`.slice(0, 60),
          amount: pm.v,
          variable: false,
          due_day: Math.min(28, +hoje.slice(8)),
          category: 'Guardar',
          recurring: true,
          month: null,
          installments: pm.parcelas,
          start_month: mesChave(),
          private: priv,
          active: true,
          created_by: eu,
          created_at: agora,
          assigned_to: null,
          currency: null,
          split: null,
          yearly: false,
        } as Conta;
        g.bill_id = conta.id;
      }
      mudar(d => ({ ...d, objetivos: [...d.objetivos, g], contas: conta ? [...d.contas, conta] : d.contas }));
      if (conta) {
        const { id: _, created_at: __, split: ___, yearly: ____, ...c } = conta as Conta & Record<string, unknown>;
        gravarLinha('bills', { id: conta.id }, { ins: { household_id: casaId, ...c, pay_code: null } }, casaId);
      }
      const { id: _, created_at: __, ...ins } = g;
      gravarLinha('goals', { id: g.id }, { ins: { household_id: casaId, ...ins } }, casaId);
      return {
        conta: !!conta,
        id: g.id,
        desfazer: () => {
          mudar(d => ({ ...d, objetivos: d.objetivos.filter(x => x.id !== g.id), contas: conta ? d.contas.filter(c => c.id !== conta!.id) : d.contas }));
          gravarLinha('goals', { id: g.id }, { del: true }, casaId);
          if (conta) gravarLinha('bills', { id: conta.id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, mudar, dados.membros.length],
  );

  /* excluir: os lançamentos saem junto (no banco, em cascata); a conta "Guardar" que o app criou sai junto, ou é encerrada se já
     tem pagamento. O Desfazer traz tudo de volta */
  const excluirObjetivo = useCallback(
    (g: Objetivo) => {
      if (!casaId) return { encerrou: false, desfazer: () => {} };
      const b = g.bill_id ? dados.contas.find(c => c.id === g.bill_id) : null;
      const auto = !!b && /^Guardar:/.test(b.title) && b.created_by === eu;
      const usada = auto && [...dados.pagamentos, ...dados.pagamentosGuardar].some(p => p.bill_id === b!.id);
      const ents = dados.lancamentos.filter(e => e.goal_id === g.id);
      mudar(d => ({
        ...d,
        objetivos: d.objetivos.filter(x => x.id !== g.id),
        lancamentos: d.lancamentos.filter(e => e.goal_id !== g.id),
        contas: auto ? (usada ? d.contas.map(c => (c.id === b!.id ? { ...c, active: false } : c)) : d.contas.filter(c => c.id !== b!.id)) : d.contas,
      }));
      gravarLinha('goals', { id: g.id }, { del: true }, casaId);
      if (auto) gravarLinha('bills', { id: b!.id }, usada ? { patch: { active: false } } : { del: true }, casaId);
      return {
        encerrou: usada,
        desfazer: () => {
          mudar(d => ({
            ...d,
            objetivos: [...d.objetivos, g],
            lancamentos: [...d.lancamentos, ...ents],
            contas: auto ? (usada ? d.contas.map(c => (c.id === b!.id ? b! : c)) : [...d.contas, b!]) : d.contas,
          }));
          const { id: _, created_at: __, ...gi } = g;
          gravarLinha('goals', { id: g.id }, { ins: { household_id: casaId, ...gi } }, casaId);
          ents.forEach(e => {
            const { id: _i, created_at: _c, ...row } = e;
            gravarLinha('goal_entries', { id: e.id }, { ins: { household_id: casaId, ...row } }, casaId);
          });
          if (auto) {
            if (usada) gravarLinha('bills', { id: b!.id }, { patch: { active: true } }, casaId);
            else {
              const { id: _b, created_at: _bc, split: _s, yearly: _y, ...c } = b as Conta & Record<string, unknown>;
              gravarLinha('bills', { id: b!.id }, { ins: { household_id: casaId, ...c } }, casaId);
            }
          }
        },
      };
    },
    [eu, casaId, mudar, dados.contas, dados.pagamentos, dados.pagamentosGuardar, dados.lancamentos],
  );

  /* renomear um bolso (novo = o nome) ou excluí-lo (novo = '': tudo dele volta para o Pessoal). O bolso mora em cada item,
     então muda item por item, pela fila: os gastos e as entradas da pessoa e as contas que ela criou. O Desfazer devolve cada um */
  const mudarBolso = useCallback(
    (velho: string, novo: string) => {
      if (!eu || !casaId) return () => {};
      const pocket = novo ? novo.trim().slice(0, 30) : null;
      const doBolso = (x: { private?: boolean | null; pocket?: string | null }) => !!x.private && (x.pocket || '') === velho;
      const gs = dados.gastos.filter(x => x.user_id === eu && doBolso(x)),
        cs = dados.contas.filter(c => (!c.created_by || c.created_by === eu) && doBolso(c)),
        xs = dados.extras.filter(x => x.user_id === eu && doBolso(x)),
        ps = dados.idas.filter(x => x.created_by === eu && doBolso(x));
      const ids = { g: new Set(gs.map(x => x.id)), c: new Set(cs.map(x => x.id)), x: new Set(xs.map(x => x.id)), p: new Set(ps.map(x => x.id)) };
      const por = (p: string | null) =>
        mudar(d => ({
          ...d,
          gastos: d.gastos.map(x => (ids.g.has(x.id) ? { ...x, pocket: p } : x)),
          contas: d.contas.map(x => (ids.c.has(x.id) ? { ...x, pocket: p } : x)),
          extras: d.extras.map(x => (ids.x.has(x.id) ? { ...x, pocket: p } : x)),
          idas: d.idas.map(x => (ids.p.has(x.id) ? { ...x, pocket: p } : x)),
        }));
      const gravar = (p: string | null) => {
        gs.forEach(x => gravarLinha('expenses', { id: x.id }, { patch: { pocket: p } }, casaId));
        cs.forEach(x => gravarLinha('bills', { id: x.id }, { patch: { pocket: p } }, casaId));
        xs.forEach(x => gravarLinha('income_extras', { id: x.id }, { patch: { pocket: p } }, casaId));
        ps.forEach(x => gravarLinha('purchases', { id: x.id }, { patch: { pocket: p } }, casaId));
      };
      por(pocket);
      gravar(pocket);
      return () => {
        por(velho);
        gravar(velho);
      };
    },
    [eu, casaId, mudar, dados.gastos, dados.contas, dados.extras, dados.idas],
  );

  return {
    mudarBolso,
    pagarMes,
    deixarMes,
    despagar,
    salvarConta,
    tirarConta,
    anotarGasto,
    mudarGasto,
    excluirGasto,
    salvarRenda,
    salvarAporte,
    salvarExtra,
    excluirExtra,
    gravarPlano,
    usarComoVerba,
    mudarRepeticao,
    pagarParte,
    despagarParte,
    minhaParte,
    acertar,
    salvarPix,
    dividirMercado,
    preverMercado,
    carroFeito,
    lancar,
    apagarLancamento,
    salvarObjetivo,
    excluirObjetivo,
  };
}
