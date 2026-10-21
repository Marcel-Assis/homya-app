/* Dinheiro, sem tela e sem rede (testado em __tests__/dinheiro.test.ts). As mesmas contas do PWA (js/bills.js e js/gastos.js),
   na visão "Tudo": o valor de cada conta no mês (billAmt), as contas que valem no mês (billApplies), as atrasadas de meses
   anteriores (billsAtrasadas), o que entrou e o que saiu (monthMoney) e a sobra do mês (monthTot). O "livre para gastar hoje"
   é a sobra do mês dividida pelos dias que faltam, contando hoje: o número que responde "posso gastar?".
   Ainda fora (chegam na segunda parte da fase 3): o carro, a conta em dólar ou euro (fica sem valor) e as partes da conta dividida. */
import { deYmd, diaLocal, diasNoMes, mesChave, somarDias, somarMeses } from '@/lib/datas';
import type { Compra } from './compras';
import { contaNoMes, vencimento, type Conta, type Membro, type Pagamento } from './hoje';

export type Renda = { user_id: string; amount: number; shared: boolean; currency: string | null; months: Record<string, number> | null };
export type Extra = { id: string; user_id: string; title: string; amount: number; currency: string | null; month: string; recurring: boolean; private: boolean };
export type Gasto = { id: string; user_id: string; title: string; amount: number; category: string | null; day: string; private: boolean; bill_id: string | null; created_at?: string };
export type Aporte = { user_id: string; amount: number };
export type ContaDin = Conta;

export type DadosDinheiro = {
  contas: ContaDin[];
  pagamentos: Pagamento[];
  idas: Compra[];
  gastos: Gasto[];
  rendas: Renda[];
  extras: Extra[];
  aportes: Aporte[];
  membros: Membro[];
};

export const centavos = (v: number) => Math.round(v * 100) / 100;
export const paga = (p?: Pagamento) => !!p && p.paid !== false;
export const pagamentoDe = (c: Conta, k: string, ps: Pagamento[]) => ps.find(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k);
/* com que mês comparar: o anterior; na anual, o mesmo mês do ano passado */
export const mesAntes = (c: Conta, k: string) => somarMeses(k, c.yearly ? -12 : -1);
const inicio = (c: Conta) => String(c.start_month ?? mesChave(new Date(c.created_at ?? Date.now()))).slice(0, 10);
export const parcelaNo = (c: Conta, k: string) => {
  if (!c.installments) return 0;
  const a = deYmd(inicio(c)), b = deYmd(k);
  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1;
};
export const ehDividida = (c: Conta) => !!(c.split && Array.isArray(c.split.parts) && c.split.parts.length > 1);

/* o valor fixo de um mês: amount_hist guarda os valores antigos ([{ to, v }]: v vale nos meses antes de "to"), então mudar o valor
   não muda os meses passados ainda sem pagamento (fixedAt) */
export function fixoEm(c: ContaDin, k: string) {
  const h = (Array.isArray(c.amount_hist) ? c.amount_hist : []).filter(x => k < String(x.to).slice(0, 10)).sort((x, y) => String(x.to).localeCompare(String(y.to)))[0];
  return h ? Number(h.v) : Number(c.amount);
}

/* fatura do cartão: o gasto "pago com" a conta do tipo Cartão soma na fatura, que fecha 7 dias antes do vencimento */
const faturaFecha = (c: Conta, k: string) => somarDias(vencimento(c, k), -7);
function faturaDe(c: Conta, dia: string) {
  let k = dia.slice(0, 8) + '01';
  for (let i = 0; i < 3 && dia > faturaFecha(c, k); i++) k = somarMeses(k, 1);
  return k;
}
const gastosDaFatura = (c: Conta, k: string, gs: Gasto[]) => gs.filter(x => x.bill_id === c.id && faturaDe(c, x.day) === k);
export const gastoNoCartao = (x: Gasto, contas: Conta[]) => !!x.bill_id && contas.some(c => c.id === x.bill_id);

