/* "Parece repetido" (revisão do produto, Gus 22/12/2026, DEC-M-224): a compra do mercado já soma no mês; o gasto anotado à mão com o
   mesmo valor, perto do mesmo dia, somava de novo (86,40 + 86,40 = 172,80). A Finanças pergunta "É a mesma compra?": a mesma, o gasto
   sai (a compra fica, com os itens); outra, as duas contam e a pergunta não volta. Vale para o gasto anotado por qualquer caminho
   (o +, o formulário, a Mya) e também quando a nota fiscal chega depois. */
import type { Compra } from './compras';
import type { Gasto } from './dinheiro';

export type GastoRepetido = { gasto: Gasto; compra: Compra; dias: number };

const DIA = 86400000;
const diasEntre = (a: string, b: string) => Math.round(Math.abs(Date.parse(a.slice(0, 10)) - Date.parse(b.slice(0, 10))) / DIA);

/** Os seus gastos dos últimos 14 dias que parecem a mesma compra do mercado: o mesmo valor (até 1 centavo) e no máximo 2 dias de
 *  distância. Cada compra casa com um gasto só; o gasto ligado a uma conta e os que a pessoa disse que são outra compra ficam de fora. */
export function gastosRepetidos(gastos: Gasto[], idas: Compra[], eu: string, hoje: string, fora: string[] = []): GastoRepetido[] {
  const desde = new Date(Date.parse(hoje.slice(0, 10)) - 14 * DIA).toISOString().slice(0, 10);
  const usadas = new Set<string>();
  const xs: GastoRepetido[] = [];
  const meus = gastos
    .filter(g => g.user_id === eu && !g.bill_id && !g.parcela && g.day >= desde && Number(g.amount) > 0 && !fora.includes(g.id))
    .sort((a, b) => b.day.localeCompare(a.day));
  for (const g of meus) {
    const c = idas
      .filter(p => !usadas.has(p.id) && (!p.private || p.created_by === eu) && Number(p.total) > 0 && Math.abs(Number(p.total) - Number(g.amount)) <= 0.01)
      .map(p => ({ p, d: diasEntre(String(p.purchased_on), g.day) }))
      .filter(x => x.d <= 2)
      .sort((a, b) => a.d - b.d)[0];
    if (!c) continue;
    usadas.add(c.p.id);
    xs.push({ gasto: g, compra: c.p, dias: c.d });
  }
  return xs;
}

/** quando foi a compra, para a pergunta: "de hoje", "de ontem", "de quinta" (na semana) ou "do dia 3" */
export function quandoFoiACompra(dia: string, hoje: string): string {
  const d = Math.round((Date.parse(hoje.slice(0, 10)) - Date.parse(dia.slice(0, 10))) / DIA);
  if (d <= 0) return 'de hoje';
  if (d === 1) return 'de ontem';
  if (d < 7) return `de ${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][new Date(`${dia.slice(0, 10)}T12:00:00`).getDay()]}`;
  return `do dia ${Number(dia.slice(8, 10))}`;
}
