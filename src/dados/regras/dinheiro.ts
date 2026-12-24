/* Finanças, sem tela e sem rede (testado em __tests__/dinheiro.test.ts). As mesmas contas do PWA (js/bills.js, js/gastos.js,
   js/carro.js e js/moedas.js): o valor de cada conta no mês (billAmt, com a fatura do cartão e a cotação do dólar e do euro),
   as contas que valem no mês (billApplies), as atrasadas (billsAtrasadas), as partes da conta dividida (splitRows), o que entrou
   e o que saiu nas visões Seu · Da casa · Tudo (monthMoney), a sobra do mês (monthTot) e quem deve a quem (moneyDebts).
   O "livre para gastar hoje" é a sobra do mês dividida pelos dias que faltam, contando hoje: o número que responde "posso gastar?". */
import { deYmd, diaLocal, diasNoMes, mesChave, somarDias, somarMeses } from '@/lib/datas';
import { carroNoMes, carroVence, valorDoItem, type Abastecimento, type Carro, type ItemCarro } from './carro';
import { lerValor, type Compra } from './compras';
import { contaNoMes, deixada, MESES_ATRASADA, textoVenceu, vencimento, type Conta, type Membro, type Pagamento } from './hoje';
import { centavos, ehDividida, emReal, MOEDAS, partesDaConta, partesPagas } from './partes';

export { centavos, ehDividida, emReal, MOEDAS, partesDaConta, partesPagas, type ParteDe } from './partes';

export type Renda = { user_id: string; amount: number; shared: boolean; currency: string | null; months: Record<string, number> | null; sources?: unknown };
export type Extra = { id: string; user_id: string; title: string; amount: number; currency: string | null; month: string; recurring: boolean; private: boolean; pocket?: string | null; created_at?: string; source?: string | null };
export type Gasto = {
  id: string; user_id: string; title: string; amount: number; category: string | null; day: string; private: boolean; pocket?: string | null; bill_id: string | null; created_at?: string;
  split?: boolean | null; split_parts?: { m?: string; t?: number; p?: { u?: string | null; n?: string; v: number }[] } | null;
  review?: Revisao | null;
  /* a parcela de uma compra parcelada (v217): {g: o grupo, i, n} */
  parcela?: unknown;
};
/* o pedido para outra pessoa ver um gasto ou uma conta (money_review, v143): quem pediu, para quem, quando, e a resposta */
export type Revisao = { by: string; to: string; at: string; st: 'ask' | 'ok' | 'note'; m?: string; note?: string; ans_at?: string };
export type Aporte = { user_id: string; amount: number };
/* a parte paga de uma conta dividida, num mês (bill_shares) */
export type ParteConta = { id: string; bill_id: string; month: string; user_id: string; amount: number; paid_on: string | null };
/* o acerto entre moradores (settlements): inbound = quem anotou recebeu */
export type Acerto = { id: string; user_id: string; other_id: string; inbound: boolean; amount: number; day: string };
export type Cotacao = { USD?: number; EUR?: number };
export type ContaDin = Conta;
export type Vista = 'eu' | 'casa' | 'tudo';

export type DadosDinheiro = {
  contas: ContaDin[];
  pagamentos: Pagamento[];
  idas: Compra[];
  gastos: Gasto[];
  rendas: Renda[];
  extras: Extra[];
  aportes: Aporte[];
  membros: Membro[];
  partes: ParteConta[];
  acertos: Acerto[];
  carros: Carro[];
  abastecimentos: Abastecimento[];
  itensCarro: ItemCarro[];
  cotacao: Cotacao | null;
  /* o mercado entra no acerto (households.money_plan.mk) */
  dividirMercado: boolean;
  /* o mês atual prevê o mercado até o fim (households.money_plan.sp desligado; Gus 10/11: a pessoa liga e desliga na Sobra) */
  previsaoMercado?: boolean;
};

/* ---------- bolsos: de qual bolso é o gasto, a conta ou a entrada ----------
   Casa (private falso: a casa vê), Pessoal (private, sem pocket) e os que a pessoa cria, como Empresa ou Viagem
   (private com pocket: só ela vê). O bolso fica no próprio item (pocket, v172); a lista dos bolsos é a dos que a pessoa usa. */
export const BOLSO_CASA = 'casa';
/* o bolso criado e a configuração dele (pockets, v174): só a pessoa vê. Renda do mês do bolso e o plano dele (o formato do
   households.money_plan); o bolso continua morando nos itens pelo nome (pocket) */
export type BolsoCfg = { id: string; user_id: string; name: string; income: number | null; currency: string | null; plan: import('./plano').PlanoDinheiro | null };
export const BOLSO_PESSOAL = '';
type ComBolso = { private?: boolean | null; pocket?: string | null };
export const bolsoDe = (x: ComBolso) => (!x.private ? BOLSO_CASA : (x.pocket || '').trim());
export const nomeDoBolso = (b: string) => (b === BOLSO_CASA ? 'Casa' : b || 'Pessoal');
export const bolsoParaGravar = (b: string) => ({ private: b !== BOLSO_CASA, pocket: b === BOLSO_CASA || !b ? null : b.trim().slice(0, 30) });
/* os bolsos criados pela pessoa, na ordem do nome (os seus itens; o "só eu" dos outros o banco não entrega) */
export function bolsosDe(d: Pick<DadosDinheiro, 'gastos' | 'contas' | 'extras'> & Partial<Pick<DadosDinheiro, 'idas'>>, eu: string): string[] {
  const xs = [...d.gastos.filter(x => x.user_id === eu), ...d.contas.filter(c => !c.created_by || c.created_by === eu), ...d.extras.filter(x => x.user_id === eu), ...(d.idas ?? []).filter(p => p.created_by === eu)];
  return [...new Set(xs.map(bolsoDe).filter(b => b && b !== BOLSO_CASA))].sort((a, b) => a.localeCompare(b));
}
/* o nome do bolso novo, já arrumado, ou a frase do erro */
export function nomeDoBolsoNovo(t: string): { nome: string } | { erro: string } {
  const n = t.replace(/\s+/g, ' ').trim();
  if (!n) return { erro: 'Escreva o nome do bolso, como Empresa.' };
  const nome = `${n[0].toUpperCase()}${n.slice(1)}`.slice(0, 30);
  if (/^(casa|pessoal|tudo)$/i.test(nome)) return { erro: `${nome} já existe. Escolha outro nome.` };
  return { nome };
}
/* a marca na linha do que não é da casa: o nome do bolso criado; sem ele, "só eu" (morando sozinho(a), "pessoal") */
export const marcaDoBolso = (x: ComBolso, sozinho: boolean) => (bolsoDe(x) === BOLSO_CASA ? '' : bolsoDe(x) || (sozinho ? 'pessoal' : 'só eu'));
/* as compras do mercado na vista: Casa e Tudo, as da casa (e, em Tudo, as suas de outro bolso); Pessoal, só as suas de outro bolso */
export const idasDaVista = (d: Pick<DadosDinheiro, 'idas'>, vista: Vista, eu: string) =>
  d.idas.filter(p => (vista === 'casa' ? !p.private : vista === 'eu' ? !!p.private && p.created_by === eu : !p.private || p.created_by === eu));
