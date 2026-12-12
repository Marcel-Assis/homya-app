/* Finanças completa, lote 3 (telas c2, c3 e c4 aprovadas pelo Gus em 12/12/2026): o mês flexível. Regras sem tela, testadas em
   __tests__/mes-flexivel.test.ts.
   - Imprevisto: de onde tirar o valor, na ordem que menos dói: cortar os limites dos desejos (até metade do que ainda sobra em cada
     um), usar a reserva, pausar o extra da dívida só neste mês. As chaves começam ligadas só até cobrir o valor.
   - Calendário do dinheiro: entradas (as partes da renda, no dia certo) e saídas (as contas, no vencimento) dia a dia, o saldo do
     mês acumulado e o dia que aperta (o saldo fica abaixo de zero antes da próxima entrada).
   - Virada do mês: como cada limite fechou e os limites sugeridos para o mês novo, sem mudar o total (quem passou sobe para perto
     do real, arredondado de 50 em 50; quem sobrou cobre a diferença). */
import { centavos } from './partes';

/* ---------- imprevisto ---------- */
export type Corte = { id: string; titulo: string; detalhe: string; v: number; tipo: 'limite' | 'reserva' | 'pausa'; c?: string; novo?: number };

export function deOndeTirar(o: {
  valor: number;
  limites: { c: string; nome: string; L: number; gasto: number }[];
  reserva: { tem: number } | null;
  extraDivida: number;
  brl: (v: number) => string;
}): Corte[] {
  const l: Corte[] = [];
  for (const x of o.limites) {
    const sobra = centavos(x.L - x.gasto);
    const v = Math.floor(Math.max(0, sobra) / 2 / 10) * 10;
    if (v >= 10) l.push({ id: `l:${x.c}`, titulo: `Cortar ${x.nome.toLowerCase()}`, detalhe: `limite de ${o.brl(x.L)} para ${o.brl(centavos(x.L - v))}`, v, tipo: 'limite', c: x.c, novo: centavos(x.L - v) });
  }
  l.sort((a, b) => b.v - a.v);
  if (o.reserva && o.reserva.tem > 0) l.push({ id: 'reserva', titulo: 'Usar a reserva', detalhe: '', v: centavos(o.reserva.tem), tipo: 'reserva' });
  if (o.extraDivida > 0) l.push({ id: 'pausa', titulo: 'Pausar o extra da dívida', detalhe: 'só neste mês', v: centavos(o.extraDivida), tipo: 'pausa' });
  return l;
}

/* as chaves que começam ligadas: na ordem, até cobrir; a última usa só o que falta (no limite, arredondado de 10 em 10) */
export function ligadasAteCobrir(cortes: Corte[], valor: number): Record<string, number> {
  const r: Record<string, number> = {};
  let falta = valor;
  for (const c of cortes) {
    if (falta <= 0) break;
    const v = c.tipo === 'limite' ? Math.min(c.v, Math.ceil(falta / 10) * 10) : Math.min(c.v, falta);
    r[c.id] = centavos(v);
    falta = centavos(falta - v);
  }
  return r;
}

/* quanto uma chave usa ao ligar: o que falta para cobrir (no limite, de 10 em 10), até o máximo dela */
export function usoAoLigar(c: Corte, falta: number): number {
  if (falta <= 0) return c.v;
  return c.tipo === 'limite' ? Math.min(c.v, Math.ceil(falta / 10) * 10) : Math.min(c.v, centavos(falta));
}

export const coberto = (usado: Record<string, number>) => centavos(Object.values(usado).reduce((t, v) => t + v, 0));

/* ---------- calendário ---------- */
export type Movimento = { dia: string; nome: string; v: number }; // v > 0 entra, v < 0 sai
export type Dia = { dia: string; saldo: number; movs: Movimento[] };

export function diaADia(k: string, movs: Movimento[], fim: number): Dia[] {
  const l: Dia[] = [];
  let saldo = 0;
  for (let d = 1; d <= fim; d++) {
    const dia = `${k.slice(0, 8)}${String(d).padStart(2, '0')}`;
    const m = movs.filter(x => x.dia === dia).sort((a, b) => b.v - a.v);
    saldo = centavos(saldo + m.reduce((t, x) => t + x.v, 0));
    l.push({ dia, saldo, movs: m });
  }
  return l;
}

/* o dia que aperta: o primeiro dia com o saldo abaixo de zero, a conta que puxou e quantos dias antes da próxima entrada */
export function diaQueAperta(dias: Dia[]): { dia: string; saldo: number; conta: Movimento | null; antesDe: { dia: string; nome: string; dias: number } | null } | null {
  const i = dias.findIndex(d => d.saldo < 0);
  if (i < 0) return null;
  const d = dias[i];
  const conta = d.movs.filter(m => m.v < 0).sort((a, b) => a.v - b.v)[0] ?? null;
  const j = dias.findIndex((x, n) => n > i && x.movs.some(m => m.v > 0));
  const ent = j >= 0 ? dias[j].movs.find(m => m.v > 0)! : null;
  return { dia: d.dia, saldo: d.saldo, conta, antesDe: ent ? { dia: dias[j].dia, nome: ent.nome, dias: j - i } : null };
}

/* ---------- virada do mês ---------- */
export type Fechou = { c: string; nome: string; L: number; gasto: number; passou: number };
export const arred50 = (v: number) => Math.ceil(v / 50) * 50;

export function limitesSugeridos(fechou: Fechou[]): { c: string; nome: string; de: number; para: number }[] {
  const subir = fechou.filter(f => f.passou > 0).map(f => ({ ...f, para: Math.min(arred50(f.gasto), arred50(f.L * 1.5)) }));
  let precisa = subir.reduce((t, f) => t + (f.para - f.L), 0);
  const descer = fechou
    .filter(f => f.passou <= 0 && f.L - f.gasto >= 50)
    .sort((a, b) => b.L - b.gasto - (a.L - a.gasto))
    .map(f => {
      const pode = Math.floor((f.L - f.gasto) / 50) * 50;
      const tira = Math.min(pode, Math.max(0, precisa));
      precisa -= tira;
      return { ...f, para: f.L - tira };
    })
    .filter(f => f.para !== f.L);
  /* sem de onde cobrir, sobe só até onde dá (o total do mês não muda) */
  if (precisa > 0) {
    let sobra = precisa;
    for (const f of [...subir].reverse()) {
      const volta = Math.min(sobra, f.para - f.L);
      f.para -= volta;
      sobra -= volta;
    }
  }
  return [...subir, ...descer].filter(f => f.para !== f.L).map(f => ({ c: f.c, nome: f.nome, de: f.L, para: f.para }));
}
