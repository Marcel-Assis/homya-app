/* Dar vontade de voltar ao app todo dia (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia; DEC-M-125 a 128).
   As regras sem tela (testadas em __tests__/voltar.test.ts):
   - novidadesDaCasa: o que os outros moradores fizeram desde a última vez que a pessoa viu a linha "Desde ontem na casa" do Hoje.
     Com 'meu' (o padrão), só o que tem a ver com ela: a conta que ela vê, o item que ela pôs na lista, a tarefa dela ou que ela criou;
   - fechar o dia: o que sobrou de hoje, se o dia já foi fechado e quando o botão aparece no cartão (depois das 20h);
   - evolucao: cada pessoa comparada só com ela mesma (Gus 12/12 19:10Z: sem competição entre moradores). Só entra o que melhorou
     ou ficou igual; o que piorou fica quieto. A dupla de hábitos (thread "Fazer hábitos junto com alguém da casa") reaproveita. */
import { DIAS_SEMANA, deYmd, somarDias, somarMeses, diaLocal } from '@/lib/datas';
import type { Conclusao, Conta, ItemHoje, Membro, Pagamento, Tarefa } from './hoje';
import { vencimento } from './hoje';
import type { Compra, ItemCompra } from './compras';
import type { Entrada, Habito } from './habitos/base';

export type CasaFaz = 'meu' | 'tudo' | 'nada';
export type Novidade = { id: string; uid: string; quem: string; texto: string; quando: string; tipo: 'conta' | 'compra' | 'tarefa' };

const primeiro = (n: string | null | undefined) => (n ?? '').trim().split(/\s+/)[0]?.slice(0, 20) || 'Alguém da casa';
const minusculo = (t: string) => t.trim().toLowerCase();
/* "A", "A e B", "A, B e mais 2" */
export const juntar = (xs: string[], max = 2) => {
  const v = xs.filter(Boolean);
  if (v.length <= 1) return v[0] ?? '';
  if (v.length <= max) return `${v.slice(0, -1).join(', ')} e ${v.at(-1)}`;
  return `${v.slice(0, max).join(', ')} e mais ${v.length - max}`;
};

/* a conta que tem a ver com a pessoa (a mesma regra dos avisos, billSees da função push) */
export const contaDaPessoa = (c: Pick<Conta, 'private' | 'created_by' | 'assigned_to' | 'remind_also'>, eu: string, membros: Pick<Membro, 'user_id'>[]) =>
  c.private
    ? c.created_by === eu
    : !c.assigned_to || c.assigned_to === eu || (c.remind_also ?? []).includes('all') || (c.remind_also ?? []).includes(eu) || !membros.some(m => m.user_id === c.assigned_to);

export function novidadesDaCasa(o: {
  eu: string;
  membros: Membro[];
  desde: string;
  modo: CasaFaz;
  contas: Conta[];
  pagamentos: (Pagamento & { created_at?: string | null })[];
  tarefas: Tarefa[];
  conclusoes: Conclusao[];
  idas: Compra[];
  itensIdas: (ItemCompra & { added_by?: string | null })[];
}): Novidade[] {
  if (o.modo === 'nada') return [];
  const casa = new Map(o.membros.map(m => [m.user_id, primeiro(m.display_name)]));
  const dosOutros = (uid: string | null | undefined): uid is string => !!uid && uid !== o.eu && casa.has(uid);
  const out: Novidade[] = [];
  for (const p of o.pagamentos) {
    if (p.paid === false || !p.created_at || p.created_at <= o.desde || !dosOutros(p.paid_by)) continue;
    const c = o.contas.find(x => x.id === p.bill_id);
    if (!c || c.private) continue;
    if (o.modo === 'meu' && !contaDaPessoa(c, o.eu, o.membros)) continue;
    out.push({ id: `p:${p.id}`, uid: p.paid_by, quem: casa.get(p.paid_by)!, texto: `${casa.get(p.paid_by)} pagou ${c.title.trim()}`, quando: p.created_at, tipo: 'conta' });
  }
  for (const c of o.idas) {
    if (c.private || !c.created_at || c.created_at <= o.desde || !dosOutros(c.created_by)) continue;
    const seus = o.itensIdas.filter(i => i.purchase_id === c.id && i.added_by === o.eu).map(i => minusculo(i.title));
    if (!seus.length && o.modo === 'meu') continue;
    const quem = casa.get(c.created_by)!;
    out.push({ id: `c:${c.id}`, uid: c.created_by, quem, texto: seus.length ? `${quem} comprou ${juntar(seus, 2)}` : `${quem} fez as compras`, quando: c.created_at, tipo: 'compra' });
  }
  for (const f of o.conclusoes) {
    if (f.private || f.completed_at <= o.desde || !dosOutros(f.user_id)) continue;
    const t = f.task_id ? o.tarefas.find(x => x.id === f.task_id) : undefined;
    if (o.modo === 'meu' && !(t && (t.assigned_to === o.eu || t.created_by === o.eu))) continue;
    const quem = casa.get(f.user_id)!;
    out.push({ id: `f:${f.id}`, uid: f.user_id, quem, texto: `${quem} fez ${minusculo(f.title)}`, quando: f.completed_at, tipo: 'tarefa' });
  }
  return out.sort((a, b) => b.quando.localeCompare(a.quando));
}