/** As compras do mês que entraram pela nota fiscal (têm o CNPJ da loja), para a lista do que foi pago em Finanças (Gus 21/12/2026:
 *  "e mostrar na lista do que foi pago, na finanças", print 4-problema-nota). Elas já somam no mês como mercado: aqui só aparecem. */
export const notasDoMes = (d: Pick<DadosDinheiro, 'idas'>, k: string, vista: Vista, eu: string) =>
  idasDaVista(d, vista, eu)
    .filter(p => !!p.cnpj && String(p.purchased_on).slice(0, 7) === k.slice(0, 7))
    .sort((a, b) => String(b.purchased_on).localeCompare(String(a.purchased_on)));
/* Pessoal sem os bolsos criados (Empresa…), que têm a ficha deles */
export function semBolsosCriados(d: DadosDinheiro): DadosDinheiro {
  const fora = (x: ComBolso) => !!x.private && !!bolsoDe(x);
  return { ...d, contas: d.contas.filter(c => !fora(c)), gastos: d.gastos.filter(x => !fora(x)), extras: d.extras.filter(x => !fora(x)), idas: d.idas.filter(p => !fora(p)) };
}
/* quem mora sozinho(a): o novo gasto vem da Casa quando o tipo é da casa, senão Pessoal; a pessoa troca na linha */
const TIPOS_DA_CASA = ['Mercado', '🏠 Casa', '🐶 Pet', 'Moradia', 'Energia', 'Água', 'Internet'];
export const bolsoSugerido = (tipo: string | null | undefined) => (TIPOS_DA_CASA.includes(tipo ?? '') ? BOLSO_CASA : BOLSO_PESSOAL);
/* o recorte de um bolso só seu (Pessoal ou um criado): as contas, os gastos e as entradas dele, sem mercado, carro nem renda da casa.
   Num bolso criado, a renda é só o que entrou nele. Em Pessoal, a renda é a que sobra depois da Casa (livre, que a tela
   calcula com a vista Casa do mês): assim a sobra do Pessoal não conta duas vezes o dinheiro que pagou a casa. Num bolso criado com
   renda do mês (pockets.income, v174), ela entra como a renda do bolso, e as entradas somam a ela */
export function dadosDoBolso(d: DadosDinheiro, b: string, eu: string, livre?: number, cfg?: Pick<BolsoCfg, 'income' | 'currency'> | null): DadosDinheiro {
  const no = (x: ComBolso) => !!x.private && bolsoDe(x) === b;
  return {
    ...d,
    contas: d.contas.filter(no),
    gastos: d.gastos.filter(x => x.user_id === eu && no(x)),
    extras: d.extras.filter(x => x.user_id === eu && no(x)),
    rendas:
      b === BOLSO_PESSOAL && livre != null
        ? [{ user_id: eu, amount: centavos(Math.max(0, livre)), shared: true, currency: null, months: null }]
        : b !== BOLSO_PESSOAL && cfg?.income
          ? [{ user_id: eu, amount: cfg.income, shared: true, currency: cfg.currency ?? null, months: null }] // a renda do mês do bolso (v174)
          : [],
    aportes: [],
    idas: d.idas.filter(p => p.created_by === eu && no(p)),
    carros: b === BOLSO_PESSOAL ? d.carros.filter(c => !!c.private) : [],
    membros: d.membros.filter(m => m.user_id === eu),
  };
}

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
const ehDep = (m?: Membro) => m?.role === 'dependent';


/* o valor fixo de um mês: amount_hist guarda os valores antigos ([{ to, v }]: v vale nos meses antes de "to"), então mudar o valor
   não muda os meses passados ainda sem pagamento (fixedAt) */
export function fixoEm(c: ContaDin, k: string) {
  const h = (Array.isArray(c.amount_hist) ? c.amount_hist : []).filter(x => k < String(x.to).slice(0, 10)).sort((x, y) => String(x.to).localeCompare(String(y.to)))[0];
  return h ? Number(h.v) : Number(c.amount);
}

/* fatura do cartão: o gasto "pago com" a conta do tipo Cartão soma na fatura. Ela fecha no dia escrito no cartão (close_day, IA-021:
   cada banco fecha num dia); sem ele, 7 dias antes do vencimento. Fecha no mesmo mês do vencimento quando o dia vem antes dele
   (fecha 3, vence 10), senão no mês anterior (fecha 28, vence 5). O gasto do dia do fechamento ainda entra na fatura que fecha */
export function faturaFecha(c: Conta, k: string) {
  const f = Number(c.close_day);
  if (!Number.isInteger(f) || f < 1 || f > 31) return somarDias(vencimento(c, k), -7);
  const mes = f < c.due_day ? k.slice(0, 8) + '01' : somarMeses(k.slice(0, 8) + '01', -1);
  return `${mes.slice(0, 8)}${String(Math.min(f, diasNoMes(mes))).padStart(2, '0')}`;
}
export function faturaDe(c: Conta, dia: string) {
  let k = dia.slice(0, 8) + '01';
  for (let i = 0; i < 3 && dia > faturaFecha(c, k); i++) k = somarMeses(k, 1);
  return k;
}
const gastosDaFatura = (c: Conta, k: string, gs: Gasto[]) => gs.filter(x => x.bill_id === c.id && faturaDe(c, x.day) === k);
/* os cartões em que um gasto pode entrar (faturaCards): contas do tipo Cartão que repetem, ativas, e as "só eu" de quem anota */
export const cartoesDaFatura = (contas: Conta[], eu: string) =>
  contas.filter(c => c.category === 'Cartão' && c.recurring && !c.installments && c.active !== false && (!c.private || c.created_by === eu));
export const gastoNoCartao = (x: Gasto, contas: Conta[]) => !!x.bill_id && contas.some(c => c.id === x.bill_id);

export type Valor = { v: number; est: boolean; nada?: boolean; fatura?: number; moeda?: boolean };
/* o valor do mês (billAmt): o anotado ou pago; a fatura do cartão; o fixo (em dólar ou euro, pela cotação); nas que variam,
   o valor de costume que a pessoa escreveu, senão o do mês anterior, como estimativa (Gus 04/11: o valor escrito fica) */
