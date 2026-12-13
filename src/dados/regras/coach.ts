/* Finanças completa, lote 4 (telas m1, m2 e n4 aprovadas pelo Gus em 12/12/2026): a Mya como coach das dívidas e o negociar.
   Tudo por regra, sem a IA: a Mya só conversa (as perguntas e a rota saem daqui) e nunca indica banco, empréstimo ou investimento.
   Testado em __tests__/coach.test.ts. */
import { centavos } from './partes';
import { mesLivre, minimaDe, simular, somaDasMinimas, type Divida, type Ordem } from './dividas';
import { nomeMes } from '@/lib/datas';

/* ---------- negociar (n4) ---------- */
export type Proposta = { n?: number; v: number; av?: boolean };
export type Negocia = { q: boolean[]; p: Proposta[] };
export const PERGUNTAS_ANTES = ['Quanto pago no total, com juros?', 'Tem desconto para pagar à vista?', 'A parcela cabe no meu mês?'];
export const MAX_PROPOSTAS = 4;
export const LETRA = (i: number) => String.fromCharCode(65 + i);

export function lerNegocia(raw: unknown): Negocia {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const q = Array.isArray(o.q) ? PERGUNTAS_ANTES.map((_, i) => !!(o.q as unknown[])[i]) : PERGUNTAS_ANTES.map(() => false);
  const p = Array.isArray(o.p)
    ? (o.p as Record<string, unknown>[])
        .map(x => ({ n: Number(x?.n) || undefined, v: Number(x?.v) || 0, av: !!x?.av }))
        .filter(x => x.v > 0 && (x.av || (x.n ?? 0) >= 1))
        .slice(0, MAX_PROPOSTAS)
    : [];
  return { q, p };
}
export const totalDaProposta = (p: Proposta) => centavos(p.av ? p.v : (p.n ?? 1) * p.v);

