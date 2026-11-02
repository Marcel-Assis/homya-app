/* Assinaturas achadas nos gastos (como o Rocket Money e o Mobills): o mesmo gasto, uma vez por mês, com valor parecido, em 2
   ou mais dos últimos 4 meses (um deles este ou o passado) e que ainda não é conta. Virar conta põe o vencimento no Hoje e o
   valor no que falta pagar e no Plano: a ligação entre o Dia a dia e as Contas. Sem tela e sem rede (testado em assinaturas.test.ts). */
import { chaveProduto } from './anotar';
import type { Conta } from './hoje';
import type { Gasto } from './dinheiro';
import { somarMeses } from '@/lib/datas';

export type Assinatura = { chave: string; titulo: string; valor: number; dia: number; meses: string[] };

const mediana = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export function assinaturasNosGastos(gastos: Gasto[], contas: Conta[], eu: string, k: string, fora: string[] = []): Assinatura[] {
  const de = somarMeses(k, -3),
    ate = somarMeses(k, 1),
    recente = somarMeses(k, -1);
  const jaConta = contas.filter(c => c.active !== false).map(c => chaveProduto(c.title));
  const grupos = new Map<string, Gasto[]>();
  for (const g of gastos) {
    if (g.user_id !== eu || g.bill_id || g.day < de || g.day >= ate || !(g.amount > 0)) continue;
    const ch = chaveProduto(g.title);
    if (!ch) continue;
    grupos.set(ch, [...(grupos.get(ch) ?? []), g]);
  }
  const xs: Assinatura[] = [];
  for (const [ch, gs] of grupos) {
    if (fora.includes(ch) || jaConta.some(c => c === ch || c.includes(ch) || ch.includes(c))) continue;
    const porMes = new Map<string, Gasto[]>();
    gs.forEach(g => porMes.set(g.day.slice(0, 8) + '01', [...(porMes.get(g.day.slice(0, 8) + '01') ?? []), g]));
    const meses = [...porMes.keys()].sort();
    // uma vez por mês (padaria todo dia não é assinatura), em 2 meses ou mais, e ainda viva
    if (meses.length < 2 || [...porMes.values()].some(v => v.length > 1) || meses[meses.length - 1] < recente) continue;
    const vs = gs.map(g => g.amount),
      m = mediana(vs);
    if (vs.some(v => Math.abs(v - m) > m * 0.2)) continue;
    const ult = [...gs].sort((a, b) => b.day.localeCompare(a.day))[0];
    xs.push({ chave: ch, titulo: ult.title, valor: ult.amount, dia: Number(ult.day.slice(8, 10)), meses });
  }
  return [...xs].sort((a, b) => b.valor - a.valor).slice(0, 3);
}
