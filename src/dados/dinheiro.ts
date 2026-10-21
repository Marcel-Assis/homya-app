/* As gravações de Dinheiro: pagar o mês de uma conta (bill_payments), criar e mudar a conta (bills), encerrar ou excluir,
   anotar, mudar e excluir um gasto (expenses) e a renda (incomes, house_contribs). As mesmas linhas que o PWA grava
   (payBill, billSave, endBill, gastoSave e saveIncome em js/bills.js e js/gastos.js). Tudo pela fila: a tela muda na hora,
   e cada uma devolve o Desfazer. */
import { useCallback } from 'react';

import { hojeStr, mesChave } from '@/lib/datas';
import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import { guardarValorAntigo, pagamentoDe, type Gasto } from './regras/dinheiro';
import type { Conta, Pagamento } from './regras/hoje';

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
  quemPaga: string | null;
};

export function useDinheiro() {
  const { eu, casaId, mudar, dados } = useDados();

  /* pagar (ou só anotar o valor de) um mês: o lançamento do mês muda, ou entra um novo */
  const pagarMes = useCallback(
    (c: Conta, k: string, valor: number, pago = true) => {
      if (!eu || !casaId) return () => {};
      const antes = pagamentoDe(c, k, dados.pagamentos);
      const row = { bill_id: c.id, month: k, amount: valor, paid: pago, paid_by: pago ? (antes?.paid_by ?? eu) : null, paid_on: pago ? (antes?.paid_on ?? hojeStr()) : null };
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
        amount: f.varia && f.repete !== 'p' ? null : f.valor,
        variable: f.repete === 'p' ? false : f.varia,
        due_day: f.dia,
        recurring: f.repete !== '0',
        month: f.repete === '0' ? f.mes : null,
        installments: f.repete === 'p' ? f.parcelas : null,
        start_month: f.repete === '0' ? null : f.mes,
        assigned_to: f.soEu ? null : f.quemPaga,
        ...(f.repete === 'y' || antiga?.yearly ? { yearly: f.repete === 'y' } : {}),
      };
      if (antiga) {
        const hist =
          !antiga.variable && !row.variable && antiga.amount != null && row.amount != null && Number(antiga.amount) !== row.amount && !antiga.currency
            ? guardarValorAntigo(antiga, mesChave(), dados.pagamentos)
            : undefined;
        const patch = { ...row, ...(hist !== undefined ? { amount_hist: hist } : {}) };
        const volta = Object.fromEntries(Object.keys(patch).map(k => [k, (antiga as Record<string, unknown>)[k] ?? null]));
        mudar(d => ({ ...d, contas: d.contas.map(c => (c.id === antiga.id ? { ...c, ...patch } : c)) }));
        gravarLinha('bills', { id: antiga.id }, { patch }, casaId);
        return {
          desfazer: () => {
            mudar(d => ({ ...d, contas: d.contas.map(c => (c.id === antiga.id ? antiga : c)) }));
            gravarLinha('bills', { id: antiga.id }, { patch: volta }, casaId);
          },
        };
      }
      const id = novoId(), agora = new Date().toISOString();
      const ins = { ...row, active: true, currency: null, created_by: eu };
      mudar(d => ({ ...d, contas: [...d.contas, { ...ins, yearly: f.repete === 'y', id, split: null, created_at: agora }] }));
      gravarLinha('bills', { id }, { ins: { household_id: casaId, ...ins } }, casaId);
      return {
        desfazer: () => {
          mudar(d => ({ ...d, contas: d.contas.filter(c => c.id !== id) }));
          gravarLinha('bills', { id }, { del: true }, casaId);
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
    (g: Pick<Gasto, 'title' | 'amount' | 'category' | 'day' | 'private'>) => {
      if (!eu || !casaId) return () => {};
      const x: Gasto = { ...g, id: novoId(), user_id: eu, bill_id: null, created_at: new Date().toISOString() };
      mudar(d => ({ ...d, gastos: [x, ...d.gastos] }));
      gravarLinha('expenses', { id: x.id }, { ins: { household_id: casaId, user_id: eu, title: x.title, amount: x.amount, category: x.category, day: x.day, private: x.private, bill_id: null } }, casaId);
      return () => {
        mudar(d => ({ ...d, gastos: d.gastos.filter(e => e.id !== x.id) }));
        gravarLinha('expenses', { id: x.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );
  const mudarGasto = useCallback(
    (g: Gasto, patch: Partial<Pick<Gasto, 'title' | 'amount' | 'category' | 'day' | 'private'>>) => {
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
  const salvarRenda = useCallback(
    (valor: number | null, casaVe: boolean, naCasa: number | null) => {
      if (!eu || !casaId) return;
      const me = { household_id: casaId, user_id: eu }, oc = 'household_id,user_id', agora = new Date().toISOString();
      const antiga = dados.rendas.find(r => r.user_id === eu);
      if (valor == null) {
        mudar(d => ({ ...d, rendas: d.rendas.filter(r => r.user_id !== eu), aportes: d.aportes.filter(a => a.user_id !== eu) }));
        gravarLinha('incomes', me, { del: true }, casaId);
        gravarLinha('house_contribs', me, { del: true }, casaId);
        return;
      }
      const r = { user_id: eu, amount: valor, shared: casaVe, currency: antiga?.currency ?? null, months: antiga?.months ?? {} };
      mudar(d => ({ ...d, rendas: [...d.rendas.filter(x => x.user_id !== eu), r] }));
      gravarLinha('incomes', me, { ins: { amount: valor, shared: casaVe, months: r.months, currency: r.currency, updated_at: agora }, up: oc }, casaId);
      const aporte = !casaVe && naCasa ? naCasa : null;
      mudar(d => ({ ...d, aportes: [...d.aportes.filter(a => a.user_id !== eu), ...(aporte ? [{ user_id: eu, amount: aporte }] : [])] }));
      if (aporte) gravarLinha('house_contribs', me, { ins: { amount: aporte, updated_at: agora }, up: oc }, casaId);
      else if (dados.aportes.some(a => a.user_id === eu)) gravarLinha('house_contribs', me, { del: true }, casaId);
    },
    [eu, casaId, mudar, dados.rendas, dados.aportes],
  );

  return { pagarMes, despagar, salvarConta, tirarConta, anotarGasto, mudarGasto, excluirGasto, salvarRenda };
}