export type Avaliada = Proposta & { total: number; cabe: boolean; selo: 'melhor' | 'mais cara' | 'não dá' | null };
/* folga: quanto dá por mês para esta dívida (a parcela de hoje + o que sobra no mês); reserva: o que dá para pagar à vista */
export function avaliarPropostas(ps: Proposta[], o: { folga: number; reserva: number }): { lista: Avaliada[]; frase: string | null; melhor: number } {
  const lista: Avaliada[] = ps.map(p => {
    const total = totalDaProposta(p);
    return { ...p, total, cabe: p.av ? p.v <= o.reserva : p.v <= o.folga, selo: null };
  });
  const cabem = lista.map((x, i) => ({ x, i })).filter(({ x }) => x.cabe);
  const melhor = cabem.length ? cabem.reduce((m, c) => (c.x.total < m.x.total ? c : m), cabem[0]).i : -1;
  lista.forEach((x, i) => (x.selo = !x.cabe ? 'não dá' : i === melhor ? 'melhor' : null));
  if (lista.length > 1) {
    const cara = lista.reduce((m, x, i) => (x.cabe && i !== melhor && (m < 0 || x.total > lista[m].total) ? i : m), -1);
    if (cara >= 0) lista[cara].selo = 'mais cara';
  }
  let frase: string | null = null;
  if (melhor >= 0) {
    const b = lista[melhor];
    const outras = lista.filter((_, i) => i !== melhor);
    const pior = outras.length ? outras.reduce((m, x) => (x.total > m.total ? x : m), outras[0]) : null;
    const brl = (v: number) => `R$ ${v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
    const sobra = centavos((b.av ? o.reserva : o.folga) - b.v);
    frase = `${pior && pior.total > b.total ? `A ${LETRA(melhor)} custa ${brl(pior.total - b.total)} a menos que a ${LETRA(lista.indexOf(pior))} e cabe` : `A ${LETRA(melhor)} cabe`} ${b.av ? 'na reserva' : 'no mês'}: ainda sobram ${brl(Math.max(0, sobra))}.`;
  } else if (lista.length) frase = 'Nenhuma proposta cabe hoje. Peça uma parcela menor ou mais vezes, e compare o total.';
  return { lista, frase, melhor };
}

/* ---------- a rota da Mya (m1/m2) ---------- */
/* o cartão no rotativo: cada R$ 100 que ficam custam juros% por mês; em 1 ano, viram */
export const custoDoRotativo = (juros: number) => ({ porMes: Math.round(juros), emUmAno: Math.round(100 * Math.pow(1 + juros / 100, 12)) });
/* juros de cartão rotativo (acima de 8% ao mês) */
export const ehRotativo = (d: Divida) => d.juros >= 8;

export type PassoDaRota = { titulo: string; texto: string; extra?: boolean };
const faixa = (k: string, de: number, ate: number) => {
  const a = nomeMes(mesLivre(k, de + 1)),
    b = nomeMes(mesLivre(k, ate));
  return de + 1 >= ate ? `${a[0].toUpperCase()}${a.slice(1)}` : `${a[0].toUpperCase()}${a.slice(1)} a ${b}`;
};

export function rotaDaMya(o: { k: string; dividas: Divida[]; porMes: number; ordem: Ordem; rotativo: boolean; parcelar: 'ja' | 'naosei' | 'nao' | null; extra: number }) {
  const brl = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
  const rota = simular(o.dividas, o.porMes, o.ordem);
  const passos: PassoDaRota[] = [];
  const primeira = o.dividas.find(d => d.id === rota.ordem[0]);
  if (o.rotativo && primeira && ehRotativo(primeira))
    passos.push({
      titulo: 'Esta semana',
      texto:
        o.parcelar === 'ja'
          ? `Compare o total do parcelamento da fatura com o rotativo de ${primeira.nome}. Se o total for menor, troque.`
          : 'Pergunte no app do banco o juro de parcelar a fatura. Se o total for menor que o rotativo, troque.',
    });
  else if (primeira) passos.push({ titulo: 'Este mês', texto: `Pague ${brl(rota.primeiro[primeira.id] || minimaDe(primeira))} em ${primeira.nome} e só a parcela nas outras.` });
  if (rota.meses != null) {
    let antes = 0;
    rota.ordem.forEach((id, i) => {
      const f = rota.fim.find(x => x.id === id);
      const d = o.dividas.find(x => x.id === id);
      if (!f || !d || f.mes <= antes) return;
      const resto = o.dividas.filter(x => x.id !== id && rota.ordem.indexOf(x.id) > i);
      const minimasDoResto = somaDasMinimas(resto);
      const vai = centavos(o.porMes - minimasDoResto);
      passos.push({
        titulo: faixa(o.k, antes, f.mes),
        texto: i === 0 && resto.length ? `Nas outras, só a parcela. O resto vai para ${d.nome}: ${brl(vai)} por mês.` : `O dinheiro de quem já acabou vai todo para ${d.nome}.`,
      });
      antes = f.mes;
    });
  }
  /* o dinheiro extra (13º, férias, restituição) na primeira da ordem: quanto antes e quanto a menos de juros */
  let comExtra: { meses: number; juros: number } | null = null;
  if (o.extra > 0 && primeira && rota.meses != null) {
    const ds = o.dividas.map(d => (d.id === primeira.id ? { ...d, saldo: Math.max(0, d.saldo - o.extra) } : d)).filter(d => d.saldo > 0);
    const r2 = ds.length ? simular(ds, o.porMes, o.ordem) : { meses: 0, juros: 0 };
    if (r2.meses != null) comExtra = { meses: rota.meses - r2.meses, juros: centavos(rota.juros - r2.juros) };
    if (comExtra && (comExtra.meses > 0 || comExtra.juros > 0))
      passos.push({
        titulo: 'Com o dinheiro extra',
        texto: `${brl(o.extra)} em ${primeira.nome}: ${comExtra.meses > 0 ? `livre ${comExtra.meses === 1 ? '1 mês' : `${comExtra.meses} meses`} antes e ` : ''}${brl(comExtra.juros)} a menos de juros.`,
        extra: true,
      });
  }
  const porque =
    o.ordem === 'juros'
      ? `Primeiro a de juros mais altos${primeira ? ` (${primeira.nome}, ${primeira.juros}% ao mês)` : ''}: cada real que sai dela para de render juros mais rápido. No fim, você paga menos.`
      : 'Primeiro a menor: ela acaba antes, e o dinheiro dela passa para a próxima. Ver uma dívida sumir ajuda a seguir.';
  return { rota, passos, porque };
}