/* a linha do Hoje: "Ana pagou a Luz e Léo comprou leite" e, embaixo, "Desde ontem na casa · e mais 1" */
export function linhaDasNovidades(ns: Novidade[], desde: string, hoje: string) {
  if (!ns.length) return null;
  const dois = ns.slice(0, 2).map(n => n.texto);
  const d = diaLocal(desde);
  const quando = d >= hoje ? 'Hoje na casa' : d === somarDias(hoje, -1) ? 'Desde ontem na casa' : 'Desde a última vez na casa';
  return { titulo: dois.join(' e '), detalhe: ns.length > 2 ? `${quando} · e mais ${ns.length - 2}` : quando, rostos: [...new Set(ns.map(n => n.uid))].slice(0, 3) };
}

/* ---------- Fechar o dia (DEC-M-128) ---------- */
/* o que sobrou de hoje e se marca: a tarefa (com "Amanhã"), a tarefa com tarefas dentro, a conta, a etapa e a refeição */
export const sobrouDoDia = (itens: ItemHoje[]) =>
  itens.filter(i => i.tipo === 'tarefa' || (i.tipo === 'bloco' && i.dentro.length > 0) || i.tipo === 'conta' || i.tipo === 'etapa' || i.tipo === 'refeicao');
export const diaFechado = (fechados: [string, number, number][] | null | undefined, dia: string) => (fechados ?? []).find(f => f[0] === dia) ?? null;
/* o botão "Fechar o dia" no cartão: das 20h até o fim do dia, quando sobrou algo e o dia ainda não foi fechado */
export const HORA_DO_FECHAR = 20;
export const mostrarFechar = (minutos: number, sobrou: number, fechado: boolean) => !fechado && sobrou > 0 && minutos >= HORA_DO_FECHAR * 60;
/* o rótulo do cartão fechado: "6 feitas · 1 amanhã" */
export const rotuloDoFechado = (feitas: number, amanha: number) =>
  [`${feitas} ${feitas === 1 ? 'feita' : 'feitas'}`, amanha ? `${amanha} amanhã` : null].filter(Boolean).join(' · ');

/* ---------- Sua evolução (DEC-M-126) ---------- */
export type Evolucao = { id: string; icone: 'receipt' | 'droplet' | 'trend' | 'sparkles' | 'moon'; titulo: string; detalhe: string; frase: string };

const inicioDaSemana = (dia: string) => somarDias(dia, -((deYmd(dia).getDay() + 6) % 7)); // segunda
const entre = (d: string, de: string, ate: string) => d >= de && d <= ate;
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));
/* "no sábado passado", "na segunda passada" */
export const diaPassado = (dia: string) => {
  const n = DIAS_SEMANA[deYmd(dia).getDay()];
  return n === 'sábado' || n === 'domingo' ? `no ${n} passado` : `na ${n} passada`;
};

/* hoje contra o mesmo dia da semana passada, no que a pessoa fez (a frase do dia fechado) */
export function hojeContraSemanaPassada(conclusoes: Conclusao[], eu: string, hoje: string): string | null {
  const meu = conclusoes.filter(c => c.user_id === eu);
  const n = meu.filter(c => diaLocal(c.completed_at) === hoje).length;
  const antes = meu.filter(c => diaLocal(c.completed_at) === somarDias(hoje, -7)).length;
  if (!n) return null;
  if (n > antes) return `${n - antes} a mais que ${diaPassado(hoje)}.`;
  if (n === antes) return `O mesmo que ${diaPassado(hoje)}.`;
  return null;
}

/* os prontos que se somam na semana (corrida em km, leitura em páginas, estudo em horas, contador) */
const SOMA = new Set(['run', 'read', 'study', 'count']);

