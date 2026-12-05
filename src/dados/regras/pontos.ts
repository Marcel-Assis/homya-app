/* Pontos e prêmios e Quem fez o quê, sem tela e sem rede (testado em __tests__/pontos-pwa.test.ts, conferido com o PWA): a sequência
   com o dia livre (streakInfo em js/core.js, igual a streak_state no banco), a missão em dupla (js/dupla.js), a semana passada
   (summaryHtml e weekHighlights em js/house.js), a Harmonia e o Casa em dia (harmonyOf e emDiaOf em js/house.js) e as análises
   de Quem fez o quê (viewStats em js/stats.js). Os pontos de cada semana vêm de semana() e pontosValidos() (regras/casa.ts),
   para os dois apps fecharem igual. */
import { curto, deYmd, diaLocal, diasNoMes, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { chaveProduto } from './anotar';
import { inicioDaSemana, metaDa, pontosValidos, semana, type CtxCasa, type Feita, type TarefaCasa } from './casa';
import { contaNoMes, vencimento, type Conta, type Membro, type Pagamento } from './hoje';

export const DUO_TITULO = 'Missão em dupla',
  DUO_BONUS = 10,
  LIVRES_MAX = 2,
  DIAS_DA_SEQUENCIA = 112;
const opcoes = (t: { opts?: Record<string, unknown> | null }) => (t.opts && typeof t.opts === 'object' ? t.opts : {}) as Record<string, unknown>;
/* o bônus da missão em dupla não conta para a sequência nem para a própria missão */
export const ehBonusDupla = (c: { task_id: string | null; title: string }) => !c.task_id && c.title === DUO_TITULO;
const daCasa = (c: CtxCasa) => c.conclusoes.filter(x => !x.private);
const fmtPct = (v: number) => `${(Math.round(v * 10) / 10).toFixed(1).replace('.', ',')}%`;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* ---------- as semanas da casa ---------- */
/* os pontos de cada semana (segunda-feira): os do banco (house_stats.weeks) ou, sem eles, os válidos que estão no aparelho */
export function pontosPorSemana(c: CtxCasa, doBanco?: { ws: string; pts?: number | null }[] | null) {
  const map: Record<string, number> = {};
  if (doBanco) {
    doBanco.forEach(w => (map[String(w.ws).slice(0, 10)] = Number(w.pts) || 0));
    return map;
  }
  const wk: Record<string, Feita[]> = {};
  daCasa(c).forEach(x => (wk[inicioDaSemana(diaLocal(x.completed_at))] ||= []).push(x));
  for (const k in wk) map[k] = Object.values(pontosValidos(wk[k], c.tarefas)).reduce((s, p) => s + p, 0);
  return map;
}
/* as semanas encerradas com a meta batida (as segundas): cada uma vale um dia livre */
export function semanasBatidas(c: CtxCasa, map: Record<string, number>, n = 18) {
  const cur = inicioDaSemana(c.hoje),
    out = new Set<string>();
  for (let i = 1; i <= n; i++) {
    const ws = somarDias(cur, -7 * i);
    if ((map[ws] || 0) >= metaDa(c, ws)) out.add(ws);
  }
  return out;
}
/* semanas da casa (mais nova primeiro, inclui a atual) */
export function historicoDeSemanas(c: CtxCasa, map: Record<string, number>, n = 8) {
  const cur = inicioDaSemana(c.hoje);
  return Array.from({ length: n }, (_, i) => {
    const ws = somarDias(cur, -7 * i),
      pts = map[ws] || 0,
      meta = metaDa(c, ws);
    return { ws, pts, meta, batida: pts >= meta, atual: i === 0 };
  });
}

/* ---------- pausar por uns dias (SHEETS.away do PWA, v140): de hoje até a data, a sequência fica guardada ---------- */
export const PAUSA_MAX = 30;
/* a pausa que vale hoje, [de, até], ou null */
export const pausaDeAgora = (L: [string, string][], hoje: string) => (u => (u && u[1] >= hoje ? u : null))(L.at(-1));
/* a mesma conta de set_away: a pausa de agora fecha ontem (ou some), e a nova começa hoje; até = null só encerra */
export function novaPausa(L: [string, string][], hoje: string, ate: string | null): [string, string][] {
  const a = L.slice(),
    u = a.at(-1);
  if (u && u[1] >= hoje) {
    a.pop();
    if (u[0] < hoje) a.push([u[0], somarDias(hoje, -1)]);
  }
  if (ate) a.push([hoje, ate]);
  return a.slice(-8);
}

/* ---------- a sequência com o dia livre ---------- */
/* os dias seguidos com algo feito; um dia sem nada usa um dia livre guardado (cada semana com a meta batida vale um, até 2) ou,
   sem dia livre, se recupera no dia seguinte com duas tarefas (um por semana). pausas: [de, até] da pausa por uns dias (só a sua) */
export function sequencia(c: CtxCasa, uid: string, batidas: Set<string>, pausas: [string, string][] = []) {
  const t = c.hoje,
    de = somarDias(t, -DIAS_DA_SEQUENCIA),
    cnt: Record<string, number> = {};
  c.conclusoes
    .filter(x => x.user_id === uid && !ehBonusDupla(x))
    .forEach(x => {
      const d = diaLocal(x.completed_at);
      if (d >= de && d <= t) cnt[d] = (cnt[d] || 0) + 1;
    });
  const out = { n: 0, livres: 0, usados: [] as string[], recuperados: [] as string[], recuperar: null as string | null };
  const primeiro = Object.keys(cnt).sort()[0];
  if (!primeiro) return out;
  const recw = new Set<string>(),
    emPausa = (d: string) => pausas.some(([a, z]) => d >= a && d <= z);
  for (let d = primeiro; d <= t; d = somarDias(d, 1)) {
    if (d > primeiro && deYmd(d).getDay() === 1 && batidas.has(somarDias(d, -7))) out.livres = Math.min(LIVRES_MAX, out.livres + 1);
    if (cnt[d]) out.n++;
    else if (d === t) {
      /* hoje ainda dá tempo */
    } else if (emPausa(d)) {
      /* em pausa: segura */
    } else if (out.n > 0 && out.livres > 0) {
      out.livres--;
      out.usados.push(d);
    } else if (out.n > 0 && !recw.has(inicioDaSemana(d))) {
      if ((cnt[somarDias(d, 1)] || 0) >= 2) {
        out.recuperados.push(d);
        recw.add(inicioDaSemana(d));
      } else if (somarDias(d, 1) === t) out.recuperar = d;
      else out.n = 0;
    } else out.n = 0;
  }
  return out;
}
/* o pedido do Hoje: ontem ficou sem nada e ainda dá para recuperar hoje (quantas tarefas faltam hoje) */
export function faltaParaRecuperar(c: CtxCasa, uid: string, s: ReturnType<typeof sequencia>) {
  if (!s.recuperar || !s.n) return 0;
  const hoje = c.conclusoes.filter(x => x.user_id === uid && !ehBonusDupla(x) && diaLocal(x.completed_at) === c.hoje).length;
  return Math.max(0, 2 - hoje);
}

/* ---------- missão em dupla ---------- */
export type Missao = {
  id: string;
  household_id?: string;
  ws: string;
  created_by: string;
  partner: string;
  kind: 'each' | 'sum';
  target: number;
  status: 'open' | 'active' | 'done' | 'no' | 'cancel';
  created_at: string;
  accepted_at: string | null;
  done_at: string | null;
};
export const DUO_OPCOES = { each: [3, 5, 8], sum: [50, 100, 150] } as const;
const VIVAS = ['open', 'active', 'done'];
const naMissao = (m: Missao, u: string) => m.created_by === u || m.partner === u;
export const missoesDaSemana = (c: CtxCasa, ms: Missao[], u: string) => ms.filter(m => m.ws === inicioDaSemana(c.hoje) && naMissao(m, u) && VIVAS.includes(m.status));
export const temMissao = (c: CtxCasa, ms: Missao[], u: string) => missoesDaSemana(c, ms, u).length > 0;
/* a sua missão desta semana (a que está valendo antes da que espera) */
export const minhaMissao = (c: CtxCasa, ms: Missao[]) =>
  missoesDaSemana(c, ms, c.eu).sort((a, b) => VIVAS.indexOf(b.status) - VIVAS.indexOf(a.status))[0] ?? null;
export const textoDaMissao = (m: Pick<Missao, 'kind' | 'target'>) => (m.kind === 'each' ? `${m.target} tarefas cada` : `${m.target} pts juntos`);
/* com quem dá para combinar: quem mora na casa e ainda não tem missão nesta semana */
export const livresParaMissao = (c: CtxCasa, ms: Missao[]) => c.membros.filter(m => m.user_id !== c.eu && !temMissao(c, ms, m.user_id));
/* igual a private.duo_progress: o que cada uma fez desde que topou, até domingo, sem "Só eu" e sem o bônus */
export function progressoDaMissao(m: Missao, cs: Feita[]) {
  const fim = somarDias(m.ws, 7),
    t0 = m.accepted_at ? Date.parse(m.accepted_at) : Infinity;
  const de = (u: string) => cs.filter(x => x.user_id === u && !x.private && !ehBonusDupla(x) && Date.parse(x.completed_at) >= t0 && diaLocal(x.completed_at) < fim);
  const v = (u: string) => (m.kind === 'each' ? de(u).length : de(u).reduce((s, x) => s + (x.points || 0), 0));
  const a = v(m.created_by),
    b = v(m.partner);
  return { a, b, ok: m.kind === 'each' ? a >= m.target && b >= m.target : a + b >= m.target };
}

/* ---------- a semana passada ---------- */
type Ida = { purchased_on: string; total: number | null };
/* até 2 frases automáticas, como no Saúde: o mercado, as tarefas a mais ou a menos e o prazo */
export function destaques(c: CtxCasa, ls: string, ws: string, idas: Ida[]) {
  const out: string[] = [],
    ps = somarDias(ls, -7),
    lista = semana(c, ls, ws).lista;
  const gasto = (a: string, b: string) => idas.filter(p => p.purchased_on >= a && p.purchased_on < b).reduce((s, p) => s + Number(p.total || 0), 0);
  const m1 = gasto(ls, ws),
    m0 = gasto(ps, ls);
  if (m1 > 0 && m0 > 0 && Math.abs(m1 - m0) / m0 >= 0.05) out.push(`Vocês gastaram ${fmtPct((Math.abs(m1 - m0) / m0) * 100)} ${m1 < m0 ? 'menos' : 'mais'} no mercado que na semana anterior.`);
  const antes = semana(c, ps, ls).lista.length,
    d = lista.length - antes;
  if (antes && d) out.push(d > 0 ? `Fizeram ${plural(d, 'tarefa', 'tarefas')} a mais que na semana anterior.` : `${d === -1 ? 'Foi' : 'Foram'} ${plural(-d, 'tarefa', 'tarefas')} a menos que na semana anterior.`);
  const noPrazo = lista.filter(x => x.on_time).length;
  if (out.length < 2 && lista.length >= 3) out.push(`${fmtPct((noPrazo / lista.length) * 100)} das tarefas feitas no prazo.`);
  return out.slice(0, 2);
}
/* o resumo da semana passada: meta, quanto cada um fez, a mais feita, os destaques e o prêmio. null: nada feito na semana */
export function semanaPassada(c: CtxCasa, idas: Ida[]) {
  const ws = inicioDaSemana(c.hoje),
    ls = somarDias(ws, -7);
  const s = semana(c, ls, ws);
  if (!s.lista.length) return null;
  const meta = metaDa(c, ls),
    batida = s.total >= meta,
    por = [...s.por].sort((a, b) => b.p - a.p);
  const cnt: Record<string, number> = {};
  s.lista.forEach(x => (cnt[x.title] = (cnt[x.title] || 0) + 1));
  const maisFeita = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0] ?? null;
  const pr = c.info.premio,
    modo = c.info.modoPremio;
  let premio: string | null = null;
  if (pr && modo === 'goal') premio = batida ? `Prêmio liberado: ${pr}` : `Não deu para o prêmio (${pr}) desta vez.`;
  if (pr && modo === 'winner' && por.length > 1) premio = por[0].p > por[1].p ? `${por[0].m.display_name} levou o prêmio: ${pr}` : `Empate! O prêmio (${pr}) fica para os dois.`;
  return { ls, total: s.total, mtotal: s.mtotal, meta, batida, n: s.lista.length, por, maisFeita, destaques: destaques(c, ls, ws, idas), premio };
}