export type Valor = { v: number; est: boolean; nada?: boolean; fatura?: number };
/* o valor do mês (billAmt): o anotado ou pago; a fatura do cartão; o fixo; nas que variam, o do mês anterior como estimativa */
export function valorDoMes(c: ContaDin, k: string, ps: Pagamento[], gs: Gasto[], hoje: string): Valor {
  const e = pagamentoDe(c, k, ps);
  if (e) return { v: Number(e.amount), est: false };
  const fg = c.category === 'Cartão' && gs.length ? gastosDaFatura(c, k, gs) : [];
  if (fg.length) {
    const g = centavos(fg.reduce((s, x) => s + Number(x.amount), 0));
    return { v: !c.variable && c.amount != null ? Math.max(g, fixoEm(c, k)) : g, est: hoje <= faturaFecha(c, k), fatura: fg.length };
  }
  if (!c.variable && c.amount != null) return c.currency ? { v: 0, est: true, nada: true } : { v: fixoEm(c, k), est: false };
  const ant = pagamentoDe(c, mesAntes(c, k), ps);
  return ant ? { v: Number(ant.amount), est: true } : { v: 0, est: true, nada: true };
}

/* as contas do mês, pelo dia do vencimento (billsFor); a "só eu" de outra pessoa o banco já não entrega */
export const contasDoMes = (contas: ContaDin[], k: string, ps: Pagamento[]) =>
  contas.filter(c => contaNoMes(c, k, ps)).sort((a, b) => a.due_day - b.due_day || a.title.localeCompare(b.title));

/* as atrasadas de meses anteriores (billsAtrasadas): até 3 meses para trás, só nos meses em que a casa já marcava contas
   no Homya, e só o que venceu depois de a conta ser cadastrada */
export type Atrasada = { c: ContaDin; k: string; a: Valor; venc: string };
export function atrasadas(d: Pick<DadosDinheiro, 'contas' | 'pagamentos' | 'gastos'>, hoje: string): Atrasada[] {
  const agora = mesChave(deYmd(hoje)), out: Atrasada[] = [];
  for (let i = 3; i >= 1; i--) {
    const k = somarMeses(agora, -i);
    if (!d.pagamentos.some(p => String(p.month).slice(0, 10) === k)) continue;
    for (const c of contasDoMes(d.contas, k, d.pagamentos)) {
      const venc = vencimento(c, k);
      if (paga(pagamentoDe(c, k, d.pagamentos)) || venc < diaLocal(c.created_at ?? new Date().toISOString())) continue;
      out.push({ c, k, a: valorDoMes(c, k, d.pagamentos, d.gastos, hoje), venc });
    }
  }
  return out.sort((x, y) => x.venc.localeCompare(y.venc));
}

const rendaDoMes = (r: Renda | undefined, k: string) => (!r || r.currency ? 0 : k && r.months && r.months[k] != null ? Number(r.months[k]) : Number(r.amount) || 0);
const extrasDoMes = (xs: Extra[], k: string) => xs.filter(x => (x.recurring ? String(x.month).slice(0, 10) <= k : String(x.month).slice(0, 10) === k));
const comprasDoMes = (idas: Compra[], k: string) => {
  const fim = somarMeses(k, 1);
  return idas.filter(p => p.purchased_on >= k && p.purchased_on < fim);
};
const somaIdas = (l: Compra[]) => centavos(l.reduce((s, p) => s + Number(p.total || 0), 0));

