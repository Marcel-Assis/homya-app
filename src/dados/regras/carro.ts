/* O carro em Dinheiro, sem tela (js/carro.js do PWA): o que o carro gastou no mês (abastecimentos e gastos feitos, carMonth)
   e os gastos que vencem no mês (troca de óleo, revisão: carDueItems), pela data ou pelo km, com a média de km por dia.
   A página do carro: a verba do combustível (em litros, que viram reais pelo preço do último abastecimento, ou em reais), o km
   por litro (de um tanque cheio ao outro), o etanol × gasolina e quando cada gasto que se repete vence. */
import { curto, deYmd, diasEntre, mesChave, nomeMes, somarDias, somarMeses, ymd } from '@/lib/datas';
import { periodo } from './compras';

export type Carro = {
  id: string;
  name?: string | null;
  active: boolean | null;
  private: boolean | null;
  kind?: string | null;
  /* a verba do combustível: em litros (budget_unit "l") ou em reais ("r"), por semana, quinzena ou mês */
  budget?: number | null;
  budget_unit?: string | null;
  budget_period?: string | null;
  created_by?: string | null;
};
/* fuel: g gasolina · e etanol · d diesel · k recarga elétrica (em kWh); price é o preço do litro (ou do kWh) */
export type Abastecimento = {
  id: string;
  car_id: string;
  on_day: string;
  amount: number;
  km: number | null;
  paid_by: string | null;
  created_by: string | null;
  created_at?: string | null;
  fuel?: string | null;
  price?: number | null;
  full_tank?: boolean | null;
};
export type Vez = { d: string; v: number; km?: number | null; by?: string | null; w?: string | null };
export type ItemCarro = {
  id: string;
  car_id: string;
  title: string;
  active: boolean | null;
  every_months: number | null;
  every_km: number | null;
  warn_days?: number | null;
  hist: Vez[] | null;
};

export const carroDe = (cs: Carro[]) => cs.find(c => c.active !== false) ?? null;
export const logs = (c: Carro, ls: Abastecimento[]) =>
  ls.filter(l => l.car_id === c.id).sort((a, b) => a.on_day.localeCompare(b.on_day) || String(a.created_at).localeCompare(String(b.created_at)));
export const historico = (it: ItemCarro) => (Array.isArray(it.hist) ? it.hist : []).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)));
export const itensDo = (c: Carro, its: ItemCarro[]) => its.filter(i => i.car_id === c.id && i.active !== false);
export const valorDoItem = (it: ItemCarro) => {
  const h = historico(it);
  return h.length ? Number(h[h.length - 1].v) || 0 : 0;
};

/* o km de agora: o último anotado mais a média de km por dia desde então (carKmNow) */
export function kmAgora(c: Carro, ls: Abastecimento[], its: ItemCarro[], hoje: string) {
  const pts = [
    ...logs(c, ls)
      .filter(l => l.km != null)
      .map(l => [l.on_day, Number(l.km)] as [string, number]),
    ...its.filter(i => i.car_id === c.id).flatMap(i => (i.hist ?? []).filter(h => h.km != null).map(h => [h.d, Number(h.km)] as [string, number])),
  ].sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
  if (!pts.length) return null;
  const ult = pts[pts.length - 1],
    pri = pts.find(p => diasEntre(p[0], ult[0]) <= 183)!,
    dias = diasEntre(pri[0], ult[0]);
  const porDia = dias >= 7 && ult[1] > pri[1] ? (ult[1] - pri[1]) / dias : null,
    ha = Math.max(0, diasEntre(ult[0], hoje));
  return { km: Math.round(ult[1] + (porDia ? porDia * ha : 0)), porDia };
}