/* ---------- Harmonia ---------- */
/* pontos de harmonia por semana encerrada: meta batida +3, 60% ou mais +1, abaixo de 60% −1, e +1 com as contas da casa da semana
   pagas em dia. O nível conquistado não se perde: a harmonia nunca cai abaixo do começo do maior nível já alcançado */
export const ESTAGIOS: [number, string, string][] = [
  [0, 'Primeiros passos', 'A casa começou a se organizar.'],
  [3, 'Ritmo', 'As tarefas entraram na rotina.'],
  [7, 'Parceria', 'Cada um faz a sua parte.'],
  [12, 'Constância', 'Semana após semana, sem largar.'],
  [18, 'Sintonia', 'Um nem precisa pedir para o outro.'],
  [25, 'Leveza', 'A casa anda sem peso.'],
  [33, 'Equilíbrio', 'Tudo dividido, tudo em dia.'],
  [42, 'Aconchego', 'Dá gosto chegar em casa.'],
  [52, 'Casa em dia', 'Organização virou hábito da casa.'],
  [64, 'Lar dos sonhos', 'O nível máximo. Agora é manter o brilho.'],
];
export const GANHO = { batida: 3, perto: 1, abaixo: -1, contas: 1 };
export const estagioDe = (h: number) => {
  let i = 0;
  while (i + 1 < ESTAGIOS.length && h >= ESTAGIOS[i + 1][0]) i++;
  return i;
};
/* a semana de cada conta da casa e se todas as que venceram nela foram pagas até o vencimento (billWeeks do PWA) */
export function semanasDasContas(contas: Conta[], pagamentos: (Pagamento & { created_at?: string | null })[], hoje: string) {
  const out: Record<string, boolean> = {},
    lista = contas.filter(b => !b.private),
    agora = mesChave(deYmd(hoje));
  if (!lista.length) return out;
  for (let k = somarMeses(agora, -12); k <= agora; k = somarMeses(k, 1))
    lista.forEach(b => {
      if (!contaNoMes(b, k, pagamentos)) return;
      const venc = vencimento(b, k),
        p = pagamentos.find(x => x.bill_id === b.id && String(x.month).slice(0, 10) === k),
        ok = !!p && p.paid !== false && !!p.created_at && diaLocal(p.created_at) <= venc;
      const ws = inicioDaSemana(venc);
      out[ws] = (out[ws] ?? true) && ok;
    });
  return out;
}
/* criadaEm: quando a casa começou (house_stats.created_at); a semana em que a casa foi criada não tira nada */
export function harmonia(c: CtxCasa, map: Record<string, number>, criadaEm: string, contas: Record<string, boolean>) {
  const cur = inicioDaSemana(c.hoje),
    primeira = inicioDaSemana(diaLocal(criadaEm));
  let ws = primeira < somarDias(cur, -7 * 104) ? somarDias(cur, -7 * 104) : primeira;
  let h = 0,
    melhor = 0,
    ultima: { ws: string; pts: number; pct: number; d: number; contas: boolean } | null = null;
  for (; ws < cur; ws = somarDias(ws, 7)) {
    const pts = map[ws] || 0,
      pct = pts / metaDa(c, ws),
      emDia = !!contas[ws];
    let d = (pct >= 1 ? GANHO.batida : pct >= 0.6 ? GANHO.perto : GANHO.abaixo) + (emDia ? GANHO.contas : 0);
    if (ws === primeira && d < 0) d = 0;
    const piso = ESTAGIOS[estagioDe(melhor)][0];
    h = Math.max(piso, h + d);
    melhor = Math.max(melhor, h);
    ultima = { ws, pts, pct, d, contas: emDia };
  }
  return { h, ultima, nivel: estagioDe(h) };
}