/* o mês em dinheiro (monthMoney, visão Tudo). real: só o que foi anotado (o mês que passou), sem previsão */
export function mesDinheiro(d: DadosDinheiro, k: string, eu: string, hoje: string, real = false) {
  const lista = contasDoMes(d.contas, k, d.pagamentos);
  const pgs = lista.map(c => pagamentoDe(c, k, d.pagamentos));
  const vals = lista.map((c, i): Valor => (real && !pgs[i] ? { v: 0, est: false, nada: true } : valorDoMes(c, k, d.pagamentos, d.gastos, hoje)));
  const contas = centavos(vals.reduce((s, a) => s + a.v, 0));
  const idas = comprasDoMes(d.idas, k), mercado = somaIdas(idas);
  const pago = centavos(pgs.reduce((s, p) => s + (paga(p) ? Number(p!.amount) : 0), 0));
  // Guardar (a conta do objetivo de juntar dinheiro) não é gasto: sai da renda, mas fica à parte
  const guardar = centavos(lista.reduce((s, c, i) => s + (c.category === 'Guardar' ? vals[i].v : 0), 0));
  const priv = lista.reduce((s, c, i) => s + (c.private ? vals[i].v : 0), 0);
  // gastos do dia a dia: os do mês (os do cartão entram pela fatura); o "só eu" de outra pessoa o banco não entrega
  const gs = d.gastos.filter(x => x.day.slice(0, 7) === k.slice(0, 7) && (!x.private || x.user_id === eu) && !gastoNoCartao(x, d.contas));
  const gastos = centavos(gs.reduce((s, x) => s + Number(x.amount), 0)), gPriv = gs.reduce((s, x) => s + (x.private ? Number(x.amount) : 0), 0);
  // a renda: cada morador com a renda que a casa vê ou, se ela é "só eu", com o que disse que põe na casa; a sua "só eu" sem esse valor entra inteira
  const aporte = (uid: string) => Number(d.aportes.find(c => c.user_id === uid)?.amount) || 0;
  const minha = d.rendas.find(r => r.user_id === eu), minhaV = rendaDoMes(minha, k), meuAporte = aporte(eu);
  const minhaParte = !minha ? 0 : minha.shared ? minhaV : meuAporte || minhaV;
  const daCasa = (uid: string) => {
    const r = d.rendas.find(x => x.user_id === uid && x.shared);
    return r ? rendaDoMes(r, k) : aporte(uid);
  };
  const separa = !!minha && !minha.shared && meuAporte > 0; // renda "só eu" com valor para a casa: as contas só suas ficam na sua parte
  const xs = extrasDoMes(d.extras, k).filter(x => !x.currency && (!x.private || (x.user_id === eu && !separa)));
  const extra = centavos(xs.reduce((s, x) => s + Number(x.amount), 0));
  const renda = centavos(extra + d.membros.reduce((s, m) => s + (m.user_id === eu ? minhaParte : daCasa(m.user_id)), 0) + (d.membros.some(m => m.user_id === eu) ? 0 : minhaParte));
  const contasCasa = centavos(contas - (separa ? priv : 0) + gastos - (separa ? gPriv : 0));
  return { k, lista, pgs, vals, contas, pago, mercado, idas, gastos, gs, guardar, renda, extra, contasCasa, saiuCasa: centavos(contasCasa + mercado), est: vals.some(a => a.est && !a.nada) };
}
export type Mes = ReturnType<typeof mesDinheiro>;

/* o total do mês (monthTot): no mês que passou, só o anotado; no atual, o mercado ao menos igual ao deste mês até agora e ao do mês passado */
export function totalDoMes(d: DadosDinheiro, k: string, eu: string, hoje: string) {
  const agora = mesChave(deYmd(hoje)), passou = k < agora;
  const M = mesDinheiro(d, k, eu, hoje, passou); // no mês que passou, a conta sem lançamento não conta
  if (passou) return { M, passou, mercado: M.mercado, mercadoPrevisto: false, sobra: centavos(M.renda - M.saiuCasa), saiu: centavos(M.saiuCasa - M.guardar) };
  const mk = Math.max(M.mercado, somaIdas(comprasDoMes(d.idas, agora)), somaIdas(comprasDoMes(d.idas, somarMeses(agora, -1))));
  const dif = centavos(mk - M.mercado);
  return { M, passou, mercado: mk, mercadoPrevisto: dif > 0, sobra: centavos(M.renda - M.saiuCasa - dif), saiu: centavos(M.saiuCasa + dif - M.guardar) };
}

/* quanto falta pagar no mês (as contas sem pagamento, com valor) e quantas, mais as atrasadas de meses anteriores */
export function faltaPagar(M: Mes, velhas: Atrasada[]) {
  const abertas = M.lista.map((c, i) => ({ c, a: M.vals[i], p: M.pgs[i] })).filter(x => !paga(x.p));
  const v = centavos(abertas.reduce((s, x) => s + (x.a.nada ? 0 : x.a.v), 0) + velhas.reduce((s, x) => s + (x.a.nada ? 0 : x.a.v), 0));
  return { v, n: abertas.length + velhas.length, semValor: abertas.filter(x => x.a.nada).length, est: abertas.some(x => x.a.est && !x.a.nada) };
}

/* livre para gastar: a sobra do mês dividida pelos dias que faltam, contando hoje (só no mês de hoje e com renda informada) */
export function livreHoje(sobra: number, k: string, hoje: string) {
  if (mesChave(deYmd(hoje)) !== k) return null;
  const dias = diasNoMes(k) - deYmd(hoje).getDate() + 1;
  return { hoje: sobra > 0 ? Math.floor((sobra / dias) * 100) / 100 : 0, dias, ate: diasNoMes(k) };
}

