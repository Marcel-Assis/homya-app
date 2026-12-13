/* O caminho para sair das dívidas (Finanças completa, lote 1, Gus 12/12/2026: "ajudar a sair das dívidas de verdade").
   Regras sem tela, testadas em __tests__/dividas-rota.test.ts. Tudo por conta, sem a Mya e sem indicar banco, empréstimo ou
   investimento.
   A conta, mês a mês: cada dívida cresce pelos juros do mês; paga-se primeiro a parcela mínima de todas e o que sobra do valor
   que a pessoa disse que dá por mês vai inteiro para a primeira da ordem (juros mais altos primeiro ou a menor primeiro). Quando
   uma acaba, o que ia para ela passa para a próxima. Os juros e a parcela mínima moram em goals.cfg (juros: % ao mês,
   minimo: R$ por mês); o saldo é o que falta da dívida (alvo menos o que já foi pago). */
import { centavos } from './partes';
import { nomeMes, somarMeses } from '@/lib/datas';

export type Ordem = 'juros' | 'menor';
export type Divida = { id: string; nome: string; saldo: number; juros: number; minimo: number };
export type Rota = {
  /* em quantos meses todas acabam (null: não acaba em 50 anos, como só a mínima de um cartão de juros altos) */
  meses: number | null;
  juros: number;
  /* o mês (aaaa-mm-01) em que cada dívida acaba, na ordem em que acabam */
  fim: { id: string; nome: string; mes: number }[];
  /* a ordem do extra */
  ordem: string[];
  /* quanto vai para cada dívida no primeiro mês (o "próximo passo") */
  primeiro: Record<string, number>;
};

const LIMITE = 600;

/* a ordem: juros mais altos primeiro (o que custa menos no fim) ou a menor primeiro (a que acaba antes e anima) */
export function ordenar(ds: Divida[], ordem: Ordem): Divida[] {
  return [...ds].sort((a, b) => (ordem === 'juros' ? b.juros - a.juros || a.saldo - b.saldo : a.saldo - b.saldo || b.juros - a.juros) || a.nome.localeCompare(b.nome));
}

/* a mínima de verdade: sem mínima escrita, 3% do saldo (o costume do rotativo), pelo menos R$ 20 */
export const minimaDe = (d: Divida) => centavos(Math.min(d.saldo, d.minimo > 0 ? d.minimo : Math.max(20, d.saldo * 0.03)));
export const somaDasMinimas = (ds: Divida[]) => centavos(ds.reduce((s, d) => s + minimaDe(d), 0));

export function simular(ds0: Divida[], porMes: number, ordem: Ordem): Rota {
  const ordemIds = ordenar(ds0, ordem).map(d => d.id);
  const ds = ordenar(ds0, ordem).map(d => ({ ...d, s: d.saldo, min: minimaDe(d) }));
  const fim: Rota['fim'] = [];
  const primeiro: Record<string, number> = {};
  let juros = 0;
  let m = 0;
  while (ds.some(d => d.s > 0.005) && m < LIMITE) {
    m++;
    // os juros do mês
    for (const d of ds)
      if (d.s > 0) {
        const j = centavos((d.s * d.juros) / 100);
        d.s = centavos(d.s + j);
        juros += j;
      }
    // as mínimas e, depois, o extra pela ordem
    let caixa = Math.max(porMes, ds.filter(d => d.s > 0).reduce((s, d) => s + Math.min(d.s, d.min), 0));
    const pago: Record<string, number> = {};
    for (const d of ds)
      if (d.s > 0) {
        const p = Math.min(d.s, d.min, caixa);
        d.s = centavos(d.s - p);
        caixa = centavos(caixa - p);
        pago[d.id] = p;
      }
    for (const d of ds)
      if (d.s > 0 && caixa > 0) {
        const p = Math.min(d.s, caixa);
        d.s = centavos(d.s - p);
        caixa = centavos(caixa - p);
        pago[d.id] = centavos((pago[d.id] || 0) + p);
      }
    if (m === 1) Object.assign(primeiro, pago);
    for (const d of ds) if (d.s <= 0.005 && !fim.some(f => f.id === d.id)) fim.push({ id: d.id, nome: d.nome, mes: m });
  }
  const acabou = !ds.some(d => d.s > 0.005);
  return { meses: acabou ? m : null, juros: centavos(juros), fim, ordem: ordemIds, primeiro };
}