/* ---------- Casa em dia ---------- */
/* a tarefa atrasada (isLate do PWA): a limpeza que se repete por frequência e a mãe com tarefas dentro não atrasam */
export const atrasada = (t: TarefaCasa, ts: TarefaCasa[], hoje: string) =>
  t.status === 'open' &&
  !!t.due_date &&
  t.due_date < hoje &&
  !(t.recurrence_days && opcoes(t).f) &&
  !(opcoes(t).b && ts.some(k => k.status === 'open' && opcoes(k).in === t.id));
export type Estoque = { title: string; stock: number | null; stock_at: string | null };
/* o que tem em casa (stockOf do PWA): 2 tem, 1 acabando, 0 acabou; a compra depois de marcado devolve para "tem" */
export const estoqueDe = (t: Estoque, compras: { title: string; em: string }[]) => {
  if (t.stock == null || t.stock === 2) return 2;
  const k = chaveProduto(t.title),
    at = t.stock_at || '';
  return compras.some(i => chaveProduto(i.title) === k && i.em > at) ? 2 : t.stock;
};
export type AreaEmDia = { k: 'tarefas' | 'contas' | 'compras'; nome: string; p: number; porque: string; dica: string };
/* quanto da casa está em dia agora, por área (tarefas, contas, compras); o que é pessoal não entra; área sem nada para medir fica fora */
export function casaEmDia(
  c: CtxCasa,
  d: { contas: Conta[]; pagamentos: Pagamento[]; estoque: Estoque[]; comprados: { title: string; em: string }[]; veContas: boolean },
) {
  const t0 = c.hoje,
    areas: AreaEmDia[] = [];
  const late = c.tarefas.filter(t => !t.private && t.due_date && atrasada(t, c.tarefas, t0)).length;
  const feitas = c.conclusoes.filter(x => diaLocal(x.completed_at) > somarDias(t0, -7)).length;
  if (late + feitas)
    areas.push({
      k: 'tarefas',
      nome: 'Tarefas',
      p: feitas / (feitas + late),
      porque: late ? `${plural(late, 'atrasada', 'atrasadas')}` : 'Nada atrasado',
      dica: `${plural(late, 'tarefa atrasada', 'tarefas atrasadas')}`,
    });
  if (d.veContas) {
    const k = mesChave(deYmd(t0)),
      lista = d.contas.filter(b => contaNoMes(b, k, d.pagamentos));
    const venc = lista.filter(b => !b.private && vencimento(b, k) <= t0);
    const abertas = venc.filter(b => {
      const p = d.pagamentos.find(x => x.bill_id === b.id && String(x.month).slice(0, 10) === k);
      return !(p && p.paid !== false);
    }).length;
    if (lista.length)
      areas.push({
        k: 'contas',
        nome: 'Contas',
        p: venc.length ? 1 - abertas / venc.length : 1,
        porque: abertas ? `${plural(abertas, 'vencida', 'vencidas')} sem pagar` : 'Tudo pago até hoje',
        dica: `${plural(abertas, 'conta vencida', 'contas vencidas')}`,
      });
  }
  const st = d.estoque.map(t => estoqueDe(t, d.comprados)),
    fim = st.filter(v => v === 1).length,
    acabou = st.filter(v => v === 0).length;
  if (st.length)
    areas.push({
      k: 'compras',
      nome: 'Compras',
      p: st.reduce((s, v) => s + v / 2, 0) / st.length,
      porque: acabou || fim ? [acabou && `${acabou} acabou`, fim && `${fim} acabando`].filter(Boolean).join(', ') : 'Tudo em casa',
      dica: `${plural(acabou + fim, 'produto acabando', 'produtos acabando')}`,
    });
  const pct = areas.length ? Math.round((areas.reduce((s, a) => s + a.p, 0) / areas.length) * 100) : 100;
  const pior = [...areas].sort((a, b) => a.p - b.p)[0] ?? null;
  return { pct, areas, frase: pct >= 100 ? 'Tudo em dia. Mandaram bem!' : pior ? `Para subir: ${pior.dica}` : '' };
}

