/* O fechamento de cada mês confere, valor a valor, com o que o homya.app mostra. dados/dinheiro-pwa.json foi tirado do modo
   demonstração do PWA (casa-em-dia, http://localhost:8099): os dados de Finanças e, para cada visão (Seu · Da casa · Tudo) e
   cada mês de julho a novembro, a renda, a sobra, o que saiu, o mercado, as contas, o pago, o falta pagar, as atrasadas, os
   acertos, o que saiu por tipo, o que saiu até hoje e quem pagou quanto, calculados pelo próprio PWA (monthTot, monthMoney,
   billsAtrasadas, moneyDebts e spentUpTo, em js/bills.js); e o Ano (billYearHtml).
   dinheiro-pwa-b.json é a mesma casa com a renda "só eu" e o que cada um põe na casa, um acerto já feito, o mercado no acerto
   e entradas extras (uma em euro, que se repete). */
import { anoDinheiro, mesmoDiaAntes, saiuAte } from '../src/dados/regras/analises';
import { aPagarDoMes, atrasadas, faltaPagar, quemDeve, totalDoMes, type DadosDinheiro, type Vista } from '../src/dados/regras/dinheiro';
import { somarMeses } from '../src/lib/datas';
import casaA from './dados/dinheiro-pwa.json';
import casaB from './dados/dinheiro-pwa-b.json';

type Bruto = Record<string, any>;
type Pwa = { hoje: string; eu: string; cot: DadosDinheiro['cotacao']; d: unknown; res: unknown };
const num = (x: unknown) => (x == null ? null : Number(x));
const dia = (x: unknown) => String(x).slice(0, 10);
const VISTA: Record<string, Vista> = { mine: 'eu', house: 'casa', all: 'tudo' };
const centavos = (o: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => v > 0)
      .map(([c, v]) => [c, Math.round(v * 100) / 100]),
  );

function dados(pwa: Pwa): DadosDinheiro {
  const D = pwa.d as Record<string, Bruto[]> & { plano: { mk?: boolean } | null };
  return {
    contas: D.contas.map(c => ({ ...c, amount: num(c.amount) })) as DadosDinheiro['contas'],
    pagamentos: D.pagamentos.map(p => ({ ...p, amount: Number(p.amount), month: dia(p.month) })) as DadosDinheiro['pagamentos'],
    partes: D.partes.map(p => ({ ...p, amount: Number(p.amount), month: dia(p.month) })) as DadosDinheiro['partes'],
    rendas: D.rendas.map(r => ({ ...r, amount: Number(r.amount) })) as DadosDinheiro['rendas'],
    extras: D.extras.map(x => ({ ...x, amount: Number(x.amount), month: dia(x.month) })) as DadosDinheiro['extras'],
    gastos: D.gastos.map(x => ({ ...x, amount: Number(x.amount), day: dia(x.day) })) as DadosDinheiro['gastos'],
    acertos: D.acertos.map(x => ({ ...x, amount: Number(x.amount), day: dia(x.day) })) as DadosDinheiro['acertos'],
    carros: D.carros as DadosDinheiro['carros'],
    abastecimentos: D.abastecimentos.map(x => ({ ...x, amount: Number(x.amount), km: num(x.km), on_day: dia(x.on_day) })) as DadosDinheiro['abastecimentos'],
    itensCarro: D.itensCarro as DadosDinheiro['itensCarro'],
    aportes: D.aportes.map(x => ({ ...x, amount: Number(x.amount) })) as DadosDinheiro['aportes'],
    idas: D.idas.map(x => ({ ...x, total: Number(x.total), purchased_on: dia(x.purchased_on) })) as DadosDinheiro['idas'],
    membros: D.membros as DadosDinheiro['membros'],
    cotacao: pwa.cot,
    dividirMercado: !!D.plano?.mk,
  };
}

describe.each([
  ['casa A', casaA as Pwa],
  ['casa B', casaB as Pwa],
])('%s', (_, pwa) => {
  const d = dados(pwa),
    res = pwa.res as Record<string, Record<string, Bruto>>,
    { hoje, eu } = pwa;

  describe.each(Object.keys(VISTA))('visão %s', v => {
    const vista = VISTA[v],
      meses = Object.keys(res[v]).filter(k => k !== 'ano');

    test.each(meses)('%s', k => {
      const e = res[v][k];
      const T = totalDoMes(d, k, eu, hoje, vista);
      const atual = k === hoje.slice(0, 8) + '01';
      const velhas = atual ? atrasadas(d, hoje, eu, vista) : [];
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
        velhas: velhas.map(x => `${x.c.id} ${x.k} ${x.falta}`).sort(),
        dividas:
          vista === 'eu'
            ? []
            : quemDeve(d, k, hoje)
                .map(x => `${x.de}>${x.para} ${x.v}`)
                .sort(),
        tipos: centavos(T.tipos),
        ate: atual ? [saiuAte(d, k, hoje, eu, vista), saiuAte(d, somarMeses(k, -1), mesmoDiaAntes(k, hoje), eu, vista)] : null,
        por: centavos(T.M.por),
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
        tipos: e.tipos,
        ate: e.ate,
        por: centavos(e.por),
      });
    });

    test('o ano', () => {
      const e = res[v].ano,
        A = anoDinheiro(d, +hoje.slice(0, 4), eu, hoje, vista);
      expect({
        tot: A.total,
        avg: A.media,
        saved: A.guardou,
        sob: A.sobrou,
        nSob: A.nSobra,
        meses: A.feitos.map(r => r.k),
        top: A.caro?.k ?? null,
        pull: A.puxou?.tipo ?? null,
        sobras: A.feitos.map(r => r.sobra),
        cats: centavos(Object.fromEntries(A.partes.length ? Object.entries(anoTipos(A)) : [])),
      }).toEqual({ ...e, cats: centavos(e.cats) });
    });
  });
});

/* os tipos do ano inteiros (sem juntar em Outros), para comparar com o PWA */
const anoTipos = (A: ReturnType<typeof anoDinheiro>) => {
  const t: Record<string, number> = {};
  A.feitos.forEach(r => Object.entries(r.T.tipos).forEach(([c, v]) => (t[c] = (t[c] || 0) + v)));
  return t;
};