export function valorDoMes(c: ContaDin, k: string, ps: Pagamento[], gs: Gasto[], hoje: string, q: Cotacao | null = null): Valor {
  const e = pagamentoDe(c, k, ps);
  if (e) return { v: Number(e.amount), est: false };
  const fg = c.category === 'Cartão' && gs.length ? gastosDaFatura(c, k, gs) : [];
  if (fg.length) {
    const g = centavos(fg.reduce((s, x) => s + Number(x.amount), 0));
    return { v: !c.variable && c.amount != null ? Math.max(g, fixoEm(c, k)) : g, est: hoje <= faturaFecha(c, k), fatura: fg.length };
  }
  if (!c.variable && c.amount != null) {
    if (!c.currency) return { v: fixoEm(c, k), est: false };
    const x = emReal(fixoEm(c, k), c.currency, q);
    return { v: x ?? 0, est: x != null, nada: x == null, moeda: true };
  }
  if (c.amount != null) return { v: Number(c.amount), est: true };
  const ant = pagamentoDe(c, mesAntes(c, k), ps);
  return ant ? { v: Number(ant.amount), est: true } : { v: 0, est: true, nada: true };
}

/* quem deve a quem numa conta dividida: só quando ela já foi coberta e alguém pagou a mais */
export function dividasDaConta(sr: ReturnType<typeof partesDaConta>) {
  if (!sr || sr.falta > 0.004) return [];
  const cr = sr.linhas.filter(r => r.falta != null && r.falta < -0.004).map(r => ({ r, v: -r.falta! }));
  const db = sr.linhas.filter(r => r.falta != null && r.falta > 0.004).map(r => ({ r, v: r.falta! }));
  const out: { de: string; para: string; v: number }[] = [];
  for (const x of db)
    for (const y of cr) {
      if (x.v < 0.005) break;
      const t = Math.min(x.v, y.v);
      if (t < 0.005) continue;
      out.push({ de: x.r.u, para: y.r.u, v: centavos(t) });
      x.v -= t;
      y.v -= t;
    }
  return out;
}

/* ---------- o mês ---------- */
/* as contas do mês, pelo dia do vencimento (billsFor), na visão aberta; a "só eu" de outra pessoa o banco já não entrega */
export const contasDoMes = (contas: ContaDin[], k: string, ps: Pagamento[], vista: Vista = 'tudo') =>
  contas
    .filter(c => !(c.private && vista === 'casa') && !(!c.private && vista === 'eu'))
    .filter(c => contaNoMes(c, k, ps))
    .sort((a, b) => a.due_day - b.due_day || a.title.localeCompare(b.title));

/* a conta nova que repete outra (Gus 10/11: anotou a Luz de outubro "todo mês" e, em novembro, uma Luz nova; as duas ficaram em
   novembro): a conta do mesmo nome e do mesmo bolso que já vale no mês em que a nova começa. null = não repete nenhuma */
const nomeSimples = (t: string) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
export function contaRepetida(contas: Conta[], titulo: string, mes: string, ps: Pagamento[], bolso: string): Conta | null {
  const t = nomeSimples(titulo);
  if (!t) return null;
  return contas.find(c => nomeSimples(c.title) === t && bolsoDe(c) === bolso && contaNoMes(c, mes, ps)) ?? null;
}

/* quem paga a conta da casa (payerOf) */
export const quemPaga = (c: Conta, membros: Membro[]) => (c.assigned_to && !c.private && membros.some(m => m.user_id === c.assigned_to) ? c.assigned_to : null);
/* em "Seu", além das contas só suas, as da casa que são suas de pagar: sem ninguém escolhido, para você, ou a sua parte da dividida */
const daCasaMinha = (c: Conta, eu: string, membros: Membro[]) => !c.private && (ehDividida(c) || !quemPaga(c, membros) || quemPaga(c, membros) === eu);

/* as atrasadas de meses anteriores ao mês aberto (billsAtrasadas): acompanham a pessoa em todo mês, do atual em diante, até
   serem pagas ou deixadas no mês delas (Gus 04/11, como Mobills e Monarch). Até 12 meses para trás, só nos meses em que a casa
   já marcava contas no Homya (o mês atual sempre), e só o que já venceu, depois de a conta ser cadastrada.
   aberto: o mês aberto em Finanças (sem ele, o atual). falta: o que falta, já sem as partes pagas da dividida */
export type Atrasada = { c: ContaDin; k: string; a: Valor; venc: string; falta: number };
export function atrasadas(d: DadosDinheiro, hoje: string, eu = '', vista: Vista = 'tudo', aberto?: string): Atrasada[] {
  const agora = mesChave(deYmd(hoje)), out: Atrasada[] = [];
  const ate = aberto && aberto > agora ? somarMeses(aberto, -1) : somarMeses(agora, -1);
  const add = (c: ContaDin, k: string, falta: (a: Valor) => number) => {
    const venc = vencimento(c, k), pg = pagamentoDe(c, k, d.pagamentos);
    if (paga(pg) || deixada(pg) || venc >= hoje || venc < diaLocal(c.created_at ?? new Date().toISOString()) || out.some(x => x.c.id === c.id && x.k === k)) return;
    const a = valorDoMes(c, k, d.pagamentos, d.gastos, hoje, d.cotacao), f = a.nada ? 0 : centavos(Math.max(0, falta(a)));
    out.push({ c, k, a, venc, falta: f });
  };
  for (let k = somarMeses(agora, -MESES_ATRASADA); k <= ate; k = somarMeses(k, 1)) {
    if (k < agora && !d.pagamentos.some(p => String(p.month).slice(0, 10) === k)) continue;
    for (const c of contasDoMes(d.contas, k, d.pagamentos, vista)) add(c, k, a => a.v - (ehDividida(c) ? partesPagas(c, k, d.partes).soma : 0));
    if (vista === 'eu' && d.membros.length > 1)
      for (const c of contasDoMes(d.contas, k, d.pagamentos, 'casa').filter(c => daCasaMinha(c, eu, d.membros)))
        add(c, k, a => (ehDividida(c) ? (partesDaConta(c, k, a.v, d)?.linhas.find(r => r.u === eu)?.falta ?? 0) : a.v - 0));
  }
  return out.filter(x => !(vista === 'eu' && !x.c.private && x.falta <= 0.004)).sort((x, y) => x.venc.localeCompare(y.venc));
}

const rendaDoMes = (r: Renda | undefined, k: string, q: Cotacao | null) =>
  !r ? 0 : (emReal(k && r.months && r.months[k] != null ? Number(r.months[k]) : Number(r.amount), r.currency, q) ?? 0);
const extrasDoMes = (xs: Extra[], k: string) => xs.filter(x => (x.recurring ? String(x.month).slice(0, 10) <= k : String(x.month).slice(0, 10) === k));
const comprasDoMes = (idas: Compra[], k: string) => {
  const fim = somarMeses(k, 1);
  return idas.filter(p => p.purchased_on >= k && p.purchased_on < fim);
};
const somaIdas = (l: Compra[]) => centavos(l.reduce((s, p) => s + Number(p.total || 0), 0));
const carroVale = (vista: Vista) => (c: Carro) => vista === 'tudo' || (vista === 'eu') === !!c.private;

