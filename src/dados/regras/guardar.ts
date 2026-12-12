/* Guardar e quitar, sem tela (js/goals.js e caixinhasHtml em js/bills.js do PWA): os objetivos de juntar dinheiro e de quitar
   dívida, que moram em Finanças. O que já tem é o que foi lançado à mão ("Guardei", "Tirei", "Paguei", em goal_entries) mais os
   pagamentos da conta ligada (a conta "Guardar: …" que o app cria, ou a dívida ligada a uma conta). Na casa, cada lançamento
   conta para quem pôs. Seu: os seus e os da casa em que você põe; Da casa: os da casa; Tudo: todos os que você vê. */
import { brl, diasEntre, deYmd, nomeMes, ymd } from '@/lib/datas';
import { centavos, paga, type Vista } from './dinheiro';
import type { Conta, Membro, Pagamento } from './hoje';

export type Objetivo = {
  id: string;
  title: string;
  emoji: string | null;
  kind: 'save' | 'debt' | string;
  target: number | null;
  due: string | null;
  private: boolean | null;
  contrib: string | null;
  contributors: string[] | null;
  bill_id: string | null;
  status: string;
  created_by: string;
  created_at: string;
  /* na dívida: os juros (% ao mês), a parcela mínima e o dia (Finanças completa, v217 não muda o banco: goals.cfg já existe) */
  cfg?: Record<string, unknown> | null;
};
export type Lancamento = { id: string; goal_id: string; user_id: string; amount: number; note: string | null; on_day: string; created_at: string };
/* uma linha do histórico: o lançamento à mão (entrada) ou o pagamento da conta ligada */
export type Vez = { id: string; uid: string | null; v: number; dia: string; em: string; conta: boolean; repetida?: boolean };

export const ehGuardar = (g: Objetivo) => (g.kind === 'save' || g.kind === 'debt') && g.status === 'active';
const dono = (g: Objetivo, eu: string) => g.created_by === eu;

/* os objetivos que aparecem em Finanças, na visão aberta (guardarGoals) */
export const guardarDaVista = (gs: Objetivo[], eu: string, vista: Vista) =>
  gs.filter(g => ehGuardar(g) && (!g.private || dono(g, eu)) && (vista === 'eu' ? dono(g, eu) || (!g.private && g.contrib !== 'me') : vista === 'casa' ? !g.private : true));

/* quem pode lançar (goalUsers): só eu, a casa toda ou quem foi escolhido */
export const quemPoe = (g: Objetivo, membros: Membro[]) =>
  g.private || g.contrib === 'me' ? [g.created_by] : g.contrib === 'all' ? membros.map(m => m.user_id) : [g.created_by, ...(g.contributors ?? [])];
export const podeLancar = (g: Objetivo, eu: string, membros: Membro[]) => g.status === 'active' && quemPoe(g, membros).includes(eu);

/* o histórico, do mais novo ao mais velho (goalMoneyLog) */
export function historico(g: Objetivo, lancs: Lancamento[], pagamentos: Pagamento[]): Vez[] {
  const l: Vez[] = lancs.filter(e => e.goal_id === g.id).map(e => ({ id: e.id, uid: e.user_id, v: Number(e.amount), dia: e.on_day, em: e.created_at, conta: false }));
  if (g.bill_id)
    pagamentos
      .filter(p => p.bill_id === g.bill_id && paga(p))
      .forEach(p => {
        const v = Number(p.amount), dia = p.paid_on || p.month.slice(0, 10);
        /* o mesmo pagamento anotado nos dois lugares (IA-064): "Paguei" no objetivo e a conta ligada paga, com o mesmo valor no
           mesmo mês e pela mesma pessoa, é uma vez só (outra pessoa com o mesmo valor é outra contribuição). Fica o da conta, e o "Paguei" repetido fica no histórico (dá para desfazer) mas sai da soma */
        const e = l.find(x => !x.conta && !x.repetida && !!p.paid_by && x.uid === p.paid_by && x.v > 0 && centavos(x.v) === centavos(v) && x.dia.slice(0, 7) === dia.slice(0, 7));
        if (e) e.repetida = true;
        l.push({ id: 'p' + p.id, uid: p.paid_by, v, dia, em: p.paid_on ?? '', conta: true });
      });
  return l.sort((a, b) => b.dia.localeCompare(a.dia) || b.em.localeCompare(a.em));
}

/* quanto já tem, quanto falta e quanto cada um pôs (goalProgress, save e debt) */
export function progresso(g: Objetivo, lancs: Lancamento[], pagamentos: Pagamento[], contas: Conta[]) {
  const log = historico(g, lancs, pagamentos),
    tem = centavos(log.reduce((s, r) => s + (r.repetida ? 0 : r.v), 0)),
    alvo = Number(g.target) || 0;
  const b = g.bill_id ? contas.find(c => c.id === g.bill_id) : null;
  const pagas = b?.installments ? pagamentos.filter(p => p.bill_id === b.id && paga(p)).length : 0;
  const resta = centavos(Math.max(0, alvo - tem));
  const falta =
    resta <= 0
      ? g.kind === 'debt'
        ? 'quitada!'
        : 'batido!'
      : b?.installments && g.kind === 'debt'
        ? `faltam ${Math.max(0, b.installments - pagas)} parcelas`
        : `faltam ${brl(resta)}`;
  const por: Record<string, number> = {};
  log.forEach(r => r.uid && !r.repetida && (por[r.uid] = centavos((por[r.uid] || 0) + r.v)));
  return {
    log,
    tem,
    alvo,
    pct: alvo > 0 ? tem / alvo : 0,
    resta,
    falta,
    por: Object.entries(por)
      .map(([uid, v]) => ({ uid, v }))
      .sort((a, b) => b.v - a.v),
    conta: b ?? null,
  };
}
export type Progresso = ReturnType<typeof progresso>;

