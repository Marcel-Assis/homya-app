/* Compras parceladas e "pode gastar hoje" (Finanças completa, lote 1b, telas aprovadas pelo Gus em 12/12/2026 10:15Z).
   Regras sem tela, testadas em __tests__/parcelas.test.ts.
   - A compra parcelada vira um gasto por mês (expenses.parcela = {g: o grupo, i: a parcela, n: quantas}, v217), no dia da compra de
     cada mês (o último dia quando o mês é mais curto). Pago com o cartão, cada parcela entra na fatura do mês dela, como qualquer
     gasto do cartão. O nome leva "(3/10)" para aparecer igual em toda lista.
   - "Já tem dono nos próximos meses": a soma das parcelas dos meses seguintes, mês a mês.
   - "Pode gastar hoje": o que vai sobrar no mês dividido pelos dias que faltam (hoje incluído), dito até a próxima entrada de renda. */
import { centavos } from './partes';
import { diaDaParte, type Fonte } from './renda';
import { deYmd, diasNoMes, nomeMes, somarMeses } from '@/lib/datas';

export type Parcela = { g: string; i: number; n: number };
export type ComParcela = { id: string; user_id: string; title: string; amount: number; day: string; bill_id?: string | null; parcela?: unknown };

export const MAX_VEZES = 120;

export function lerParcela(x: unknown): Parcela | null {
  if (!x || typeof x !== 'object') return null;
  const p = x as Record<string, unknown>;
  const i = Number(p.i),
    n = Number(p.n);
  return typeof p.g === 'string' && Number.isInteger(i) && Number.isInteger(n) && n >= 2 && i >= 1 && i <= n ? { g: p.g, i, n } : null;
}

/* o dia da parcela i (1 = o dia da compra): o mesmo dia nos meses seguintes, ou o último dia do mês mais curto */
export function diaDaParcela(dia: string, i: number): string {
  const k = somarMeses(`${dia.slice(0, 8)}01`, i - 1);
  return `${k.slice(0, 8)}${String(Math.min(+dia.slice(8, 10), diasNoMes(k))).padStart(2, '0')}`;
}

/* o nome com a parcela, dentro do limite do banco (40) */
export const nomeDaParcela = (t: string, i: number, n: number) => {
  const fim = ` (${i}/${n})`;
  return `${t.slice(0, 40 - fim.length).trim()}${fim}`;
};
export const semParcela = (t: string) => t.replace(/\s*\(\d{1,3}\/\d{1,3}\)$/, '');

/* as parcelas de cada valor: o total dividido, com os centavos que sobram na primeira (10x de 120,00; 3x de 33,34 + 33,33…) */
export function valoresDasParcelas(total: number, n: number): number[] {
  const base = Math.floor((total * 100) / n) / 100;
  const resto = centavos(total - base * n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? centavos(base + resto) : base));
}

export type Grupo = { g: string; titulo: string; n: number; valor: number; faltam: number; resta: number; ate: string; bill_id: string | null; ids: string[] };

/* as compras parceladas que ainda têm parcela do mês k em diante (as suas), da que acaba por último à que acaba antes */
export function gruposDeParcelas(gastos: ComParcela[], eu: string, k: string): Grupo[] {
  const t: Record<string, Grupo> = {};
  for (const x of gastos) {
    const p = lerParcela(x.parcela);
    if (!p || x.user_id !== eu || x.day < k) continue;
    const gr = (t[p.g] ??= { g: p.g, titulo: semParcela(x.title), n: p.n, valor: 0, faltam: 0, resta: 0, ate: x.day, bill_id: x.bill_id ?? null, ids: [] });
    gr.faltam++;
    gr.resta = centavos(gr.resta + Number(x.amount));
    gr.valor = Math.max(gr.valor, Number(x.amount));
    if (x.day > gr.ate) gr.ate = x.day;
    gr.ids.push(x.id);
  }
  return Object.values(t).sort((a, b) => b.ate.localeCompare(a.ate) || b.resta - a.resta);
}

/* quanto já tem dono em cada um dos próximos meses (a partir do mês depois de k) */
export function parcelasPorMes(gastos: ComParcela[], eu: string, k: string, meses = 8): { k: string; v: number }[] {
  const lista = Array.from({ length: meses }, (_, i) => ({ k: somarMeses(k, i + 1), v: 0 }));
  for (const x of gastos) {
    if (!lerParcela(x.parcela) || x.user_id !== eu) continue;
    const m = lista.find(l => l.k === `${x.day.slice(0, 8)}01`);
    if (m) m.v = centavos(m.v + Number(x.amount));
  }
  return lista;
}

const juntar = (l: string[]) => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const Maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* o aviso do alto: os primeiros meses com o maior valor já comprometido */
export function avisoDasParcelas(meses: { k: string; v: number }[], brl: (v: number) => string): string | null {
  const max = Math.max(0, ...meses.map(m => m.v));
  if (!max) return null;
  const topo = meses.filter(m => m.v === max).slice(0, 3).map(m => nomeMes(m.k));
  return `${Maiuscula(juntar(topo))} já ${topo.length === 1 ? 'tem' : 'têm'} ${brl(max)} de parcelas, antes de qualquer compra nova.`;
}

/* o efeito da compra nova antes de anotar: o mês que vem passa a ter quanto de parcelas */
export function efeitoDaCompra(gastos: ComParcela[], eu: string, k: string, parcela: number, n: number, brl: (v: number) => string): string | null {
  if (n < 2 || !(parcela > 0)) return null;
  const prox = parcelasPorMes(gastos, eu, k, 1)[0];
  return `${Maiuscula(nomeMes(prox.k))} passa a ter ${brl(centavos(prox.v + parcela))} de parcelas.`;
}

/* "Pode gastar hoje": a sobra do mês pelos dias que faltam (hoje incluído), até a próxima entrada de renda de dia certo */
export function podeGastarHoje(sobra: number, hoje: string, fontes: Fonte[]): { porDia: number; dias: number; total: number; ate: string } {
  const k = `${hoje.slice(0, 8)}01`;
  const fim = diasNoMes(k),
    d = +hoje.slice(8, 10);
  const restantes = fim - d + 1;
  const proximas = fontes
    .filter(f => f.jeito !== 'cai')
    .flatMap(f => f.partes.map(p => ({ f, dia: diaDaParte(f, p, k) })))
    .filter(x => x.dia > hoje)
    .sort((a, b) => a.dia.localeCompare(b.dia));
  const prox = proximas[0];
  const dias = prox ? Math.round((deYmd(prox.dia).getTime() - deYmd(hoje).getTime()) / 864e5) : restantes;
  const porDia = sobra > 0 ? Math.floor((sobra / restantes) * 100) / 100 : 0;
  const nome = prox ? (/sal[aá]rio/i.test(prox.f.nome) ? 'o salário' : prox.f.nome.toLowerCase()) : null;
  return { porDia, dias, total: centavos(porDia * dias), ate: prox ? `${nome} do dia ${+prox.dia.slice(8, 10)}` : 'o fim do mês' };
}
