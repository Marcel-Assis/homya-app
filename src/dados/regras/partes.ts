/* As contas pequenas que Dinheiro e Hoje usam juntos (num arquivo à parte para os dois não se importarem em ciclo):
   centavos, o dólar e o euro em real (toBRL) e as partes da conta dividida entre moradores (splitRows). */
import type { Conta } from './hoje';
import type { Cotacao, DadosDinheiro, ParteConta } from './dinheiro';

export const centavos = (v: number) => Math.round(v * 100) / 100;

export const ehDividida = (c: Conta) => !c.private && !!(c.split && Array.isArray(c.split.parts) && c.split.parts.length > 1);

/* dólar e euro em real, pela cotação do dia (toBRL); sem cotação, null */
export const MOEDAS: Record<string, string> = { USD: 'US$', EUR: '€' };
export const emReal = (v: number | null | undefined, moeda: string | null | undefined, q: Cotacao | null) => {
  if (v == null) return null;
  if (!moeda || !MOEDAS[moeda]) return Number(v);
  const x = q?.[moeda as keyof Cotacao];
  return x ? centavos(Number(v) * x) : null;
};

/* ---------- conta dividida entre moradores (splitRows) ---------- */
export function partesPagas(c: Conta, k: string, ps: ParteConta[]) {
  const por: Record<string, number> = {};
  let soma = 0;
  for (const x of ps)
    if (x.bill_id === c.id && String(x.month).slice(0, 10) === k) {
      por[x.user_id] = centavos((por[x.user_id] || 0) + Number(x.amount));
      soma += Number(x.amount);
    }
  return { por, soma: centavos(soma) };
}
export type ParteDe = { u: string; deve: number | null; pagou: number; falta: number | null; extra?: boolean };
/* a parte de cada um no mês: deve null = ainda não disse; nas partes iguais, os centavos que sobram ficam com o primeiro */
export function partesDaConta(c: Conta, k: string, total: number, d: Pick<DadosDinheiro, 'partes' | 'membros' | 'cotacao'>) {
  if (!ehDividida(c)) return null;
  const sp = c.split as { mode?: string; parts: { u: string; v?: number | null }[] };
  const pts = sp.parts.filter(p => d.membros.some(m => m.user_id === p.u)),
    n = pts.length || 1,
    { por, soma } = partesPagas(c, k, d.partes);
  const igual = Math.floor((total / n) * 100) / 100,
    resto = centavos(total - igual * n);
  const linhas: ParteDe[] = pts.map((p, i) => {
    const deve =
      sp.mode === 'eq'
        ? centavos(igual + (i === 0 ? resto : 0))
        : p.v == null
          ? null
          : centavos(sp.mode === 'pct' ? (total * Number(p.v)) / 100 : c.currency ? (emReal(p.v, c.currency, d.cotacao) ?? 0) : Number(p.v));
    const pagou = por[p.u] || 0;
    return { u: p.u, deve, pagou, falta: deve == null ? null : centavos(deve - pagou) };
  });
  Object.keys(por).forEach(u => {
    if (!linhas.some(r => r.u === u) && d.membros.some(m => m.user_id === u)) linhas.push({ u, deve: 0, pagou: por[u], falta: centavos(-por[u]), extra: true });
  });
  const conhecido = linhas.reduce((s, r) => s + (r.deve || 0), 0),
    abertas = linhas.filter(r => r.deve == null && !r.extra).length;
  return { linhas, soma, total, falta: centavos(total - soma), sobra: sp.mode !== 'eq' && !abertas ? centavos(total - conhecido) : 0, abertas };
}