const prazoCurto = (d: string, hoje: string) =>
  d.slice(0, 4) === hoje.slice(0, 4) ? `${+d.slice(8)} de ${nomeMes(d.slice(0, 8) + '01')}` : `${nomeMes(d.slice(0, 8) + '01')} de ${d.slice(0, 4)}`;
/* com prazo: se está no ritmo para chegar lá (goalPace). A primeira semana só diz quanto dá por mês */
export function ritmo(g: Objetivo, P: Progresso, hoje: string): { estado: 'bom' | 'atencao' | 'atrasado' | null; frase: string } | null {
  if (!g.due || P.pct >= 1) return null;
  if (g.due < hoje) return { estado: 'atrasado', frase: 'O prazo passou.' };
  const nasceu = String(g.created_at).slice(0, 10),
    total = Math.max(1, diasEntre(nasceu, g.due)),
    foi = Math.min(total, Math.max(0, diasEntre(nasceu, hoje)));
  const meses = Math.max(1, Math.round(diasEntre(hoje, g.due) / 30.4)),
    falta = P.alvo - P.tem,
    ate = prazoCurto(g.due, hoje);
  const porMes = `${brl(centavos(falta / meses))} por mês`;
  if (foi < 7) return { estado: null, frase: `Dá ${porMes} até ${ate}.` };
  const esperado = (P.alvo * foi) / total;
  if (P.tem >= esperado * 1.1) return { estado: 'bom', frase: `Adiantado. Faltam ${brl(centavos(falta))} até ${ate}.` };
  if (P.tem >= esperado * 0.95) return { estado: 'bom', frase: `No ritmo. Dá ${porMes} até ${ate}.` };
  return { estado: 'atencao', frase: `Um pouco atrás. Faltam ${brl(centavos(esperado - P.tem))} para voltar ao ritmo.` };
}

/* o prazo em atalhos (três cabem numa linha no celular): 6 meses e dezembro (o último dia do mês) */
export function prazos(hoje: string): [string, string][] {
  const d = deYmd(hoje),
    fim = (a: number, m: number) => ymd(new Date(a, m + 1, 0));
  const dez = fim(d.getFullYear(), 11) > hoje ? fim(d.getFullYear(), 11) : fim(d.getFullYear() + 1, 11);
  return [
    ['', 'Sem prazo'],
    [fim(d.getFullYear(), d.getMonth() + 5), '6 meses'],
    [dez, 'Dezembro'],
  ];
}

/* guardar todo mês: o valor escrito, ou o alvo dividido pelos meses até o prazo; com prazo de 2 meses ou mais, a conta
   vira parcelada (até 120 vezes), como no PWA */
export function guardarPorMes(alvo: number, porMes: number | null, due: string | null, hoje: string) {
  const meses = due ? Math.max(1, Math.round(diasEntre(hoje, due) / 30.4)) : 0;
  const v = porMes || (meses ? Math.ceil(alvo / meses) : null);
  if (!v || v <= 0) return null;
  const n = meses >= 2 && Math.ceil(alvo / v) <= 120 ? Math.min(120, Math.ceil(alvo / v)) : null;
  return { v, parcelas: n && n >= 2 ? n : null };
}

/* os pagamentos que contam: os do mês que Finanças lê (já com o que a pessoa acabou de pagar) e os mais velhos das contas ligadas */
export const pagamentosQueContam = (recentes: Pagamento[], velhos: Pagamento[]) => {
  const ids = new Set(recentes.map(p => p.id));
  return [...recentes, ...velhos.filter(p => !ids.has(p.id))];
};

/* A dívida no cartão do topo de Finanças (Gus 10/12/2026, EST-27): só com dívida ativa, a mais perto de acabar; com mais de uma, "+N".
   Ligada a uma conta parcelada, conta as parcelas pagas ("6 de 12"); senão, a porcentagem paga. */
export type DividaDoTopo = { id: string; titulo: string; contagem: string; parte: number; detalhe: string };
export function dividaDoTopo(gs: Objetivo[], prog: (g: Objetivo) => Progresso): DividaDoTopo | null {
  const ativas = gs
    .filter(g => g.kind === 'debt' && ehGuardar(g))
    .map(g => ({ g, P: prog(g) }))
    .filter(x => x.P.alvo > 0 && x.P.resta > 0);
  if (!ativas.length) return null;
  ativas.sort((a, b) => b.P.pct - a.P.pct || a.P.resta - b.P.resta || a.g.title.localeCompare(b.g.title));
  const { g, P } = ativas[0];
  const parcelas = P.conta?.installments ?? 0;
  const pagas = parcelas ? Math.min(parcelas, P.log.filter(v => v.conta).length) : 0;
  const mais = ativas.length - 1;
  return {
    id: g.id,
    titulo: g.title,
    contagem: parcelas ? `${pagas} de ${parcelas}` : `${Math.floor(Math.min(1, P.pct) * 100)}%`,
    parte: Math.min(1, P.pct),
    detalhe: `faltam ${brl(P.resta)}${mais ? ` · +${mais} dívida${mais > 1 ? 's' : ''}` : ''}`,
  };
}