export function evolucao(o: {
  eu: string;
  hoje: string;
  conclusoes: Conclusao[];
  habitos: Habito[];
  entradas: Entrada[];
  contas: Conta[];
  pagamentos: Pagamento[];
  fechados?: [string, number, number][] | null;
}): Evolucao[] {
  const out: Evolucao[] = [];
  const ini = inicioDaSemana(o.hoje), ini0 = somarDias(ini, -7), fim0 = somarDias(o.hoje, -7);
  const soma = (g: Habito, de: string, ate: string) => o.entradas.filter(e => e.goal_id === g.id && e.user_id === o.eu && entre(e.on_day, de, ate)).reduce((s, e) => s + Number(e.amount || 0), 0);
  const meus = o.habitos.filter(g => g.created_by === o.eu && g.status === 'active');

  /* água: % a mais que a semana passada, até o mesmo dia */
  const agua = meus.find(g => g.kind === 'water');
  if (agua) {
    const a = soma(agua, ini, o.hoje), b = soma(agua, ini0, fim0);
    const pct = b > 0 ? Math.round(((a - b) / b) * 100) : 0;
    if (b > 0 && pct >= 5)
      out.push({ id: 'agua', icone: 'droplet', titulo: `Água: ${pct}% a mais`, detalhe: 'que na semana passada', frase: `${pct}% mais água que na semana passada.` });
  }
  /* o que se soma (corrida em km, leitura em páginas…): o que cresceu da semana passada para esta */
  for (const g of meus.filter(x => SOMA.has(x.kind) && x.unit)) {
    const a = soma(g, ini, o.hoje), b = soma(g, ini0, fim0);
    if (a > b && b > 0) {
      const u = g.unit ? ` ${g.unit}` : '';
      out.push({ id: `h:${g.id}`, icone: 'trend', titulo: `${g.title}: ${fmt(a)}${u}`, detalhe: `${fmt(a - b)}${u} a mais que a semana passada`, frase: `${g.title}: ${fmt(a - b)}${u} a mais que a semana passada.` });
    }
    if (out.length >= 3) break;
  }
  /* contas pagas em dia: os meses seguidos, para trás a partir do mês passado, em que tudo o que a pessoa pagou foi até o vencimento */
  let meses = 0;
  for (let k = somarMeses(o.hoje.slice(0, 8) + '01', -1), i = 0; i < 12; i++, k = somarMeses(k, -1)) {
    const ps = o.pagamentos.filter(p => p.paid !== false && p.paid_by === o.eu && String(p.month).slice(0, 10) === k);
    if (!ps.length) break;
    const atrasou = ps.some(p => {
      const c = o.contas.find(x => x.id === p.bill_id);
      return !!c && !!p.paid_on && String(p.paid_on).slice(0, 10) > vencimento(c, k);
    });
    if (atrasou) break;
    meses++;
  }
  if (meses >= 2) out.push({ id: 'contas', icone: 'receipt', titulo: 'Tudo pago em dia', detalhe: `há ${meses} meses seguidos`, frase: `Tudo pago em dia há ${meses} meses.` });
  /* as tarefas que a pessoa fez nesta semana contra a passada, até o mesmo dia */
  const meu = o.conclusoes.filter(c => c.user_id === o.eu);
  const n = meu.filter(c => entre(diaLocal(c.completed_at), ini, o.hoje)).length;
  const n0 = meu.filter(c => entre(diaLocal(c.completed_at), ini0, fim0)).length;
  if (n > 0 && n >= n0)
    out.push({
      id: 'tarefas', icone: 'sparkles', titulo: `Tarefas: ${n} nesta semana`,
      detalhe: n > n0 ? `${n - n0} a mais que a semana passada` : 'o mesmo ritmo da semana passada',
      frase: n > n0 ? `${n - n0} ${n - n0 === 1 ? 'tarefa' : 'tarefas'} a mais que na semana passada.` : 'O mesmo ritmo de tarefas da semana passada.',
    });
  /* os dias fechados neste mês contra o mês passado até o mesmo dia */
  const fx = o.fechados ?? [];
  const mes = o.hoje.slice(0, 7), mes0 = somarMeses(o.hoje.slice(0, 8) + '01', -1).slice(0, 7), diaN = o.hoje.slice(8, 10);
  const f = fx.filter(x => x[0].slice(0, 7) === mes).length, f0 = fx.filter(x => x[0].slice(0, 7) === mes0 && x[0].slice(8, 10) <= diaN).length;
  if (f > 0 && f >= f0)
    out.push({ id: 'fechados', icone: 'moon', titulo: `Dias fechados: ${f}`, detalhe: f > f0 && f0 > 0 ? 'mais que no mês passado' : 'neste mês', frase: `${f} ${f === 1 ? 'dia fechado' : 'dias fechados'} neste mês.` });
  return out;
}
