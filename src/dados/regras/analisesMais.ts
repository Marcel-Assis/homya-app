/* As Análises detalhadas (Gus 06/12/2026: "mais detalhada e exata pro usuário entender sua vida financeira"). Tudo sai do mesmo
   mês das Análises (totalDoMes com soReal: só o que já saiu, sem previsão, Gus 22/11), então cada número aqui fecha com a rosca:
   os itens de cada tipo somam o tipo, os tipos somam o total. Sem tela: a tela é src/app/(abas)/analises.tsx.
   - itensQueSairam: cada coisa que saiu no mês (conta paga, gasto, compra do mercado, carro, a sua parte da casa), com o tipo;
   - fixasEDiaADia: o que é de todo mês (contas) e o do dia a dia (gastos, mercado, carro);
   - ritmo: quanto saiu por dia;
   - contasQueMudaram: a conta que veio bem acima (ou abaixo) da média dos meses antes;
   - mercadoDoMes: quantas idas, quanto por ida, contra o mês passado;
   - resumoParaIA / resumoDoAnoParaIA: o mês ou o ano em números, para a IA sugerir sem fazer conta (ela só lê);
   - anoEmDetalhe e contasQueSubiramNoAno: o ano em detalhe (no fim do arquivo). */
import { deYmd, diasNoMes, mesChave, somarMeses } from '@/lib/datas';
import { centavos, contasDoMes, pagamentoDe, paga, type DadosDinheiro, type Mes, type Vista } from './dinheiro';
import { vencimento } from './hoje';
import type { Fatia } from './analises';

export type ItemSaiu = { t: string; v: number; d: string; tipo: string; sub: string; fixa: boolean };

/* o que a linha diz de cada saída, igual à lista de Gastos (DEC-M-180, Gus 14/12/2026): a conta é "Conta paga", a compra é
   "Compra do mercado", o carro vem pelo nome; o gasto, pelo tipo (nomeTipo traduz o nome guardado) */
export const tipoNaLinha = (x: ItemSaiu, nomeTipo: (t: string) => string) =>
  x.sub === 'Conta' ? 'Conta paga' : x.sub === 'Mercado' ? 'Compra do mercado' : x.tipo === 'Carro' && x.sub ? x.sub : nomeTipo(x.tipo);

/* cada coisa que saiu, com os mesmos valores e tipos de M.tipos (o Guardar fica fora, como nas Análises) */
export function itensQueSairam(M: Mes): ItemSaiu[] {
  const out: ItemSaiu[] = [];
  M.lista.forEach((c, i) => {
    const v = M.vals[i]?.v ?? 0;
    if (!(v > 0) || c.category === 'Guardar' || M.vals[i].nada) return;
    const p = M.pgs[i];
    out.push({ t: c.title, v: centavos(v), d: String((p && p.paid_on) || vencimento(c, M.k)).slice(0, 10), tipo: c.category || 'Outros', sub: 'Conta', fixa: true });
  });
  M.gs.forEach(x => out.push({ t: x.title, v: centavos(Number(x.amount)), d: x.day.slice(0, 10), tipo: x.category || 'Outros', sub: 'Gasto', fixa: false }));
  M.idas.forEach(p => Number(p.total) > 0 && out.push({ t: p.store || 'Mercado', v: centavos(Number(p.total)), d: p.purchased_on.slice(0, 10), tipo: 'Mercado', sub: 'Mercado', fixa: false }));
  M.carroL.forEach(l => l.v > 0 && out.push({ t: l.t, v: centavos(l.v), d: l.d.slice(0, 10), tipo: 'Carro', sub: M.carroNome, fixa: false }));
  if (M.parteCasa && M.parteCasa.v > 0)
    out.push({ t: 'Sua parte da casa', v: M.parteCasa.v, d: '', tipo: 'Sua parte da casa', sub: M.parteCasa.poe ? 'O que você põe na casa' : 'O que você pagou da casa', fixa: true });
  return out.sort((a, b) => b.v - a.v || b.d.localeCompare(a.d));
}

/* os itens de uma fatia da rosca; "Outros" junta os tipos que não ganharam fatia própria */
export function itensDaFatia(itens: ItemSaiu[], fatia: string, fatias: Fatia[]) {
  if (fatia !== 'Outros') return itens.filter(x => x.tipo === fatia);
  const proprios = new Set(fatias.filter(f => f.tipo !== 'Outros').map(f => f.tipo));
  return itens.filter(x => !proprios.has(x.tipo));
}

/* o de todo mês (contas e a sua parte da casa) e o do dia a dia (gastos, mercado e carro) */
export function fixasEDiaADia(itens: ItemSaiu[]) {
  const fixas = centavos(itens.reduce((s, x) => s + (x.fixa ? x.v : 0), 0)), dia = centavos(itens.reduce((s, x) => s + (x.fixa ? 0 : x.v), 0));
  return { fixas, dia, total: centavos(fixas + dia) };
}

