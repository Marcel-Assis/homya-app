/* O fechamento de cada mês confere, valor a valor, com o que o homya.app mostra. dados/dinheiro-pwa.json foi tirado do modo
   demonstração do PWA (casa-em-dia, http://localhost:8099): os dados de Dinheiro e, para cada visão (Seu · Da casa · Tudo) e
   cada mês de julho a novembro, a renda, a sobra, o que saiu, o mercado, as contas, o pago, o falta pagar, as atrasadas e os
   acertos, calculados pelo próprio PWA (monthTot, monthMoney, billsAtrasadas e moneyDebts, em js/bills.js).
   dinheiro-pwa-b.json é a mesma casa com a renda "só eu" e o que cada um põe na casa, um acerto já feito, o mercado no acerto
   e entradas extras (uma em euro, que se repete). */
import {
  aPagarDoMes,
  atrasadas,
  faltaPagar,
  quemDeve,
  totalDoMes,
  type DadosDinheiro,
  type Vista,
} from "../src/dados/regras/dinheiro";
import casaA from "./dados/dinheiro-pwa.json";
import casaB from "./dados/dinheiro-pwa-b.json";

type Bruto = Record<string, any>;
type Pwa = {
  hoje: string;
  eu: string;
  cot: DadosDinheiro["cotacao"];
  d: unknown;
  res: unknown;
};
const num = (x: unknown) => (x == null ? null : Number(x));
const dia = (x: unknown) => String(x).slice(0, 10);
const VISTA: Record<string, Vista> = { mine: "eu", house: "casa", all: "tudo" };

describe.each([
  ["casa A", casaA as Pwa],
  ["casa B", casaB as Pwa],
])("%s", (_, pwa) => {
  const D = pwa.d as Record<string, Bruto[]> & {
    plano: { mk?: boolean } | null;
  };
  const d: DadosDinheiro = {
    contas: D.contas.map((c) => ({
      ...c,
      amount: num(c.amount),
    })) as DadosDinheiro["contas"],
    pagamentos: D.pagamentos.map((p) => ({
      ...p,
      amount: Number(p.amount),
      month: dia(p.month),
    })) as DadosDinheiro["pagamentos"],
    partes: D.partes.map((p) => ({
      ...p,
      amount: Number(p.amount),
      month: dia(p.month),
    })) as DadosDinheiro["partes"],
    rendas: D.rendas.map((r) => ({
      ...r,
      amount: Number(r.amount),
    })) as DadosDinheiro["rendas"],
    extras: D.extras.map((x) => ({
      ...x,
      amount: Number(x.amount),
      month: dia(x.month),
    })) as DadosDinheiro["extras"],
    gastos: D.gastos.map((x) => ({
      ...x,
      amount: Number(x.amount),
      day: dia(x.day),
    })) as DadosDinheiro["gastos"],
    acertos: D.acertos.map((x) => ({
      ...x,
      amount: Number(x.amount),
      day: dia(x.day),
    })) as DadosDinheiro["acertos"],
    carros: D.carros as DadosDinheiro["carros"],
    abastecimentos: D.abastecimentos.map((x) => ({
      ...x,
      amount: Number(x.amount),
      km: num(x.km),
      on_day: dia(x.on_day),
    })) as DadosDinheiro["abastecimentos"],
    itensCarro: D.itensCarro as DadosDinheiro["itensCarro"],
    aportes: D.aportes.map((x) => ({
      ...x,
      amount: Number(x.amount),
    })) as DadosDinheiro["aportes"],
    idas: D.idas.map((x) => ({
      ...x,
      total: Number(x.total),
      purchased_on: dia(x.purchased_on),
    })) as DadosDinheiro["idas"],
    membros: D.membros as DadosDinheiro["membros"],
    cotacao: pwa.cot,
    dividirMercado: !!D.plano?.mk,
  };
  const res = pwa.res as Record<string, Record<string, Bruto>>;

  describe.each(Object.keys(VISTA))("visão %s", (v) => {
    test.each(Object.keys(res[v]))("%s", (k) => {
      const e = res[v][k],
        vista = VISTA[v],
        hoje = pwa.hoje,
        eu = pwa.eu;
      const T = totalDoMes(d, k, eu, hoje, vista);
      const velhas =
        k === hoje.slice(0, 8) + "01" ? atrasadas(d, hoje, eu, vista) : [];
      const abertas = aPagarDoMes(d, T.M, eu, hoje);
      expect({
        renda: T.M.renda,
        sobra: T.sobra,
        saiu: T.saiu,
        mercado: T.mercado,
        mercadoPrevisto: T.mercadoPrevisto,
        contas: T.M.contas,
        pago: T.M.pago,
        falta: faltaPagar(abertas, velhas, T.M.carroPrev).v,
        nAbertas: abertas.length,
        velhas: velhas.map((x) => `${x.c.id} ${x.k} ${x.falta}`).sort(),
        dividas:
          vista === "eu"
            ? []
            : quemDeve(d, k, hoje)
                .map((x) => `${x.de}>${x.para} ${x.v}`)
                .sort(),
      }).toEqual({
        renda: e.renda,
        sobra: e.sobra,
        saiu: e.saiu,
        mercado: e.mercado,
        mercadoPrevisto: e.mercadoPrevisto,
        contas: e.contas,
        pago: e.pago,
        falta: e.falta,
        nAbertas: e.nAbertas,
        velhas: e.velhas,
        dividas: e.dividas,
      });
    });
  });
});