/* o mês em dinheiro (monthMoney) na visão aberta. real: só o que foi anotado (o mês que passou), sem previsão */
export function mesDinheiro(d: DadosDinheiro, k: string, eu: string, hoje: string, real = false, vista: Vista = 'tudo') {
  const q = d.cotacao, varios = d.membros.length > 1;
  const lista = contasDoMes(d.contas, k, d.pagamentos, vista);
  const pgs = lista.map(c => pagamentoDe(c, k, d.pagamentos));
  // só o que saiu (real): a conta sem pagamento não conta, nem a que só tem o valor anotado ou foi deixada sem pagar (paid falso);
  // a dividida sem o pagamento inteiro conta as partes já pagas
  const pagoEmPartes = (c: Conta) => (ehDividida(c) ? partesPagas(c, k, d.partes).soma : 0);
  const vals = lista.map((c, i): Valor =>
    real && !paga(pgs[i]) ? (pagoEmPartes(c) > 0 ? { v: pagoEmPartes(c), est: false } : { v: 0, est: false, nada: true }) : valorDoMes(c, k, d.pagamentos, d.gastos, hoje, q),
  );
  const idas = comprasDoMes(idasDaVista(d, vista, eu), k); // o mercado é da casa; a compra de outro bolso, de quem comprou
  const car = carroNoMes(d.carros, d.abastecimentos, d.itensCarro, k, carroVale(vista));
  const carroVenc = real ? [] : carroVence(d.carros, d.abastecimentos, d.itensCarro, k, hoje, carroVale(vista));
  const carroPrev = centavos(carroVenc.reduce((s, x) => s + valorDoItem(x.it), 0)), carro = centavos(car.v + carroPrev);
  const contas = centavos(vals.reduce((s, a) => s + a.v, 0)), mercado = somaIdas(idas);
  // Guardar (a conta do objetivo de juntar dinheiro) não é gasto: sai da renda, mas fica à parte
  const guardar = centavos(lista.reduce((s, c, i) => s + (c.category === 'Guardar' ? vals[i].v : 0), 0));
  const partes = lista.map(c => (ehDividida(c) ? partesPagas(c, k, d.partes) : null));
  // o "pago" de uma conta não passa do valor dela; na dividida, conta o que cada um já pagou
  const pago = centavos(pgs.reduce((s, p, i) => s + (partes[i] ? (paga(p) ? Number(p!.amount) : Math.min(partes[i]!.soma, vals[i].v)) : paga(p) ? Number(p!.amount) : 0), 0));
  const priv = lista.reduce((s, c, i) => s + (c.private ? vals[i].v : 0), 0);
  // por pessoa: os gastos, as contas e o mercado que cada um pagou (o "só eu" fica fora)
  const gTodos = d.gastos.filter(x => x.day.slice(0, 7) === k.slice(0, 7) && (!x.private || x.user_id === eu) && !gastoNoCartao(x, d.contas));
  const por = Object.fromEntries(
    d.membros.map(m => [
      m.user_id,
      centavos(
        gTodos.reduce((s, x) => s + (!x.private && x.user_id === m.user_id ? Number(x.amount) : 0), 0) +
          pgs.reduce((s, p, i) => s + (lista[i].private ? 0 : partes[i] && partes[i]!.soma ? partes[i]!.por[m.user_id] || 0 : paga(p) && p!.paid_by === m.user_id ? Number(p!.amount) : 0), 0) +
          idas.reduce((s, p) => s + (p.created_by === m.user_id ? Number(p.total || 0) : 0), 0) +
          (car.priv ? 0 : car.por[m.user_id] || 0),
      ),
    ]),
  );
  // a renda: cada morador com a renda que a casa vê ou, se ela é "só eu", com o que disse que põe na casa; a sua "só eu" sem esse valor entra inteira
  const aporte = (uid: string) => Number(d.aportes.find(c => c.user_id === uid)?.amount) || 0;
  const minha = d.rendas.find(r => r.user_id === eu), minhaV = rendaDoMes(minha, k, q), meuAporte = aporte(eu);
  const daCasa = (uid: string) => {
    if (aporte(uid)) return aporte(uid);
    const r = d.rendas.find(x => x.user_id === uid && x.shared);
    return r ? rendaDoMes(r, k, q) : 0;
  };
  // em "Seu", a sua parte da casa entra como um gasto seu: o que você disse que põe na casa; sem esse valor, o que pagou da casa no mês
  const porTudo = (): number => {
    const t: Record<string, number> = mesDinheiro(d, k, eu, hoje, real, 'tudo').por;
    return t[eu] || 0;
  };
  const parteCasa: { v: number; poe: boolean } | null = vista === 'eu' && varios ? (minha && !minha.shared && meuAporte ? { v: meuAporte, poe: true } : { v: porTudo(), poe: false }) : null;
  const xsMes = extrasDoMes(d.extras, k), soma = (l: Extra[]) => centavos(l.reduce((s, x) => s + (emReal(x.amount, x.currency, q) || 0), 0));
  const separa = !!minha && !minha.shared && meuAporte > 0 && vista !== 'eu'; // renda "só eu" com valor para a casa: as contas só suas ficam na sua parte
  const xs = vista === 'casa' ? xsMes.filter(x => !x.private) : vista === 'eu' ? xsMes.filter(x => x.user_id === eu) : xsMes;
  const extra =
    vista === 'eu' ? soma(xs) : vista === 'casa' ? soma(xs) : soma(xsMes.filter(x => !x.private || (x.user_id === eu && !(minha && !minha.shared && meuAporte > 0))));
  /* o que entra na casa é o que cada um põe (Gus 24/12/2026, DEC-M-231: "quanto cada um põe na casa"): o valor que a pessoa disse ou,
     de quem ainda não disse, a renda que já mostrava à casa; a renda "só eu" sem esse valor não entra mais (o salário vai para o Nivo) */
  const renda = centavos(extra + (vista === 'eu' ? minhaV : d.membros.reduce((s, m) => s + daCasa(m.user_id), 0)));
  // gastos na visão aberta; em "Seu" com a sua parte da casa, os seus da casa já estão nela: somam só os "só eu"
  const gsVista = gTodos.filter(x => (vista === 'casa' ? !x.private : vista === 'eu' ? x.user_id === eu : true));
  const gs = parteCasa ? gsVista.filter(x => x.private) : gsVista;
  const gastos = centavos(gs.reduce((s, x) => s + Number(x.amount), 0)), gPriv = gs.reduce((s, x) => s + (x.private ? Number(x.amount) : 0), 0);
  const contasCasa = centavos(contas - (separa ? priv : 0) + (parteCasa ? parteCasa.v : 0) + gastos - (separa ? gPriv : 0));
  // por tipo (cats): as contas pelo tipo delas, os gastos pelo deles, o mercado, o carro e a sua parte da casa
  const tipos: Record<string, number> = {};
  const somaTipo = (c: string | null | undefined, v: number) => (tipos[c || 'Outros'] = (tipos[c || 'Outros'] || 0) + v);
  lista.forEach((c, i) => somaTipo(c.category, vals[i].v));
  gs.forEach(x => somaTipo(x.category, Number(x.amount)));
  if (mercado) somaTipo('Mercado', mercado);
  if (carro) somaTipo('Carro', carro);
  if (parteCasa && parteCasa.v) tipos['Sua parte da casa'] = parteCasa.v;
  const guardarCasa = centavos(guardar - (separa ? lista.reduce((s, c, i) => s + (c.category === 'Guardar' && c.private ? vals[i].v : 0), 0) : 0));
  return {
    k, vista, tipos, lista, pgs, vals, partes, contas, pago, mercado, idas, carro, carroPrev, carroL: car.l, carroNome: car.nome, carroVenc, gastos, gs, gsVista, guardar: guardarCasa, renda, extra, xs, por, parteCasa,
    // o que saiu, inteiro (as contas só suas também), e o que foi guardado: "Saiu no mês" é saiu − guardado (spent e saved)
    saiu: centavos(contas + mercado + carro + (parteCasa ? parteCasa.v : 0) + gastos), guardado: guardar,
    contasCasa, saiuCasa: centavos(contasCasa + mercado + carro), est: vals.some(a => a.est && !a.nada) || carroPrev > 0,
    sua: separa ? { renda: minhaV, poe: meuAporte, priv: centavos(priv + gPriv), sobra: centavos(minhaV - meuAporte - priv - gPriv) } : null,
  };
}
export type Mes = ReturnType<typeof mesDinheiro>;