/* quanto saiu por dia: no mês aberto, até hoje; num mês que passou, o mês inteiro */
export function ritmo(total: number, k: string, hoje: string) {
  const atual = k === mesChave(deYmd(hoje)), dias = atual ? deYmd(hoje).getDate() : diasNoMes(k);
  return { porDia: centavos(total / Math.max(1, dias)), dias };
}

/* a conta que veio diferente: o valor pago no mês contra a média do que foi pago nos até 3 meses antes. Só conta de todo mês,
   paga nos dois lados, e só quando a diferença passa de 10% e de R$ 5 (para não avisar centavos) */
export type ContaMudou = { t: string; v: number; media: number; dif: number; meses: number };
export function contasQueMudaram(d: DadosDinheiro, k: string, vista: Vista, max = 4): ContaMudou[] {
  const out: ContaMudou[] = [];
  for (const c of contasDoMes(d.contas, k, d.pagamentos, vista)) {
    if (c.category === 'Guardar' || c.recurring === false || c.installments) continue;
    const p = pagamentoDe(c, k, d.pagamentos);
    if (!paga(p)) continue;
    const antes = [1, 2, 3]
      .map(n => pagamentoDe(c, somarMeses(k, c.yearly ? -12 * n : -n), d.pagamentos))
      .filter(x => paga(x))
      .map(x => Number(x!.amount));
    if (!antes.length) continue;
    const v = Number(p!.amount), media = centavos(antes.reduce((s, x) => s + x, 0) / antes.length), dif = centavos(v - media);
    if (Math.abs(dif) >= 5 && Math.abs(dif) >= media * 0.1) out.push({ t: c.title, v: centavos(v), media, dif, meses: antes.length });
  }
  out.sort((a, b) => Math.abs(b.dif) - Math.abs(a.dif));
  return out.slice(0, max);
}

/* o mercado do mês: quantas idas, quanto em cada uma, e o mês passado inteiro para comparar */
export function mercadoDoMes(M: Mes, antes: Mes | null) {
  const n = M.idas.filter(p => Number(p.total) > 0).length;
  return { n, total: M.mercado, porIda: n ? centavos(M.mercado / n) : 0, antes: antes ? antes.mercado : null, nAntes: antes ? antes.idas.filter(p => Number(p.total) > 0).length : null };
}

/* o mês em números, curto, para a IA avaliar (ela não soma nada: recebe pronto). Sem nomes de pessoas nem valores de cada gasto
   pequeno: os tipos, as maiores saídas, as contas que mudaram, o mercado e a renda */
export function resumoParaIA(o: {
  mes: string;
  atual: boolean;
  dia: number;
  renda: number;
  saiu: number;
  guardado: number;
  antes: number | null;
  fatias: Fatia[];
  fixas: number;
  dia_a_dia: number;
  maiores: ItemSaiu[];
  mudaram: ContaMudou[];
  mercado: ReturnType<typeof mercadoDoMes>;
  limites: { c: string; L: number; v: number }[];
  seis: { k: string; saiu: number }[];
}) {
  const r = (v: number) => Math.round(v);
  return {
    mes: o.mes,
    parcial: o.atual ? `até o dia ${o.dia}` : 'mês fechado',
    renda: r(o.renda),
    saiu: r(o.saiu),
    guardado: r(o.guardado),
    mes_anterior_ate_o_mesmo_dia: o.antes == null ? null : r(o.antes),
    por_tipo: o.fatias.map(f => ({ tipo: f.tipo, valor: r(f.v), pct: f.pct })),
    fixas: r(o.fixas),
    dia_a_dia: r(o.dia_a_dia),
    maiores: o.maiores.slice(0, 5).map(x => ({ o_que: x.t.slice(0, 40), tipo: x.tipo, valor: r(x.v) })),
    contas_que_mudaram: o.mudaram.map(x => ({ conta: x.t.slice(0, 40), valor: r(x.v), media: r(x.media) })),
    mercado: { idas: o.mercado.n, total: r(o.mercado.total), por_ida: r(o.mercado.porIda), mes_anterior: o.mercado.antes == null ? null : r(o.mercado.antes) },
    limites: o.limites.map(x => ({ tipo: x.c, limite: r(x.L), usado: r(x.v) })),
    ultimos_meses: o.seis.map(x => ({ mes: x.k.slice(0, 7), saiu: r(x.saiu) })),
  };
}

/* ---------- o ano em detalhe (Gus 06/12/2026: "o ano está com pouca informação") ----------
   Os meses do ano (anoDinheiro.feitos), cada um com os itens que saíram: os itens agrupados pelo nome (o iFood 12 vezes vira uma
   linha), fixas × dia a dia, o mercado do ano, o que mais subiu nos últimos 3 meses contra os de antes e as contas que mais
   subiram do primeiro ao último mês pago. */
export type Agrupado = { t: string; tipo: string; v: number; n: number };
export function agrupar(itens: ItemSaiu[]): Agrupado[] {
  const m = new Map<string, Agrupado>();
  for (const x of itens) {
    const ch = `${x.tipo}|${x.t.trim().toLowerCase()}`;
    const o = m.get(ch) ?? { t: x.t.trim(), tipo: x.tipo, v: 0, n: 0 };
    o.v = centavos(o.v + x.v);
    o.n++;
    m.set(ch, o);
  }
  return [...m.values()].sort((a, b) => b.v - a.v);
}