/* o detalhe da linha da conta: o estado (a cor fica no texto) e uma coisa só: quem paga, a parcela ou o valor que falta anotar */
export function linhaDaConta(c: ContaDin, k: string, a: Valor, p: Pagamento | undefined, hoje: string, eu: string, membros: Membro[]) {
  const venc = vencimento(c, k), dia = +venc.slice(8), atrasada = !paga(p) && venc < hoje;
  const nome = (id: string | null) => (id === eu ? 'você' : membros.find(m => m.user_id === id)?.display_name ?? 'alguém');
  const estado: 'atrasado' | 'hoje' | 'normal' = atrasada ? 'atrasado' : !paga(p) && venc <= somarDias(hoje, 1) ? 'hoje' : 'normal';
  const quando = paga(p)
    ? membros.length > 1 ? `paga por ${nome(p!.paid_by)}` : 'paga'
    : atrasada ? (k.slice(0, 7) !== hoje.slice(0, 7) ? `venceu ${venc.slice(8)}/${venc.slice(5, 7)}` : `venceu dia ${dia}`)
      : venc === hoje ? 'vence hoje' : venc === somarDias(hoje, 1) ? 'vence amanhã' : `vence dia ${dia}`;
  const quem = !paga(p) && c.assigned_to && !c.private && membros.some(m => m.user_id === c.assigned_to) ? (c.assigned_to === eu ? 'para você' : `${nome(c.assigned_to)} paga`) : '';
  const mais = paga(p) ? '' : ehDividida(c) ? 'dividida' : quem || (c.installments ? `parcela ${parcelaNo(c, k)}/${c.installments}` : !c.recurring ? 'só este mês' : c.yearly ? 'todo ano' : a.nada && c.variable ? 'valor quando chegar' : a.fatura ? `${a.fatura} ${a.fatura === 1 ? 'gasto' : 'gastos'} na fatura` : '');
  return { detalhe: [quando, c.private ? 'só eu' : mais].filter(Boolean), estado };
}

/* pagar num toque só quando o valor é certo (fixo, em reais, sem divisão); o resto abre a janela de pagar */
export const pagaNumToque = (c: ContaDin, a: Valor) => !a.est && !a.nada && !c.currency && !ehDividida(c);

/* os meses antes de K ainda sem pagamento guardam o valor que tinham quando o valor fixo muda (keepPastHist).
   undefined = não mexe; null = apaga */
export function guardarValorAntigo(c: ContaDin, K: string, ps: Pagamento[]) {
  const hist = Array.isArray(c.amount_hist) ? c.amount_hist : [], ficam = hist.filter(h => String(h.to).slice(0, 10) < K);
  let precisa = false;
  for (let m = inicio(c), n = 0; m < K && n < 240 && !precisa; m = somarMeses(m, 1), n++) precisa = contaNoMes(c, m, ps) && !pagamentoDe(c, m, ps);
  if (!precisa) return hist.length === ficam.length ? undefined : ficam.length ? ficam : null;
  return [...ficam, { to: K, v: fixoEm(c, somarMeses(K, -1)) }].slice(-36);
}

/* o tipo do gasto pelo nome, quando a pessoa não escolheu (GASTO_CATS do PWA) */
const GASTO_TIPOS: [string, RegExp][] = [
  ['🍽️ Comer fora', /\b(ifood|restaurante|lanche|padaria|almo[çc]o|jantar|pizza|caf[eé]|bar\b|delivery|rappi|sorvete|a[çc]a[ií])/i],
  ['Transporte', /\b(uber|99\b|[ôo]nibus|metr[ôo]|gasolina|combust[íi]vel|estacionamento|ped[áa]gio|t[áa]xi|passagem)/i],
  ['Saúde', /\b(farm[áa]cia|rem[ée]dio|consulta|exame|dentista|drogaria|academia)/i],
  ['🎉 Lazer', /\b(cinema|show|ingresso|festa|passeio|viagem|jogo|livro)/i],
  ['🛍️ Compras', /\b(roupa|sapato|t[êe]nis|presente|loja|shopping|amazon|shopee|mercado livre)/i],
];
export const tipoDoGasto = (t: string) => GASTO_TIPOS.find(([, re]) => re.test(t))?.[0] ?? 'Outros';