/* o total do mês (monthTot): no mês que passou, só o anotado; no atual, o mercado ao menos igual ao deste mês até agora e ao do mês passado
   (a previsão, que a casa pode desligar: previsaoMercado). soReal (as Análises, Gus 22/11: "com esse previsto não tenho certeza do
   quanto gastei"): também no mês atual, só o que já saiu, sem a conta a pagar, sem o mercado previsto e sem o carro que vai vencer */
export function totalDoMes(d: DadosDinheiro, k: string, eu: string, hoje: string, vista: Vista = 'tudo', soReal = false) {
  const agora = mesChave(deYmd(hoje)), passou = k < agora;
  const M = mesDinheiro(d, k, eu, hoje, passou || soReal, vista); // no mês que passou, a conta sem lançamento não conta
  // o previsto do mercado: só o mercado da casa (a compra de outro bolso não se repete todo mês)
  const casaIdas = d.idas.filter(p => !p.private);
  const mk = passou || soReal || vista === 'eu' || d.previsaoMercado === false ? M.mercado : Math.max(M.mercado, somaIdas(comprasDoMes(casaIdas, agora)), somaIdas(comprasDoMes(casaIdas, somarMeses(agora, -1))));
  const dif = centavos(mk - M.mercado);
  // para onde foi (gcats): os tipos com o mercado previsto e sem o Guardar, que não é gasto
  const tipos = { ...M.tipos };
  if (dif > 0) tipos.Mercado = centavos((tipos.Mercado || 0) + dif);
  delete tipos.Guardar;
  return {
    M, passou, mercado: mk, mercadoPrevisto: dif > 0, sobra: centavos(M.renda - M.saiuCasa - dif), saiu: centavos(M.saiu + dif - M.guardado),
    saiuCasa: centavos(M.saiuCasa + dif), est: M.est || dif > 0, tipos,
  };
}

/* o que falta pagar no mês: as contas sem pagamento (na dividida, o que falta dela), as atrasadas e o gasto do carro que vence.
   Em "Seu", também as da casa que são suas de pagar (a sua parte, na dividida) */
export type APagar = { c: ContaDin; k: string; a: Valor; p?: Pagamento; falta: number; daCasa?: boolean };
export function aPagarDoMes(d: DadosDinheiro, M: Mes, eu: string, hoje: string) {
  // a deixada sem pagar ("Deixar em outubro") fica na lista do mês dela, mas não falta mais (como no Hoje e nas atrasadas)
  const lista: APagar[] = M.lista.map((c, i) => ({ c, k: M.k, a: M.vals[i], p: M.pgs[i], falta: M.vals[i].nada || deixada(M.pgs[i]) ? 0 : centavos(Math.max(0, M.vals[i].v - (M.partes[i]?.soma || 0))) })).filter(x => !paga(x.p));
  if (M.vista === 'eu' && d.membros.length > 1) {
    const T = mesDinheiro(d, M.k, eu, hoje, false, 'casa');
    T.lista.forEach((c, i) => {
      if (!daCasaMinha(c, eu, d.membros) || paga(T.pgs[i]) || deixada(T.pgs[i])) return;
      // sem a cotação do dia, a conta em outra moeda continua à vista (na moeda dela), fora do total
      if (T.vals[i].nada) return T.vals[i].moeda ? void lista.push({ c, k: M.k, a: T.vals[i], p: T.pgs[i], falta: 0, daCasa: true }) : undefined;
      const falta = ehDividida(c) ? (partesDaConta(c, M.k, T.vals[i].v, d)?.linhas.find(r => r.u === eu)?.falta ?? 0) : Math.max(0, T.vals[i].v - (T.partes[i]?.soma || 0));
      if (falta > 0.004) lista.push({ c, k: M.k, a: T.vals[i], p: T.pgs[i], falta: centavos(falta), daCasa: true });
    });
  }
  return lista.sort((a, b) => vencimento(a.c, a.k).localeCompare(vencimento(b.c, b.k)));
}
/* as pagas do mês, para recolher no fim: em "Seu", também as da casa que são suas de pagar (as mesmas que entram em A pagar),
   para a pessoa achar a conta que acabou de pagar e poder desfazer ou mudar */
export function pagasDoMes(d: DadosDinheiro, M: Mes, eu: string, hoje: string) {
  const lista = M.lista.map((c, i) => ({ c, k: M.k, a: M.vals[i], p: M.pgs[i] })).filter(x => paga(x.p));
  if (M.vista === 'eu' && d.membros.length > 1) {
    const T = mesDinheiro(d, M.k, eu, hoje, false, 'casa');
    T.lista.forEach((c, i) => {
      if (daCasaMinha(c, eu, d.membros) && paga(T.pgs[i]) && !lista.some(x => x.c.id === c.id)) lista.push({ c, k: M.k, a: T.vals[i], p: T.pgs[i] });
    });
  }
  return lista;
}
export function faltaPagar(abertas: APagar[], velhas: Atrasada[], carroPrev = 0) {
  const v = centavos(abertas.reduce((s, x) => s + x.falta, 0) + velhas.reduce((s, x) => s + x.falta, 0) + carroPrev);
  return { v, n: abertas.length + velhas.length, semValor: abertas.filter(x => x.a.nada).length, est: abertas.some(x => x.a.est && !x.a.nada) };
}

/* ---------- acertos entre moradores (moneyBalances e moneyDebts) ----------
   Contas divididas e já cobertas, gastos divididos e (se a casa ligou) o mercado, dos últimos 12 meses, menos o que já foi acertado */
