/* O carro em Dinheiro, sem tela (js/carro.js do PWA): o que o carro gastou no mês (abastecimentos e gastos feitos, carMonth)
   e os gastos que vencem no mês (troca de óleo, revisão: carDueItems), pela data ou pelo km, com a média de km por dia. */
import { deYmd, diasEntre, mesChave, somarDias, somarMeses, ymd } from '@/lib/datas';

export type Carro = { id: string; name?: string | null; active: boolean | null; private: boolean | null; kind?: string | null };
export type Abastecimento = { id: string; car_id: string; on_day: string; amount: number; km: number | null; paid_by: string | null; created_by: string | null; created_at?: string | null };
export type Vez = { d: string; v: number; km?: number | null; by?: string | null };
export type ItemCarro = { id: string; car_id: string; title: string; active: boolean | null; every_months: number | null; every_km: number | null; warn_days?: number | null; hist: Vez[] | null };

export const carroDe = (cs: Carro[]) => cs.find(c => c.active !== false) ?? null;
const logs = (c: Carro, ls: Abastecimento[]) => ls.filter(l => l.car_id === c.id).sort((a, b) => a.on_day.localeCompare(b.on_day) || String(a.created_at).localeCompare(String(b.created_at)));
const historico = (it: ItemCarro) => (Array.isArray(it.hist) ? it.hist : []).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)));
export const itensDo = (c: Carro, its: ItemCarro[]) => its.filter(i => i.car_id === c.id && i.active !== false);
export const valorDoItem = (it: ItemCarro) => {
  const h = historico(it);
  return h.length ? Number(h[h.length - 1].v) || 0 : 0;
};

/* o km de agora: o último anotado mais a média de km por dia desde então (carKmNow) */
export function kmAgora(c: Carro, ls: Abastecimento[], its: ItemCarro[], hoje: string) {
  const pts = [
    ...logs(c, ls).filter(l => l.km != null).map(l => [l.on_day, Number(l.km)] as [string, number]),
    ...its.filter(i => i.car_id === c.id).flatMap(i => (i.hist ?? []).filter(h => h.km != null).map(h => [h.d, Number(h.km)] as [string, number])),
  ].sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
  if (!pts.length) return null;
  const ult = pts[pts.length - 1], pri = pts.find(p => diasEntre(p[0], ult[0]) <= 183)!, dias = diasEntre(pri[0], ult[0]);
  const porDia = dias >= 7 && ult[1] > pri[1] ? (ult[1] - pri[1]) / dias : null, ha = Math.max(0, diasEntre(ult[0], hoje));
  return { km: Math.round(ult[1] + (porDia ? porDia * ha : 0)), porDia };
}

/* quando o gasto vence: o que vier primeiro entre a data (última + N meses) e o km (última + N km, pela média por dia) */
export function proximaVez(it: ItemCarro, c: Carro, ls: Abastecimento[], its: ItemCarro[], hoje: string) {
  const h = historico(it), ult = h[h.length - 1];
  if (!ult) return null;
  const K = kmAgora(c, ls, its, hoje);
  let d: string | null = null;
  if (it.every_months) {
    const x = deYmd(ult.d), dia = x.getDate();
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
  return { vence };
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
  const c = carroDe(cs), z = { v: 0, n: 0, por: {} as Record<string, number>, priv: !!c?.private };
  if (!c || !vale(c)) return z;
  const fim = somarMeses(k, 1), soma = (v: number, u?: string | null) => {
    z.v += v;
    if (u) z.por[u] = (z.por[u] || 0) + v;
  };
  logs(c, ls).filter(l => l.on_day >= k && l.on_day < fim).forEach(l => (z.n++, soma(Number(l.amount), l.paid_by || l.created_by)));
  itensDo(c, its).forEach(it => historico(it).forEach(h => h.d >= k && h.d < fim && soma(Number(h.v) || 0, h.by)));
  z.v = Math.round(z.v * 100) / 100;
  return z;
}