/* quando o gasto vence: o que vier primeiro entre a data (última + N meses) e o km (última + N km, pela média por dia) */
export function proximaVez(it: ItemCarro, c: Carro, ls: Abastecimento[], its: ItemCarro[], hoje: string) {
  const h = historico(it),
    ult = h[h.length - 1];
  if (!ult) return null;
  const K = kmAgora(c, ls, its, hoje);
  let d: string | null = null;
  if (it.every_months) {
    const x = deYmd(ult.d),
      dia = x.getDate();
    x.setDate(1);
    x.setMonth(x.getMonth() + Number(it.every_months));
    x.setDate(Math.min(dia, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
    d = ymd(x);
  }
  let dk: string | null = null;
  const lk = ult.km != null ? Number(ult.km) : K ? K.km - Math.round((K.porDia || 0) * Math.max(0, diasEntre(ult.d, hoje))) : null;
  if (it.every_km && lk != null && K) {
    const falta = lk + Number(it.every_km) - K.km;
    if (K.porDia) dk = somarDias(hoje, Math.round(falta / K.porDia));
    else if (falta <= 0) dk = hoje;
  }
  const vence = [d, dk].filter(Boolean).sort()[0] ?? null;
  const falta = it.every_km && lk != null && K ? lk + Number(it.every_km) - K.km : null;
  return { vence, falta, ult, porKm: !!dk && vence === dk && dk !== d, dias: vence ? diasEntre(hoje, vence) : null };
}

/* o que vence no mês de hoje (ou já venceu): entra em "A pagar" e na previsão do mês */
export function carroVence(cs: Carro[], ls: Abastecimento[], its: ItemCarro[], k: string, hoje: string, vale: (c: Carro) => boolean) {
  const c = carroDe(cs);
  if (!c || !vale(c) || k !== mesChave(deYmd(hoje))) return [];
  const fim = somarMeses(k, 1);
  return itensDo(c, its)
    .map(it => ({ it, vence: proximaVez(it, c, ls, its, hoje)?.vence ?? null }))
    .filter((x): x is { it: ItemCarro; vence: string } => !!x.vence && x.vence < fim)
    .sort((a, b) => a.vence.localeCompare(b.vence));
}

/* o que o carro gastou no mês: abastecimentos e gastos feitos; quem pagou conta no "Por pessoa" (o carro "só eu" não) */
export function carroNoMes(cs: Carro[], ls: Abastecimento[], its: ItemCarro[], k: string, vale: (c: Carro) => boolean) {
  const c = carroDe(cs),
    z = { v: 0, n: 0, por: {} as Record<string, number>, priv: !!c?.private, l: [] as { d: string; t: string; v: number }[], nome: c?.name || 'Carro' };
  if (!c || !vale(c)) return z;
  const fim = somarMeses(k, 1),
    soma = (v: number, u?: string | null) => {
      z.v += v;
      if (u) z.por[u] = (z.por[u] || 0) + v;
    };
  logs(c, ls)
    .filter(l => l.on_day >= k && l.on_day < fim)
    .forEach(l => (z.n++, soma(Number(l.amount), l.paid_by || l.created_by), z.l.push({ d: l.on_day, t: l.fuel === 'k' ? 'Recarga' : 'Abastecimento', v: Number(l.amount) })));
  itensDo(c, its).forEach(it =>
    historico(it).forEach(h => h.d >= k && h.d < fim && (soma(Number(h.v) || 0, h.by), z.l.push({ d: h.d, t: it.title || z.nome, v: Number(h.v) || 0 }))),
  );
  z.v = Math.round(z.v * 100) / 100;
  return z;
}

/* ---------- a página do carro ---------- */
export const COMBUSTIVEIS: [string, string][] = [
  ['g', 'Gasolina'],
  ['e', 'Etanol'],
  ['d', 'Diesel'],
  ['k', 'Elétrico'],
];
export const unidade = (f?: string | null) => (f === 'k' ? 'kWh' : 'L');
export const palavraUnidade = (f?: string | null) => (f === 'k' ? 'kWh' : 'litro');
export const nomeCombustivel = (f?: string | null) => (f === 'k' ? 'Recarga' : (COMBUSTIVEIS.find(x => x[0] === f)?.[1] ?? 'Gasolina'));
export const PERIODOS: [string, string, string][] = [
  ['week', 'Semana', 'por semana'],
  ['fortnight', 'Quinzena', 'por quinzena'],
  ['month', 'Mês', 'por mês'],
];
export const porPeriodo = (p?: string | null) => PERIODOS.find(x => x[0] === p)?.[2] ?? 'por semana';
/* carro ou moto: o nome, o artigo e os gastos sugeridos (meses, km) */
export const VEICULO = {
  car: { nome: 'Carro', o: 'o carro', d: 'do carro', no: 'No seu carro', ex: 'HB20, o carro da Bia' },
  moto: { nome: 'Moto', o: 'a moto', d: 'da moto', no: 'Na sua moto', ex: 'CG 160, a moto do Léo' },
};
export const veiculo = (c?: Carro | null) => (c?.kind === 'moto' ? VEICULO.moto : VEICULO.car);
const ITENS_CARRO: [string, number, number | null][] = [
  ['Troca de óleo', 6, 10000],
  ['Alinhamento e balanceamento', 6, 10000],
  ['Revisão', 12, 10000],
  ['Pneus', 48, 60000],
  ['Filtro de ar', 12, 15000],
  ['Bateria', 36, null],
];
const ITENS_MOTO: [string, number, number | null][] = [
  ['Troca de óleo', 6, 3000],
  ['Kit relação (corrente)', 24, 20000],
  ['Revisão', 12, 6000],
  ['Pneus', 36, 20000],
  ['Pastilhas de freio', 12, 10000],
  ['Bateria', 24, null],
];
const SO_COMBUSTAO = ['Troca de óleo', 'Filtro de ar'];
/* só recarga elétrica: as palavras mudam (recarga, kWh) e o óleo sai das sugestões */
export const soEletrico = (c: Carro, ls: Abastecimento[]) => {
  const l = logs(c, ls);
  return l.length > 0 && l.every(x => x.fuel === 'k');
};
export const sugestoes = (c: Carro, ls: Abastecimento[]) => (c.kind === 'moto' ? ITENS_MOTO : ITENS_CARRO).filter(([t]) => !soEletrico(c, ls) || !SO_COMBUSTAO.includes(t));
export const litrosDe = (l: Abastecimento) => (Number(l.price) > 0 ? Number(l.amount) / Number(l.price) : 0);
export const qtd = (v: number, f?: string | null) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: v < 100 ? 1 : 0 })} ${unidade(f)}`;
export const kmTexto = (v: number) => Math.round(v).toLocaleString('pt-BR');
/* o preço com 3 casas, como na bomba (6,299) */
export const precoBomba = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/* o combustível mais usado nos últimos 6 abastecimentos */
export function combustivel(c: Carro, ls: Abastecimento[]) {
  const n: Record<string, number> = {};
  logs(c, ls)
    .slice(-6)
    .forEach(l => (n[l.fuel ?? 'g'] = (n[l.fuel ?? 'g'] || 0) + 1));
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'g';
}
/* o preço do litro no último abastecimento (do combustível pedido; sem pedir, o mais usado) */
export function preco(c: Carro, ls: Abastecimento[], f?: string) {
  const l = logs(c, ls),
    q = f || combustivel(c, ls);
  for (let i = l.length - 1; i >= 0; i--) if ((l[i].fuel ?? 'g') === q) return Number(l[i].price) || 0;
  return f ? 0 : l.length ? Number(l[l.length - 1].price) || 0 : 0;
}

/* a verba do período: em litros, vira reais pelo preço do último abastecimento (se o litro sobe, a verba sobe junto) */
export function verbaDoCarro(c: Carro, ls: Abastecimento[], hoje: string) {
  if (!c.budget) return null;
  const per = PERIODOS.some(p => p[0] === c.budget_period) ? c.budget_period! : 'week',
    p = preco(c, ls),
    litros = c.budget_unit === 'r' ? null : Number(c.budget);
  const verba = litros ? Math.round(litros * p * 100) / 100 : Number(c.budget);
  if (!verba) return { per, litros, verba: 0, p: 0, gasto: 0, n: 0, sobra: 0, pct: 0 };
  const r = periodo(per, hoje)!,
    no = logs(c, ls).filter(l => l.on_day >= r[0] && l.on_day < r[1]),
    gasto = Math.round(no.reduce((s, l) => s + Number(l.amount), 0) * 100) / 100;
  return { per, litros, verba, p, gasto, n: no.length, sobra: Math.round((verba - gasto) * 100) / 100, pct: gasto / verba };
}
export const ateQuando = (per: string, hoje: string) => (per === 'week' ? 'até domingo' : per === 'fortnight' && +hoje.slice(8, 10) <= 15 ? 'até dia 15' : 'até o fim do mês');

/* km por litro: de um tanque cheio (com km) ao próximo. Se os abastecimentos registram combustíveis diferentes,
   o trecho fica fora da média para não atribuir os litros de fechamento ao combustível errado. */
export function kmPorLitro(c: Carro, ls: Abastecimento[], f?: string) {
  let km = 0,
    lt = 0,
    acc = 0,
    ancora: Abastecimento | null = null,
    tipos = new Set<string>();
  for (const l of logs(c, ls)) {
    const q = l.fuel ?? 'g';
    if (!ancora) {
      if (l.full_tank && l.km != null) ((ancora = l), (tipos = new Set([q])));
      continue;
    }
    acc += litrosDe(l);
    tipos.add(q); // o abastecimento de fechamento também contribui para os litros do trecho
    if (!l.full_tank) continue;
    if (l.km != null && l.km > ancora.km! && tipos.size === 1 && (!f || tipos.has(f))) ((km += l.km - ancora.km!), (lt += acc));
    ancora = l.km != null ? l : null;
    acc = 0;
    tipos = new Set(ancora ? [q] : []);
  }
  return lt >= 5 && km > 0 ? km / lt : null;
}

/* etanol ou gasolina: o etanol compensa até o preço em que rende o mesmo por real (com o km/L dos dois no seu carro; sem isso, 70%) */
export function etanol(c: Carro, ls: Abastecimento[]) {
  if (!logs(c, ls).some(l => l.fuel === 'e')) return null;
  const pg = preco(c, ls, 'g');
  if (!pg) return null;
  const kg = kmPorLitro(c, ls, 'g'),
    ke = kmPorLitro(c, ls, 'e'),
    proprio = !!(kg && ke);
  return { ate: Math.round(pg * (proprio ? ke! / kg! : 0.7) * 100) / 100, proprio, kg, ke };
}

/* o último km anotado até o dia, sem estimativa; o km fora da sequência ganha um aviso (sem bloquear) */
export function ultimoKm(c: Carro, ls: Abastecimento[], its: ItemCarro[], dia: string, pular?: string) {
  const pts = [
    ...logs(c, ls)
      .filter(l => l.km != null && l.id !== pular && l.on_day <= dia)
      .map(l => [l.on_day, Number(l.km)] as [string, number]),
    ...its.filter(i => i.car_id === c.id).flatMap(i => (i.hist ?? []).filter(h => h.km != null && h.d <= dia).map(h => [h.d, Number(h.km)] as [string, number])),
  ].sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
  const p = pts[pts.length - 1];
  return p ? { d: p[0], km: p[1] } : null;
}
export function avisoDoKm(c: Carro, ls: Abastecimento[], its: ItemCarro[], km: number | null, dia: string, pular?: string) {
  if (km == null) return null;
  const L = ultimoKm(c, ls, its, dia, pular);
  if (!L) return null;
  const semanas = Math.max(1, diasEntre(L.d, dia) / 7);
  return km < L.km || km > L.km + 3000 * semanas ? `O último foi ${kmTexto(L.km)} km, em ${curto(L.d)}. Confere?` : null;
}

/* a linha do gasto que se repete: [texto, estado] */
export function detalheDoItem(it: ItemCarro, n: ReturnType<typeof proximaVez>): [string, 'atrasado' | 'hoje' | 'normal'] {
  if (!n) return ['toque para anotar a última vez', 'normal'];
  if (!n.vence || n.dias == null) return [`última em ${curto(n.ult.d)}`, 'normal'];
  if (n.dias < 0) return [n.porKm && n.falta != null ? `passou ${kmTexto(-n.falta)} km` : `venceu ${curto(n.vence)}`, 'atrasado'];
  if (n.dias === 0) return [n.porKm && n.falta != null && n.falta <= 0 ? `chegou aos ${kmTexto(Number(it.every_km))} km` : 'vence hoje', 'hoje'];
  if (n.falta != null && n.falta >= 0 && n.falta <= 500) return [`faltam cerca de ${kmTexto(n.falta)} km`, 'hoje'];
  if (n.dias <= Math.max(Number(it.warn_days ?? 7), 1))
    return [n.porKm && n.falta != null ? `faltam cerca de ${kmTexto(n.falta)} km` : `vence em ${n.dias} dia${n.dias === 1 ? '' : 's'}`, 'hoje'];
  if (n.porKm && n.falta != null) return [`em cerca de ${kmTexto(n.falta)} km`, 'normal'];
  return [n.dias <= 60 ? `em ${n.dias} dias` : `${nomeMes(n.vence.slice(0, 8) + '01').slice(0, 3)}/${n.vence.slice(0, 4)}`, 'normal'];
}

/* o gasto com combustível por semana (8 semanas) ou por mês (6 meses, com a verba do mês) */
export function gastoPorPeriodo(c: Carro, ls: Abastecimento[], hoje: string) {
  const l = logs(c, ls),
    soma = (a: string, b: string) => Math.round(l.filter(x => x.on_day >= a && x.on_day < b).reduce((s, x) => s + Number(x.amount), 0) * 100) / 100;
  if (c.budget_period === 'month')
    return Array.from({ length: 6 }, (_, i) => {
      const a = somarMeses(mesChave(deYmd(hoje)), i - 5);
      return { rotulo: nomeMes(a).slice(0, 3), v: soma(a, somarMeses(a, 1)), a };
    });
  const seg = periodo('week', hoje)![0];
  return Array.from({ length: 8 }, (_, i) => {
    const a = somarDias(seg, 7 * (i - 7));
    return { rotulo: i === 7 ? 'Esta' : curto(a).replace(/^0/, ''), v: soma(a, somarDias(a, 7)), a };
  });
}

/* a data escrita (10/03, 10/03/2025 ou 10/3/25): o dia, ou null; sem ano, o último 10/03 que já passou */
export function lerData(t: string, hoje: string) {
  const m = t.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/);
  if (!m) return null;
  const d = +m[1],
    mes = +m[2];
  let a = m[3] ? +m[3] : +hoje.slice(0, 4);
  if (a < 100) a += 2000;
  const x = new Date(a, mes - 1, d);
  if (x.getMonth() !== mes - 1 || x.getDate() !== d) return null;
  let s = ymd(x);
  if (!m[3] && s > hoje) s = ymd(new Date(a - 1, mes - 1, d));
  return s;
}
