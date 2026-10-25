/* As páginas dedicadas de Dinheiro (Gus, 25/10), sem tela e sem rede (testado em __tests__/paginas-dinheiro.test.ts):
   o histórico de uma conta (cada mês: quanto, quem pagou, em dia ou atrasada), os gastos por categoria, a evolução do que saiu
   mês a mês (com a comparação, onde mais subiu e a média por dia) e o saldo de um objetivo mês a mês, com a previsão de quando
   chega. O livre é o que aconteceu (os últimos 3 meses); o resto é o acompanhamento do Homya Plus. */
import { diasNoMes, mesChave, somarMeses, deYmd } from '@/lib/datas';
import { contaNoMes, vencimento, type Conta, type Pagamento } from './hoje';
import { centavos, ehDividida } from './partes';
import { extratoDoMes, fixoEm, mesDinheiro, pagamentoDe, paga, type DadosDinheiro, type LinhaExtrato, type Vista } from './dinheiro';
import type { Vez } from './guardar';

/* o Grátis vê os últimos 3 meses (o de agora e os 2 antes) */
export const MESES_LIVRES = 3;

/* um mês da conta: o valor (o pago, ou o de costume), quem pagou e em que dia, e se foi em dia */
export type MesDaConta = { k: string; v: number | null; paga: boolean; quem: string | null; dia: string | null; venc: string; emDia: boolean | null; parcial?: number };
export function historicoDaConta(c: Conta, ps: Pagamento[], partes: DadosDinheiro['partes'], k: string, hoje: string, meses = 12): MesDaConta[] {
  const out: MesDaConta[] = [];
  for (let i = 0; i < meses; i++) {
    const m = somarMeses(k, -i);
    if (!contaNoMes(c, m, ps)) continue;
    const p = pagamentoDe(c, m, ps),
      venc = vencimento(c, m);
    if (paga(p)) {
      const dia = p!.paid_on ? String(p!.paid_on).slice(0, 10) : null;
      out.push({ k: m, v: Number(p!.amount), paga: true, quem: p!.paid_by, dia, venc, emDia: dia ? dia <= venc : null });
      continue;
    }
    // a dividida sem o pagamento inteiro: o que as partes já somam
    const soma = ehDividida(c) ? centavos(partes.filter(x => x.bill_id === c.id && String(x.month).slice(0, 10) === m).reduce((s, x) => s + Number(x.amount), 0)) : 0;
    const fixo = !c.variable && c.amount != null ? fixoEm(c, m) : null;
    out.push({ k: m, v: fixo, paga: false, quem: null, dia: null, venc, emDia: venc < hoje ? false : null, parcial: soma || undefined });
  }
  return out;
}

/* o ano da conta (o acompanhamento do Plus): a média e o total do que foi pago, e quanto variou (o menor e o maior) */
export function anoDaConta(h: MesDaConta[]) {
  const pagos = h.filter(x => x.paga && x.v != null).map(x => x.v!);
  if (!pagos.length) return null;
  const total = centavos(pagos.reduce((s, v) => s + v, 0));
  return { total, media: centavos(total / pagos.length), menor: Math.min(...pagos), maior: Math.max(...pagos), n: pagos.length };
}

/* o que saiu no mês, numa visão: o extrato e as categorias (todas, sem juntar em Outros), da maior para a menor */
export function saiuDoMes(d: DadosDinheiro, k: string, eu: string, hoje: string, vista: Vista) {
  const E = extratoDoMes(d, mesDinheiro(d, k, eu, hoje, false, vista), eu);
  const por: Record<string, { v: number; n: number }> = {};
  E.saiu.forEach(x => {
    const c = x.c || 'Outros';
    por[c] = { v: centavos((por[c]?.v || 0) + x.v), n: (por[c]?.n || 0) + 1 };
  });
  const categorias = Object.entries(por)
    .map(([c, x]) => ({ c, ...x }))
    .sort((a, b) => b.v - a.v);
  return { E, categorias };
}
export type SaiuDoMes = ReturnType<typeof saiuDoMes>;

/* as linhas de uma categoria no mês, a mais nova em cima */
export const linhasDaCategoria = (E: SaiuDoMes['E'], c: string): LinhaExtrato[] =>
  E.saiu.filter(x => (x.c || 'Outros') === c).sort((a, b) => (b.d || '9').localeCompare(a.d || '9') || String(b.at ?? '').localeCompare(String(a.at ?? '')));

/* os dias que já contam no mês: o mês de agora até hoje; os de antes, inteiros */
export function diasContados(k: string, hoje: string) {
  if (k > mesChave(deYmd(hoje))) return 0;
  return k === mesChave(deYmd(hoje)) ? deYmd(hoje).getDate() : diasNoMes(k);
}

/* a evolução (★ Plus): o que saiu nos últimos n meses (todas as categorias, ou só uma), a média dos meses de antes, a comparação
   com o mês passado, a categoria que mais subiu e a média por dia do mês aberto */
export function evolucaoDosGastos(d: DadosDinheiro, k: string, eu: string, hoje: string, vista: Vista, n = 5, cat?: string) {
  const meses = Array.from({ length: n }, (_, i) => somarMeses(k, i - n + 1));
  const S = meses.map(m => saiuDoMes(d, m, eu, hoje, vista));
  const valor = (s: SaiuDoMes) => (cat ? (s.categorias.find(x => x.c === cat)?.v ?? 0) : s.E.totalSaiu);
  const barras = meses.map((m, i) => ({ k: m, v: valor(S[i]) }));
  const agora = barras[n - 1].v,
    antes = n > 1 ? barras[n - 2].v : 0;
  const antigos = barras.slice(0, -1).filter(x => x.v > 0);
  const media = antigos.length ? centavos(antigos.reduce((s, x) => s + x.v, 0) / antigos.length) : 0;
  let subiu: { c: string; mais: number } | null = null;
  if (!cat && n > 1) {
    const ant = Object.fromEntries(S[n - 2].categorias.map(x => [x.c, x.v]));
    for (const x of S[n - 1].categorias) {
      const mais = centavos(x.v - (ant[x.c] || 0));
      if (mais > 0 && (!subiu || mais > subiu.mais)) subiu = { c: x.c, mais };
    }
  }
  const dias = diasContados(k, hoje);
  return { barras, media, agora, antes, dif: centavos(agora - antes), subiu, porDia: dias ? centavos(agora / dias) : 0 };
}

/* o saldo de um objetivo no fim de cada mês (★ Plus), dos n meses até k */
export function saldoPorMes(log: Vez[], k: string, n = 6) {
  return Array.from({ length: n }, (_, i) => {
    const m = somarMeses(k, i - n + 1),
      fim = somarMeses(m, 1);
    return { k: m, v: centavos(log.filter(x => x.dia < fim).reduce((s, x) => s + x.v, 0)) };
  });
}

/* quando chega (★ Plus): no ritmo dos últimos 3 meses, ou num valor por mês que a pessoa simula; null quando não anda */
export function quandoChega(falta: number, log: Vez[], k: string, porMes?: number | null) {
  if (falta <= 0) return { meses: 0, k, porMes: porMes ?? 0 };
  const desde = somarMeses(k, -2);
  const ritmo = porMes ?? centavos(log.filter(x => x.dia >= desde).reduce((s, x) => s + x.v, 0) / MESES_LIVRES);
  if (!(ritmo > 0)) return null;
  const meses = Math.ceil(falta / ritmo);
  return meses > 600 ? null : { meses, k: somarMeses(k, meses), porMes: ritmo };
}
