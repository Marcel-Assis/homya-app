/* O Plano do mês confere, valor a valor, com o que o homya.app mostra. dados/plano-pwa-a.json e plano-pwa-b.json foram tirados do
   modo demonstração do PWA (casa-em-dia, http://localhost:8099): os dados de Dinheiro e, para cada visão (Seu · Da casa · Tudo) e
   cada mês de agosto a novembro, o que planoMes (js/plano.js) calcula: a renda, o alvo e o que já vai em cada parte (Essencial,
   Desejos, Guardar), os tipos de cada parte, o que sobra, o "Guardar R$ X por mês", a verba que faz o essencial caber e os
   limites por tipo. A casa A usa o plano padrão (50/30/20); a B tem 60/30/10, tipos em outras partes, duas contas com parte
   própria, quatro limites e uma renda em dólar. */
import { planoDoMes, limiteDoTipo, type PlanoDinheiro } from '../src/dados/regras/plano';
import type { DadosDinheiro, Vista } from '../src/dados/regras/dinheiro';
import casaA from './dados/plano-pwa-a.json';
import casaB from './dados/plano-pwa-b.json';

type Bruto = Record<string, any>;
type Pwa = { hoje: string; eu: string; cot: DadosDinheiro['cotacao']; d: Record<string, any>; res: Record<string, Record<string, Bruto>> };
const num = (x: unknown) => (x == null ? null : Number(x));
const dia = (x: unknown) => String(x).slice(0, 10);
const VISTA: Record<string, Vista> = { mine: 'eu', house: 'casa', all: 'tudo' };

function dados(pwa: Pwa): DadosDinheiro {
  const D = pwa.d as Record<string, Bruto[]>;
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
    dividirMercado: !!(pwa.d.plano as PlanoDinheiro | null)?.mk,
  };
}

describe.each([
  ['casa A', casaA as Pwa],
  ['casa B', casaB as Pwa],
])('%s', (_, pwa) => {
  const d = dados(pwa),
    plano = pwa.d.plano as PlanoDinheiro | null;
  describe.each(Object.keys(VISTA))('visão %s', v => {
    test.each(Object.keys(pwa.res[v]))('%s', k => {
      const e = pwa.res[v][k],
        X = planoDoMes(d, plano, k, pwa.eu, pwa.hoje, VISTA[v]);
      expect(X.renda).toBeCloseTo(e.renda, 2);
      expect(X.est).toBe(e.est);
      expect(X.gs.map(g => ({ g: g.g, pct: g.pct, alvo: g.alvo, v: g.v, its: g.its.map(x => [x.c, x.v]) }))).toEqual(e.gs);
      expect([X.livre, X.falta, X.guardar, X.verba]).toEqual([e.livre, e.falta, e.sug, e.cabe]);
      expect(X.lims).toEqual(e.lims);
      for (const [c, x] of Object.entries(e.limDe)) expect(limiteDoTipo(d, plano, c, k, pwa.eu, pwa.hoje, VISTA[v])).toEqual(x);
    });
  });
});