/* ---------- Quem fez o quê (7, 15 ou 30 dias) ---------- */
/* o período de Quem fez o quê (Gus 02/11: dava para ver só o mês de agora): k = 0 é a semana (de segunda) ou o mês de agora, até
   hoje; -1 o anterior, inteiro, e assim por diante. As conclusões são lidas dos últimos 120 dias (partes.ts), então volta até o
   primeiro período que começa dentro deles (minK), para não mostrar um mês pela metade */
export const DIAS_LIDOS = 120;
export function periodoDeQuemFez(hoje: string, p: 'semana' | 'mes', k: number) {
  const de = p === 'semana' ? somarDias(inicioDaSemana(hoje), 7 * k) : somarMeses(hoje.slice(0, 8) + '01', k);
  const fim = p === 'semana' ? somarDias(de, 6) : somarDias(de, diasNoMes(de) - 1);
  const ate = k === 0 ? hoje : fim;
  const dias = Math.round((deYmd(ate).getTime() - deYmd(de).getTime()) / 864e5) + 1;
  const ano = de.slice(0, 4) === hoje.slice(0, 4) ? '' : ` de ${de.slice(0, 4)}`;
  const nome =
    p === 'semana' ? (k === 0 ? 'Esta semana' : k === -1 ? 'Semana passada' : `${curto(de)} a ${curto(fim)}`) : k === 0 ? 'Este mês' : (m => m[0].toUpperCase() + m.slice(1))(nomeMes(de)) + ano;
  const limite = somarDias(hoje, -DIAS_LIDOS);
  let minK = 0;
  while ((p === 'semana' ? somarDias(inicioDaSemana(hoje), 7 * (minK - 1)) : somarMeses(hoje.slice(0, 8) + '01', minK - 1)) >= limite) minK--;
  return { de, ate, dias, nome, minK };
}