export function anoEmDetalhe(meses: { k: string; M: Mes; tipos: Record<string, number>; renda: number; sobra: number | null }[]) {
  const itens = meses.flatMap(x => itensQueSairam(x.M));
  const grupos = agrupar(itens);
  const fd = fixasEDiaADia(itens);
  const idas = meses.reduce((s, x) => s + x.M.idas.filter(p => Number(p.total) > 0).length, 0);
  const mercado = centavos(meses.reduce((s, x) => s + x.M.mercado, 0));
  const renda = centavos(meses.reduce((s, x) => s + (x.sobra != null ? x.renda : 0), 0));
  const sobra = centavos(meses.reduce((s, x) => s + (x.sobra ?? 0), 0));
  // o que mais subiu: a média dos últimos 3 meses contra a dos meses antes (só com 5 meses ou mais, senão não diz nada)
  let subiu: { tipo: string; antes: number; agora: number } | null = null;
  if (meses.length >= 5) {
    const ult = meses.slice(-3), ant = meses.slice(0, -3);
    const tipos = new Set(meses.flatMap(x => Object.keys(x.tipos)));
    for (const t of tipos) {
      if (t === 'Guardar') continue;
      const a = ant.reduce((s, x) => s + (x.tipos[t] || 0), 0) / ant.length, b = ult.reduce((s, x) => s + (x.tipos[t] || 0), 0) / ult.length;
      if (a > 0 && b - a >= 20 && b / a >= 1.15 && (!subiu || b - a > subiu.agora - subiu.antes)) subiu = { tipo: t, antes: centavos(a), agora: centavos(b) };
    }
  }
  return {
    grupos, fd, mercado: { idas, total: mercado, porIda: idas ? centavos(mercado / idas) : 0 },
    taxa: renda > 0 ? Math.round((sobra / renda) * 1000) / 10 : null, subiu,
  };
}

/* as contas de todo mês que mais subiram no ano: o primeiro valor pago contra o último (só as que subiram 10% e R$ 5 ou mais) */
export function contasQueSubiramNoAno(d: DadosDinheiro, Y: number, vista: Vista, max = 4): ContaMudou[] {
  const out: ContaMudou[] = [];
  const ks = Array.from({ length: 12 }, (_, i) => `${Y}-${String(i + 1).padStart(2, '0')}-01`);
  const contas = new Map(ks.flatMap(k => contasDoMes(d.contas, k, d.pagamentos, vista)).map(c => [c.id, c]));
  for (const c of contas.values()) {
    if (c.category === 'Guardar' || c.recurring === false || c.installments || c.yearly) continue;
    const pagos = ks.map(k => pagamentoDe(c, k, d.pagamentos)).filter(p => paga(p)).map(p => Number(p!.amount));
    if (pagos.length < 2) continue;
    const a = pagos[0], b = pagos[pagos.length - 1], dif = centavos(b - a);
    if (dif >= 5 && dif >= a * 0.1) out.push({ t: c.title, v: centavos(b), media: centavos(a), dif, meses: pagos.length });
  }
  out.sort((x, y) => y.dif - x.dif);
  return out.slice(0, max);
}

/* o ano em números para a IA (o mesmo jeito do mês) */
export function resumoDoAnoParaIA(o: {
  ano: number; meses: { k: string; saiu: number; sobra: number | null }[]; total: number; media: number; guardou: number; fatias: Fatia[];
  det: ReturnType<typeof anoEmDetalhe>; subiram: ContaMudou[];
}) {
  const r = (v: number) => Math.round(v);
  return {
    ano: o.ano,
    meses_com_dados: o.meses.length,
    saiu: r(o.total), media_por_mes: r(o.media), guardou: r(o.guardou), sobrou_da_renda_pct: o.det.taxa,
    por_mes: o.meses.map(x => ({ mes: x.k.slice(0, 7), saiu: r(x.saiu), sobrou: x.sobra == null ? null : r(x.sobra) })),
    por_tipo: o.fatias.map(f => ({ tipo: f.tipo, valor: r(f.v), pct: f.pct })),
    fixas: r(o.det.fd.fixas), dia_a_dia: r(o.det.fd.dia),
    maiores: o.det.grupos.slice(0, 6).map(g => ({ o_que: g.t.slice(0, 40), tipo: g.tipo, vezes: g.n, valor: r(g.v) })),
    mercado: { idas: o.det.mercado.idas, total: r(o.det.mercado.total), por_ida: r(o.det.mercado.porIda) },
    mais_subiu: o.det.subiu ? { tipo: o.det.subiu.tipo, media_antes: r(o.det.subiu.antes), media_3_ultimos_meses: r(o.det.subiu.agora) } : null,
    contas_que_subiram: o.subiram.map(x => ({ conta: x.t.slice(0, 40), primeiro: r(x.media), ultimo: r(x.v) })),
  };
}
