/* Dividir um gasto (bar, pizza, restaurante; gastoDiv* do PWA, js/gastos.js, como o Splitwise e o Tricount).
   Igual: o valor do gasto entre quem estava (o centavo que sobra fica com quem pagou). Por consumo: quanto cada um consumiu,
   com os 10% do garçom, e a soma vira o valor do gasto. Amigos de fora da casa entram pelo nome. A parte de quem mora na casa
   entra nos Acertos (quemDeve, em regras/dinheiro.ts). */
import { lerValor } from './compras';
import type { Gasto } from './dinheiro';
import { centavos } from './partes';

const escrito = (v: number) => v.toFixed(2).replace('.', ',');
export const FORA_MAX = 12;
export type FormDivGasto = { modo: '' | 'eq' | 'val'; quem: string[]; fora: { id: string; n: string }[]; valores: Record<string, string>; garcom: boolean };
export type ParteGasto = { u?: string; n?: string; k: string; c: number; v: number };
export const idCurto = () => Math.random().toString(36).slice(2, 10);

/* gasto gravado → campos da página (o dividido antes das partes vale igual entre os responsáveis) */
export function divGastoDoForm(g: Gasto | null, eu: string, responsaveis: string[]): FormDivGasto {
  const vazio: FormDivGasto = { modo: '', quem: [eu], fora: [], valores: {}, garcom: false };
  if (!g) return vazio;
  const sp = g.split_parts as { m?: string; t?: number; p?: { u?: string | null; n?: string; v: number }[] } | null | undefined;
  const ps: { u?: string | null; n?: string; v: number }[] = Array.isArray(sp?.p) ? sp!.p! : g.split ? responsaveis.map(u => ({ u, v: centavos(Number(g.amount) / responsaveis.length) })) : [];
  if (!ps.length) return vazio;
  const modo = sp?.m === 'val' ? 'val' : 'eq',
    garcom = !!sp?.t,
    f: FormDivGasto = { modo, quem: [], fora: [], valores: {}, garcom };
  ps.forEach(p => {
    const k = p.u || idCurto();
    if (p.u) f.quem.push(p.u);
    else f.fora.push({ id: k, n: p.n ?? '' });
    if (modo === 'val') f.valores[k] = escrito(garcom ? centavos(Number(p.v) / 1.1) : Number(p.v));
  });
  return f;
}

/* quem da casa pode entrar: no "Só eu", só você (a divisão fica com os amigos de fora) */
const daCasa = (f: FormDivGasto, eu: string, responsaveis: string[], soEu: boolean) => (soEu ? [eu] : [eu, ...responsaveis.filter(u => u !== eu)]).filter(u => f.quem.includes(u));

export function calcDivGasto(f: FormDivGasto, valor: number | null, eu: string, responsaveis: string[], soEu: boolean) {
  if (!f.modo) return null;
  const chaves: Omit<ParteGasto, 'c' | 'v'>[] = [...daCasa(f, eu, responsaveis, soEu).map(u => ({ u, k: u })), ...f.fora.map(o => ({ n: o.n, k: o.id }))];
  if (f.modo === 'eq') {
    const T = valor ?? 0,
      n = chaves.length,
      cada = n ? Math.floor((T / n) * 100) / 100 : 0;
    return { parts: chaves.map((p, i) => ({ ...p, c: 0, v: centavos(cada + (i === 0 ? T - cada * n : 0)) })), total: T, base: T };
  }
  const gorjeta = f.garcom ? 1.1 : 1,
    parts = chaves.map(p => {
      const c = lerValor(f.valores[p.k] ?? '') ?? 0;
      return { ...p, c, v: centavos(c * gorjeta) };
    });
  return { parts, base: centavos(parts.reduce((s, p) => s + p.c, 0)), total: centavos(parts.reduce((s, p) => s + p.v, 0)) };
}

export const divGastoValor = (f: FormDivGasto, valor: number | null, eu: string, responsaveis: string[], soEu: boolean) => {
  const dc = calcDivGasto(f, valor, eu, responsaveis, soEu);
  return dc ? `${dc.parts.length} ${dc.parts.length === 1 ? 'pessoa' : 'pessoas'}` : 'Não';
};

/* → o que gravar no gasto (split, split_parts e, por consumo, o valor), ou o erro em texto */
export function divGastoParaGravar(f: FormDivGasto, valor: number | null, eu: string, responsaveis: string[], soEu: boolean, moradores: number) {
  const dc = calcDivGasto(f, valor, eu, responsaveis, soEu);
  if (!dc) return { split: false, split_parts: null, valor };
  if (dc.parts.length < 2) return 'Na divisão, escolha pelo menos duas pessoas, ou toque em Não.';
  if (dc.parts.some(p => !(p.v > 0)))
    return f.modo === 'val' ? 'Na divisão, falta a parte de alguém: escreva quanto cada um consumiu.' : 'Escreva o valor da conta para dividir.';
  return {
    split: !soEu && moradores > 1 && dc.parts.some(p => p.u && p.u !== eu),
    split_parts: { m: f.modo, t: f.modo === 'val' && f.garcom ? 1 : 0, p: dc.parts.map(p => (p.u ? { u: p.u, v: p.v } : { n: p.n, v: p.v })) },
    valor: f.modo === 'val' ? dc.total : valor,
  };
}

/* dividir pela renda (Finanças à altura do nome, Gus 06/12/2026: o jeito mais comum dos casais na planilha): a porcentagem de cada um
   é a parte dele na soma das rendas anotadas (em reais); quem não anotou a renda fica sem parte. Fica gravado como %, com a renda de
   hoje: a renda mudou, toque de novo. null quando ninguém, ou só uma pessoa, tem renda */
export function pctPelaRenda(quem: string[], renda: (u: string) => number | null): Record<string, string> | null {
  const r = quem.map(u => ({ u, v: Math.max(0, renda(u) || 0) }));
  const soma = r.reduce((s, x) => s + x.v, 0);
  if (!(soma > 0) || r.filter(x => x.v > 0).length < 2) return null;
  const pcts = r.map(x => ({ u: x.u, p: Math.floor((x.v / soma) * 1000) / 10 }));
  const falta = Math.round((100 - pcts.reduce((s, x) => s + x.p, 0)) * 10) / 10;
  pcts[0].p = Math.round((pcts[0].p + falta) * 10) / 10;
  return Object.fromEntries(pcts.map(x => [x.u, String(x.p).replace('.', ',')]));
}