export function quemFez(c: CtxCasa, dias: number, jogo: boolean, ate = c.hoje) {
  const t0 = ate,
    de = somarDias(t0, -(dias - 1));
  const lista = Array.from({ length: dias }, (_, i) => somarDias(t0, i - dias + 1));
  const noPeriodo = daCasa(c).filter(x => diaLocal(x.completed_at) >= de && diaLocal(x.completed_at) <= t0);
  const porDia = lista.map(d => {
    const xs = noPeriodo.filter(x => diaLocal(x.completed_at) === d);
    return { dia: d, n: xs.length, por: c.membros.map(m => xs.filter(x => x.user_id === m.user_id).length) };
  });
  const media = porDia.reduce((s, a) => s + a.n, 0) / dias;
  const noPrazo = noPeriodo.length ? (noPeriodo.filter(x => x.on_time).length / noPeriodo.length) * 100 : 0;
  const pts = noPeriodo.reduce((s, x) => s + (x.points || 0), 0);
  const atrasadas = c.tarefas.filter(t => atrasada(t, c.tarefas, c.hoje)).length;
  const diasComTarefa = new Set(noPeriodo.map(x => diaLocal(x.completed_at))).size;
  const por = c.membros.map(m => {
    const meu = noPeriodo.filter(x => x.user_id === m.user_id),
      cnt = meu.reduce<Record<string, number>>((o, x) => ((o[x.title] = (o[x.title] || 0) + 1), o), {});
    return { m, n: meu.length, p: meu.reduce((s, x) => s + (x.points || 0), 0), maisFeita: Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null };
  });
  const tot = por.reduce((s, x) => s + x.n, 0);
  const top5 = Object.entries(noPeriodo.reduce<Record<string, number>>((o, x) => ((o[x.title] = (o[x.title] || 0) + 1), o), {}))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return { n: noPeriodo.length, noPrazo, pts, atrasadas, diasComTarefa, porDia, media, por, tot, top5, jogo };
}