export function quemDeve(d: DadosDinheiro, k: string, hoje: string) {
  const bal: Record<string, number> = {}, add = (u: string | null | undefined, v: number) => {
    if (u && d.membros.some(m => m.user_id === u)) bal[u] = centavos((bal[u] || 0) + v);
  };
  const ini = somarMeses(k, -11), fim = somarMeses(k, 1);
  for (let m = ini; m <= k; m = somarMeses(m, 1))
    for (const c of d.contas) {
      if (!ehDividida(c) || !contaNoMes(c, m, d.pagamentos)) continue;
      const sr = partesDaConta(c, m, valorDoMes(c, m, d.pagamentos, d.gastos, hoje, d.cotacao).v, d);
      if (!sr || sr.falta > 0.004 || sr.abertas || Math.abs(sr.sobra) > 0.009) continue; // só a conta já coberta, com as partes certas
      sr.linhas.forEach(r => r.falta != null && add(r.u, -r.falta));
    }
  for (const x of d.acertos) {
    if (x.day < ini || x.day >= fim) continue;
    const de = x.inbound ? x.other_id : x.user_id, para = x.inbound ? x.user_id : x.other_id;
    add(de, Number(x.amount));
    add(para, -Number(x.amount));
  }
  const resp = d.membros.filter(m => !ehDep(m));
  for (const x of d.gastos) {
    if (x.day < ini || x.day >= fim || x.private || !x.split || d.membros.length < 2) continue;
    const ps = Array.isArray(x.split_parts?.p) ? x.split_parts!.p!.map(p => ({ u: p.u ?? null, v: Number(p.v) || 0 })) : resp.map(m => ({ u: m.user_id, v: centavos(Number(x.amount) / resp.length) }));
    ps.forEach(p => p.u && p.u !== x.user_id && (add(p.u, -p.v), add(x.user_id, p.v)));
  }
  if (d.dividirMercado && resp.length > 1)
    for (const p of d.idas) {
      if (p.private || p.purchased_on < ini || p.purchased_on >= fim || !(Number(p.total) > 0)) continue;
      const parte = centavos(Number(p.total) / resp.length);
      resp.forEach(m => m.user_id !== p.created_by && (add(m.user_id, -parte), add(p.created_by, parte)));
    }
  const cr = Object.entries(bal).filter(([, v]) => v > 0.009).map(([u, v]) => ({ u, v })).sort((a, b) => b.v - a.v);
  const db = Object.entries(bal).filter(([, v]) => v < -0.009).map(([u, v]) => ({ u, v: -v })).sort((a, b) => b.v - a.v);
  const out: { de: string; para: string; v: number }[] = [];
  for (const x of db)
    for (const y of cr) {
      if (x.v < 0.01) break;
      const t = Math.min(x.v, y.v);
      if (t < 0.01) continue;
      out.push({ de: x.u, para: y.u, v: centavos(t) });
      x.v -= t;
      y.v -= t;
    }
  return out;
}

/* livre para gastar: a sobra do mês dividida pelos dias que faltam, contando hoje (só no mês de hoje e com renda informada) */
export function livreHoje(sobra: number, k: string, hoje: string) {
  if (mesChave(deYmd(hoje)) !== k) return null;
  const dias = diasNoMes(k) - deYmd(hoje).getDate() + 1;
  return { hoje: sobra > 0 ? Math.floor((sobra / dias) * 100) / 100 : 0, dias, ate: diasNoMes(k) };
}

