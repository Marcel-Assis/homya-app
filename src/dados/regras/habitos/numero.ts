/* A Evolução do peso e medidas (kind 'number'; como o Saúde, o Libra e o Happy Scale): um ponto por dia (o último número do dia),
   de onde partiu, quanto mudou na semana e desde o início, o ritmo das últimas 4 semanas e, com alvo, quando chega nesse ritmo.
   Sem tela e sem rede. */
import { somarDias } from '@/lib/datas';
import { entradasDe, fmt, inicio, num, unidade, type Ctx, type Habito } from './base';

export type PontoNumero = { dia: string; v: number };

/* um ponto por dia, do mais antigo ao mais novo: vale o último anotado no dia */
export function pontosDoNumero(g: Habito, c: Ctx): PontoNumero[] {
  const porDia = new Map<string, { v: number; em: string }>();
  entradasDe(g, c)
    .filter(e => e.user_id === c.eu)
    .forEach(e => {
      const x = porDia.get(e.on_day);
      if (!x || String(e.created_at) >= x.em) porDia.set(e.on_day, { v: num(e.amount), em: String(e.created_at) });
    });
  return [...porDia.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([dia, x]) => ({ dia, v: x.v }));
}

/* o último valor até um dia (inclusive), ou null */
const ate = (P: PontoNumero[], dia: string) => [...P].reverse().find(p => p.dia <= dia)?.v ?? null;
const d1 = (v: number) => Math.round(v * 10) / 10;

export function evolucaoNumero(g: Habito, c: Ctx) {
  const P = pontosDoNumero(g, c),
    u = unidade(g);
  const ini = g.start_value != null ? num(g.start_value) : P.length ? P[0].v : null;
  const agora = P.length ? P[P.length - 1].v : ini;
  /* na semana: contra o último número de antes dela (ou o início, quando a semana é a primeira) */
  const s0 = inicio('week', c.hoje),
    antes = ate(P, somarDias(s0, -1)) ?? ini,
    naSemana = agora != null && antes != null && P.some(p => p.dia >= s0) ? d1(agora - antes) : null;
  /* o ritmo: a mudança por semana nas últimas 4, contra o número de 28 dias atrás (ou o mais antigo dentro delas) */
  const r0 = somarDias(c.hoje, -28),
    base = ate(P, r0) != null ? { dia: [...P].reverse().find(p => p.dia <= r0)!.dia, v: ate(P, r0)! } : P.find(p => p.dia > r0) ?? null,
    ult = P[P.length - 1];
  const semanas = base && ult && ult.dia > base.dia ? (Date.parse(ult.dia) - Date.parse(base.dia)) / (7 * 864e5) : 0;
  const ritmo = base && semanas >= 1 ? d1((ult.v - base.v) / semanas) : null;
  /* com alvo e no rumo dele: quantas semanas faltam nesse ritmo */
  const T = g.target != null ? num(g.target) : null;
  const falta = T != null && agora != null ? d1(T - agora) : null;
  const chega =
    falta != null && ritmo && Math.sign(ritmo) === Math.sign(falta) && falta !== 0 ? somarDias(c.hoje, Math.ceil(Math.abs(falta / ritmo)) * 7) : null;
  const vals = P.map(p => p.v);
  return {
    pontos: P,
    unidade: u,
    ini,
    agora,
    desdeInicio: agora != null && ini != null ? d1(agora - ini) : null,
    naSemana,
    ritmo,
    alvo: T,
    falta,
    chega,
    menor: vals.length ? Math.min(...vals) : null,
    maior: vals.length ? Math.max(...vals) : null,
  };
}

/* "−1,2 kg", "+0,5 kg", "0 kg" */
export const variacao = (v: number, u: string) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v))}${u ? ' ' + u : ''}`;