/* a semana (de segunda) ou o mês de agora, por pessoa: quantas tarefas, quantos pontos e a mais feita (o livre de Quem fez o quê) */
export function quemFezAgora(c: CtxCasa, periodo: 'semana' | 'mes', faixa?: { de: string; ate: string }) {
  const de = faixa?.de ?? (periodo === 'semana' ? inicioDaSemana(c.hoje) : c.hoje.slice(0, 8) + '01'),
    ate = faixa?.ate ?? c.hoje;
  const noPeriodo = daCasa(c).filter(x => diaLocal(x.completed_at) >= de && diaLocal(x.completed_at) <= ate);
  return c.membros
    .map(m => {
      const meu = noPeriodo.filter(x => x.user_id === m.user_id),
        cnt = meu.reduce<Record<string, number>>((o, x) => ((o[x.title] = (o[x.title] || 0) + 1), o), {});
      return { m, n: meu.length, p: meu.reduce((s, x) => s + (x.points || 0), 0), maisFeita: Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null };
    })
    .sort((a, b) => b.n - a.n || b.p - a.p);
}

/* porcentagens que somam 100 (pcts do PWA, maior resto), com 1 casa */
export function pcts(vals: number[], casas = 1) {
  const tot = vals.reduce((s, v) => s + v, 0);
  if (!tot) return vals.map(() => 0);
  const f = 10 ** casas,
    raw = vals.map(v => (v / tot) * 100 * f),
    base = raw.map(Math.floor);
  let resto = 100 * f - base.reduce((s, v) => s + v, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (resto > 0) {
        base[i]++;
        resto--;
      }
    });
  return base.map(v => v / f);
}
export { fmtPct };
export type { Membro };

/* O placar fora de vista (Gus, 05/12/2026, DEC-M-035: "Ficar só com a Liga"): Pontos e prêmios, o desafio e o prêmio da semana, os
   combinados, a sequência, a missão em dupla e os "+pts" das listas saem das telas. A Liga, as bordas e os títulos ficam, e o banco
   segue somando os pontos (a Liga é feita deles). Voltar = true aqui. */
export const PLACAR_NA_TELA = false;
export const placarNaTela = (jogo: boolean) => PLACAR_NA_TELA && jogo;