/* a comparação do selo verde: quantos meses antes e quantos reais a menos de juros do que pagando só as mínimas */
export function ganhoSobreAMinima(ds: Divida[], porMes: number, ordem: Ordem): { meses: number | null; juros: number } | null {
  const com = simular(ds, porMes, ordem),
    so = simular(ds, somaDasMinimas(ds), ordem);
  if (com.meses == null) return null;
  if (so.meses == null) return { meses: null, juros: 0 };
  const meses = so.meses - com.meses,
    juros = centavos(so.juros - com.juros);
  return meses > 0 || juros > 0 ? { meses: Math.max(0, meses), juros: Math.max(0, juros) } : null;
}

/* a dívida que nunca acaba pagando só a mínima: os juros do mês comem a parcela (o aviso "Só o mínimo do cartão?") */
export const nuncaAcaba = (d: Divida) => d.saldo > 0 && (d.saldo * d.juros) / 100 >= minimaDe(d) - 0.005;

/* o mês em que fica livre ("outubro de 2027") contando a partir do mês k (o primeiro mês pago é k) */
export const mesLivre = (k: string, meses: number) => somarMeses(k, meses - 1);
export const nomeDoMesLivre = (k: string, meses: number) => {
  const f = mesLivre(k, meses);
  return `${nomeMes(f)} de ${f.slice(0, 4)}`;
};
/* era "dez/28"; agora a data sai por extenso em todo lugar, como no resto do app (pente fino de UX, Gus 13/12/2026) */
export const mesLivreCurto = nomeDoMesLivre;

/* o controle deslizante vai da soma das mínimas até um teto que faça sentido (o dobro, ou o que acaba tudo em 3 meses) */
export function faixaDoDeslizar(ds: Divida[]): { min: number; max: number; passo: number } {
  const min = Math.ceil(somaDasMinimas(ds));
  const total = ds.reduce((s, d) => s + d.saldo, 0);
  const max = Math.max(min + 50, Math.ceil(Math.min(Math.max(min * 3, 300), total / 3 + min)));
  const passo = max - min > 2000 ? 50 : max - min > 500 ? 10 : 5;
  return { min, max: Math.ceil(max / passo) * passo, passo };
}

/* quanto vai para as dívidas por mês em toda tela (Dívidas, o cartão de Finanças, o check-up, o resumo do Plus): o que a pessoa
   escolheu no deslizar, ou, antes de escolher, o mesmo valor sugerido que a página Dívidas mostra (30% acima das mínimas, no passo
   do deslizar). Antes, a página dizia "livre em dez/2028" e o cartão de Finanças, com só as mínimas, "set/29" (pente fino, 13/12/2026) */
export function porMesDaRota(ds: Divida[], salvo: unknown): number {
  const f = faixaDoDeslizar(ds);
  const v = Number(salvo) || 0;
  // o escolhido nunca é cortado pelo teto do deslizar (que desce quando uma dívida acaba): só sobe até as mínimas
  if (v > 0) return Math.max(f.min, v);
  return Math.min(f.max, Math.ceil((f.min * 1.3) / f.passo) * f.passo);
}

/* os juros e a mínima guardados em goals.cfg (o que a pessoa escreveu; vazio fica 0, e a mínima cai no costume) */
export function cfgDaDivida(cfg: Record<string, unknown> | null | undefined): { juros: number; minimo: number; dia: number | null } {
  const num = (x: unknown) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) : 0);
  const dia = Math.round(Number(cfg?.dia));
  return { juros: num(cfg?.juros), minimo: num(cfg?.minimo), dia: dia >= 1 && dia <= 31 ? dia : null };
}

/* a faixa colorida da linha do tempo: a primeira da ordem em erro, a segunda em alerta, as outras em ok */
export const tomDaOrdem = (i: number): 'erro' | 'alerta' | 'ok' => (i === 0 ? 'erro' : i === 1 ? 'alerta' : 'ok');