/* o detalhe da linha da conta: o estado (a cor fica no texto) e uma coisa só: quem paga, a parcela ou o valor que falta anotar */
export function linhaDaConta(c: ContaDin, k: string, a: Valor, p: Pagamento | undefined, hoje: string, eu: string, membros: Membro[]) {
  const venc = vencimento(c, k), dia = +venc.slice(8), atrasada = !paga(p) && !deixada(p) && venc < hoje;
  const nome = (id: string | null) => (id === eu ? 'você' : membros.find(m => m.user_id === id)?.display_name ?? 'alguém');
  const estado: 'atrasado' | 'hoje' | 'normal' = atrasada ? 'atrasado' : !paga(p) && !deixada(p) && venc <= somarDias(hoje, 1) ? 'hoje' : 'normal';
  const quando = paga(p)
    ? membros.length > 1 ? `paga por ${nome(p!.paid_by)}` : 'paga'
    : deixada(p) ? 'deixada sem pagar'
    : atrasada ? textoVenceu(venc, hoje)
      : venc === hoje ? 'vence hoje' : venc === somarDias(hoje, 1) ? 'vence amanhã' : `vence dia ${dia}`;
  const quem = !paga(p) && c.assigned_to && !c.private && membros.some(m => m.user_id === c.assigned_to) ? (c.assigned_to === eu ? 'para você' : `${nome(c.assigned_to)} paga`) : '';
  const mais = paga(p) ? '' : ehDividida(c) ? 'dividida' : quem || (c.installments ? `parcela ${parcelaNo(c, k)}/${c.installments}` : !c.recurring ? 'só este mês' : c.yearly ? 'todo ano' : a.nada && c.variable ? 'valor quando chegar' : a.fatura ? `${a.fatura} ${a.fatura === 1 ? 'gasto' : 'gastos'} na fatura` : '');
  return { detalhe: [quando, c.private ? marcaDoBolso(c, membros.length < 2) : mais].filter(Boolean), estado };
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

/* mudou a repetição de uma conta que já tem pagamento (billNewRule): os meses de antes ficam como estavam e a regra nova vale
   do mês aberto (K) em diante. A conta antiga é encerrada (fica só nos meses com pagamento, com a regra dela) e entra uma nova,
   a partir do primeiro mês sem pagamento da antiga: nenhum mês fica com as duas. Na "Uma vez" já paga naquele mês, não entra
   nenhuma (os próximos meses só saem). row: a conta como a janela gravaria (recurring, yearly, installments, start_month, month) */
export function novaRegra<R extends { recurring: boolean; yearly?: boolean | null; installments: number | null; start_month: string | null; month: string | null }>(
  antiga: ContaDin,
  row: R,
  K: string,
  ps: Pagamento[],
) {
  const tipo = row.installments ? 'p' : row.recurring === false ? '0' : row.yearly ? 'y' : '1',
    passo = tipo === 'y' ? 12 : 1;
  let m = tipo === '1' ? K : String(row.start_month || row.month || K).slice(0, 10);
  if (tipo === '0' && m < K) m = K; // uma vez: no mês aberto, se o escolhido já passou
  if (tipo !== '0') for (let n = 0; n < 240 && (m < K || pagamentoDe(antiga, m, ps)); n++) m = somarMeses(m, passo); // anual: o próximo mês dela a partir deste
  const nova = tipo === '0' && pagamentoDe(antiga, m, ps) ? null : { ...row, ...(tipo === '0' ? { month: m } : { start_month: m }) };
  return { m, nova };
}

/* o tipo do gasto pelo nome, quando a pessoa não escolheu (GASTO_CATS do PWA) */
export const GASTO_TIPOS: [string, RegExp][] = [
  ['🍽️ Comer fora', /\b(ifood|restaurante|lanche|padaria|almo[çc]o|jantar|pizza|caf[eé]|bar\b|delivery|rappi|sorvete|a[çc]a[ií])/i],
  ['Mercado', /\b(supermercado|mercado(?! livre)|feira|hortifr|a[çc]ougue|sacol[ãa]o|atacad)/i],
  ['✈️ Viagem', /\b(viagem|hotel|pousada|airbnb|hospedagem|passagem a[ée]rea)/i],
  ['Transporte', /\b(uber|99\b|[ôo]nibus|metr[ôo]|gasolina|combust[íi]vel|estacionamento|ped[áa]gio|t[áa]xi|passagem)/i],
  ['Saúde', /\b(farm[áa]cia|rem[ée]dio|consulta|exame|dentista|drogaria|academia)/i],
  ['🏠 Casa', /\b(m[óo]ve(l|is)|reforma|conserto|encanador|eletricista|botij[ãa]o|g[áa]s\b|diarista|faxina|material de constru|leroy)/i],
  ['🐶 Pet', /\b(pet|ra[çc][ãa]o|veterin[áa]ri|banho e tosa|cobasi|petz)/i],
  ['💅 Beleza', /\b(cabel|sal[ãa]o|manicure|unha|barb(eiro|earia)|maquiagem|perfume|est[ée]tica|depila)/i],
  ['Educação', /\b(curso|apostila|material escolar|escola|faculdade|mensalidade)/i],
  ['🎁 Presentes', /\b(presente|anivers[áa]rio|lembrancinha)/i],
  ['🎉 Lazer', /\b(cinema|show|ingresso|festa|passeio|jogo|livro)/i],
  ['🛍️ Compras', /\b(roupa|sapato|t[êe]nis|loja|shopping|amazon|shopee|mercado livre)/i],
];
export const tipoDoGasto = (t: string) => GASTO_TIPOS.find(([, re]) => re.test(t))?.[0] ?? 'Outros';

/* Extrato do mês (extratoOf do PWA, a partir do Unstop): o que entrou e o que saiu numa lista só, por dia, o mais novo em cima.
   Saiu = gastos, contas pagas, carro e mercado; Entrou = renda e entradas extras. Renda, entrada que se repete e a sua parte da
   casa (em "Seu") não têm dia: ficam em "No mês" (d = ''). */
export type LinhaExtrato = { d: string; t: string; v: number; c?: string; sub?: string; at?: string; g?: Gasto; x?: Extra; entrou?: boolean };
export function extratoDoMes(d: DadosDinheiro, M: Mes, _eu: string) {
  const saiu: LinhaExtrato[] = [],
    entrou: LinhaExtrato[] = [],
    k = M.k,
    fim = somarMeses(k, 1);
  M.gs.forEach(x => saiu.push({ g: x, d: x.day, t: x.title, v: Number(x.amount), c: x.category || 'Outros', at: x.created_at }));
  if (M.parteCasa && M.parteCasa.v > 0)
    saiu.push({ d: '', t: 'Sua parte da casa', v: M.parteCasa.v, c: 'Sua parte da casa', sub: M.parteCasa.poe ? 'O que você põe na casa' : 'O que você pagou da casa' });
  M.lista.forEach((c, i) => {
    if (c.category === 'Guardar') return;
    const cat = c.category || 'Outros';
    // a dividida conta pelas partes pagas; sem parte no mês (ex.: a outra pessoa saiu da casa e a conta foi paga inteira), pelo pagamento
    if (ehDividida(c) && d.partes.some(x => x.bill_id === c.id && String(x.month).slice(0, 10) === k))
      return d.partes.forEach(x => {
        if (x.bill_id === c.id && String(x.month).slice(0, 10) === k && x.paid_on) saiu.push({ d: String(x.paid_on).slice(0, 10), t: c.title, v: Number(x.amount), c: cat, sub: 'Conta paga' });
      });
    const p = M.pgs[i];
    if (paga(p)) saiu.push({ d: String(p!.paid_on || vencimento(c, k)).slice(0, 10), t: c.title, v: Number(p!.amount), c: cat, sub: 'Conta paga' });
  });
  M.carroL.forEach(l => saiu.push({ d: l.d, t: l.t, v: l.v, c: 'Carro', sub: M.carroNome })); // o mesmo tipo das Análises e de Pra onde foi
  M.idas.forEach(p => saiu.push({ d: p.purchased_on, t: p.store || 'Mercado', v: Number(p.total || 0), c: 'Mercado', sub: 'Compra do mercado', at: p.created_at }));
  M.xs.forEach(x => {
    const dia = String(x.created_at || '').slice(0, 10);
    entrou.push({ x, d: !x.recurring && dia >= k && dia < fim ? dia : '', t: x.title, v: emReal(x.amount, x.currency, d.cotacao) || 0, sub: x.recurring ? 'Todo mês' : 'Entrada', entrou: true });
  });
  const base = centavos(M.renda - M.extra);
  if (base > 0) entrou.push({ d: '', t: M.vista === 'eu' || d.membros.length < 2 ? 'Sua renda' : 'Renda da casa', v: base, sub: 'Todo mês', entrou: true });
  /* a barra por tipo: até 5 partes; do 5º tipo em diante, tudo junto em Outros */
  const por: Record<string, number> = {};
  saiu.forEach(x => (por[x.c || 'Outros'] = centavos((por[x.c || 'Outros'] || 0) + x.v)));
  const todos = Object.entries(por).sort((a, b) => b[1] - a[1]);
  let tipos = todos;
  if (todos.length > 5) {
    tipos = todos.slice(0, 4).map(x => [x[0], x[1]] as [string, number]);
    const resto = centavos(todos.slice(4).reduce((s, x) => s + x[1], 0)),
      o = tipos.find(x => x[0] === 'Outros');
    if (o) o[1] = centavos(o[1] + resto);
    else tipos.push(['Outros', resto]);
  }
  return {
    saiu,
    entrou,
    tipos,
    totalSaiu: centavos(saiu.reduce((s, x) => s + x.v, 0)),
    totalEntrou: centavos(entrou.reduce((s, x) => s + x.v, 0)),
  };
}

/* "Outro dia": o dia escrito (15/10 ou 15/10/2026); sem o ano, o último 15/10 até hoje */
/* o dia do gasto novo: hoje; aberto num mês que já passou, o último dia dele (preencher os meses de antes, Gus 01/11) */
export function diaDoGastoNovo(mes: string | undefined, hoje: string) {
  if (!mes || mes.slice(0, 7) >= hoje.slice(0, 7)) return hoje;
  return `${mes.slice(0, 8)}${String(diasNoMes(mes)).padStart(2, '0')}`;
}
export function lerDia(t: string, hoje: string) {
  const m = t.trim().match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (!m) return null;
  const d = Number(m[1]),
    mm = Number(m[2]);
  let a = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : Number(hoje.slice(0, 4));
  if (!(mm >= 1 && mm <= 12 && d >= 1 && d <= 31)) return null;
  const s = (y: number) => `${y}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (!m[3] && s(a) > hoje) a -= 1;
  return d > diasNoMes(`${s(a).slice(0, 8)}01`) ? null : s(a);
}


/* o aviso amarelo do campo de dinheiro (data-warn="valor pouco" do PWA): abaixo de R$ 5, quase sempre faltou um zero ou sobrou a vírgula */
export function avisoPouco(t: string, simbolo = 'R$') {
  const v = lerValor(t);
  if (v == null || Number.isNaN(v) || !(v > 0) || v >= 5) return undefined;
  const s = simbolo ? `${simbolo} ` : '';
  return `Abaixo de ${s}5: confira a vírgula (180 é ${s}180,00; 1,80 é ${s}1,80).`;
}

/* A sobra do mês aberta (o resumo do Mês do PWA): para onde vai a renda (contas e gastos, mercado, carro, guardou e a sobra),
   quem põe quanto na casa, o que é previsão, o que só você vê e, com outra moeda, cada moeda no seu valor (fxSplitHtml). */
export function sobraAberta(d: DadosDinheiro, T: ReturnType<typeof totalDoMes>, eu: string) {
  const M = T.M,
    k = M.k;
  const contasGastos = centavos(T.saiu - T.mercado - M.carro);
  const partes = [
    { nome: 'Contas e gastos', v: contasGastos },
    { nome: 'Mercado', v: T.mercado },
    { nome: 'Carro', v: M.carro },
    { nome: 'Guardou', v: M.guardado },
    { nome: 'Sobra', v: Math.max(0, T.sobra) },
  ].filter(x => x.v > 0);
  // quem põe quanto: a renda que a casa vê ou, na "só eu", o que a pessoa disse que põe; sem nenhum dos dois, null
  const poe =
    M.vista === 'eu' || d.membros.length < 2
      ? []
      : d.membros.map(m => {
          const r = d.rendas.find(x => x.user_id === m.user_id && x.shared),
            a = Number(d.aportes.find(x => x.user_id === m.user_id)?.amount) || 0;
          return { u: m.user_id, v: r ? centavos(rendaDoMes(r, k, d.cotacao)) : a ? centavos(a) : null };
        });
  const soVoce = centavos(
    M.lista.reduce((s, c, i) => s + (c.private && c.created_by === eu ? M.vals[i].v : 0), 0) + M.gs.reduce((s, x) => s + (x.private ? Number(x.amount) : 0), 0),
  );
  // as moedas em uso (fxUsed) e o mês sem converter: o que entra e o que sai em cada uma
  const usadas = [...new Set([...d.contas.filter(c => c.active !== false), ...d.rendas, ...d.extras].map(x => x.currency).filter((c): c is string => !!c && !!MOEDAS[c]))];
  const porMoeda: Record<string, { entra: number; sai: number }> = {};
  const soma = (c: string | null | undefined, tipo: 'entra' | 'sai', v: number) => {
    const m = c && MOEDAS[c] ? c : 'BRL';
    (porMoeda[m] ||= { entra: 0, sai: 0 })[tipo] = centavos(porMoeda[m][tipo] + (Number(v) || 0));
  };
  if (usadas.length) {
    d.rendas.filter(r => (M.vista === 'eu' ? r.user_id === eu : r.shared || r.user_id === eu)).forEach(r => soma(r.currency, 'entra', r.months?.[k] != null ? Number(r.months[k]) : Number(r.amount)));
    M.xs.filter(x => M.vista !== 'eu' || x.user_id === eu).forEach(x => soma(x.currency, 'entra', x.amount));
    M.lista.forEach((c, i) => (c.currency && !c.variable ? soma(c.currency, 'sai', fixoEm(c, k)) : soma(null, 'sai', M.vals[i].v)));
    soma(null, 'sai', T.mercado + M.gastos + M.carro);
  }
  return { partes, contasGastos, poe, soVoce, previsao: T.est, usadas, porMoeda };
}

/* Análises › Por bolso (Tudo): quanto saiu em cada bolso no mês. Casa pela vista Casa; Pessoal e os criados pelo recorte
   deles; a soma dá o que saiu no Tudo (o "só eu" dos outros moradores o banco não entrega) */
export function porBolso(d: DadosDinheiro, k: string, eu: string, hoje: string, soReal = false) {
  const casa = totalDoMes(d, k, eu, hoje, 'casa', soReal).saiu;
  const out = [{ b: BOLSO_CASA, nome: 'Casa', v: casa }, ...[BOLSO_PESSOAL, ...bolsosDe(d, eu)].map(b => ({ b, nome: nomeDoBolso(b), v: totalDoMes(dadosDoBolso(d, b, eu), k, eu, hoje, 'tudo', soReal).saiu }))];
  return out.filter(x => x.v > 0.004).sort((a, b) => b.v - a.v);
}

/* Conferir com o banco (Gus 10/11: "igualar o que tá no banco com o app"): o Homya espera ter, hoje, o que havia no começo do mês
   mais o que entrou menos o que já saiu (o Extrato do mês, sem o que ainda vai vencer). A pessoa diz o saldo do banco e a diferença
   vira um gasto (o banco tem menos: saiu algo que não está no Homya) ou uma entrada (o banco tem mais). igual: menos de 1 centavo */
export function conferirBanco(E: { totalEntrou: number; totalSaiu: number }, banco: number, inicio = 0) {
  const app = centavos(inicio + E.totalEntrou - E.totalSaiu),
    dif = centavos(banco - app);
  return { app, v: Math.abs(dif), tipo: Math.abs(dif) < 0.01 ? ('igual' as const) : dif < 0 ? ('gasto' as const) : ('entrada' as const) };
}

/* quanto cada um põe na casa no mês (DEC-M-231): o valor que a pessoa disse ou, de quem ainda não disse, a renda que já mostrava à casa;
   null = ainda não disse. Na ordem dos moradores */
export function quantoCadaUmPoe(
  d: { membros: { user_id: string; display_name: string; photo?: string | null; avatar?: string | null }[]; aportes: Aporte[]; rendas: Renda[]; cotacao?: Cotacao | null },
  k: string,
): { uid: string; nome: string; foto: string | null; emoji: string | null; v: number | null }[] {
  return d.membros.map(m => {
    const a = d.aportes.find(x => x.user_id === m.user_id);
    const r = d.rendas.find(x => x.user_id === m.user_id && x.shared);
    const v = a && Number(a.amount) ? centavos(Number(a.amount)) : r ? centavos(rendaDoMes(r, k, d.cotacao ?? null)) : null;
    return { uid: m.user_id, nome: m.display_name, foto: m.photo ?? null, emoji: m.avatar ?? null, v };
  });
}
