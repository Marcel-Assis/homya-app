/* O resumo da semana (no domingo e na segunda) e do mês (do dia 1 ao 3), sem IA (P2 da avaliação crítica, 12/12/2026) no desenho que o
   Gus aprovou na estratégia comercial (C-06, 11/12/2026): várias telas, cada uma compartilhável, com a Mya da pessoa narrando e a Liga;
   a ideia da Mya para o período seguinte só a pessoa vê. Tudo aqui é regra fixa sobre o que o app já tem no aparelho (conclusões de 120
   dias, pagamentos de 12 meses, as últimas idas ao mercado), então não custa pedido da Mya nem consulta nova.
   O que sai do app (as telas compartilháveis) nunca leva valores em reais nem o que é "só eu". Sem tela e sem rede: __tests__/resumo.test.ts */
import { deYmd, diasEntre, mesChave, nomeMes, somarDias, somarMeses, ymd } from '@/lib/datas';
import { contaNoMes, type Conclusao, type Conta, type Membro, type Pagamento, type Tarefa } from './hoje';
import type { Compra } from './compras';

export type TipoResumo = 'semana' | 'mes';
export type Periodo = { tipo: TipoResumo; de: string; ate: string };

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/* quando o resumo aparece no Hoje: o da semana no domingo e na segunda; o do mês do dia 1 ao 3 (o do mês ganha, se coincidir) */
export function resumoDeHoje(hoje: string): TipoResumo | null {
  const d = deYmd(hoje);
  if (d.getDate() <= 3) return 'mes';
  return d.getDay() === 0 || d.getDay() === 1 ? 'semana' : null;
}

/* o período do resumo: a semana de segunda a domingo (no domingo, a que termina hoje; nos outros dias, a última que fechou) e o mês
   que passou */
export function periodoDoResumo(hoje: string, tipo: TipoResumo): Periodo {
  if (tipo === 'mes') {
    const de = somarMeses(mesChave(deYmd(hoje)), -1);
    return { tipo, de, ate: somarDias(somarMeses(de, 1), -1) };
  }
  const dow = deYmd(hoje).getDay();
  const ate = dow === 0 ? hoje : somarDias(hoje, -dow);
  return { tipo, de: somarDias(ate, -6), ate };
}

/* "7 a 13 de dez" ou "novembro" */
export function rotuloDoPeriodo(p: Periodo): string {
  if (p.tipo === 'mes') return nomeMes(p.de);
  const a = deYmd(p.de), b = deYmd(p.ate);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} a ${b.getDate()} de ${MES_CURTO[b.getMonth()]}`
    : `${a.getDate()} de ${MES_CURTO[a.getMonth()]} a ${b.getDate()} de ${MES_CURTO[b.getMonth()]}`;
}
/* a chave que guarda "já vi este resumo" no aparelho */
export const chaveDoResumo = (p: Periodo) => `${p.tipo}-${p.de}`;

const dentro = (dia: string, p: Periodo) => dia >= p.de && dia <= p.ate;
const diaDe = (s: string | null | undefined) => (s ? ymd(new Date(s)) : '');

export type EmDia = { pct: number | null; feitas: number; noPrazo: number; atrasadas: number; destaque: string | null };
export type Pessoa = { id: string; nome: string; n: number };
export type QuemFez = { total: number; pessoas: Pessoa[]; frase: string; maisFeita: { titulo: string; n: number } | null };
export type ContasDoPeriodo = { total: number; noPrazo: number; pagas: number; frase: string };
export type Mercado = { idas: number; itens: number; frase: string | null };
export type LigaDoResumo = { nome: string; pos: number | null; faltam: number | null; frase: string } | null;
export type Ideia = { texto: string; acao: { tipo: 'mudarDia'; tarefa: string; para: string } | { tipo: 'conta'; conta: string } | { tipo: 'revezar'; tarefa: string } | null };

export type DadosDoResumo = {
  tarefas: Tarefa[];
  conclusoes: Conclusao[];
  contas: Conta[];
  pagamentos: Pagamento[];
  idas: Compra[];
  membros: Membro[];
};

/* 1) a semana em dia: das tarefas da casa do período, quantas foram feitas no prazo, contando as que ficaram para trás */
export function emDiaNoPeriodo(d: DadosDoResumo, p: Periodo, hoje: string): EmDia {
  const feitas = d.conclusoes.filter(c => !c.private && dentro(diaDe(c.completed_at), p));
  const noPrazo = feitas.filter(c => c.on_time !== false).length;
  const atrasadas = d.tarefas.filter(t => t.status === 'open' && !t.private && dentro(t.due_date, p) && t.due_date < hoje).length;
  const base = feitas.length + atrasadas;
  const pct = base ? Math.round((noPrazo / base) * 100) : null;
  // o destaque: a tarefa que se repete e foi feita sempre no prazo, a mais feita ("Lixo nunca esquecido")
  const rep = new Set(d.tarefas.filter(t => (t.recurrence_days ?? 0) > 0).map(t => t.id));
  const por = new Map<string, { titulo: string; n: number; atraso: boolean }>();
  for (const c of feitas) {
    if (!c.task_id || !rep.has(c.task_id)) continue;
    const x = por.get(c.task_id) ?? { titulo: c.title, n: 0, atraso: false };
    x.n++;
    x.atraso ||= c.on_time === false;
    por.set(c.task_id, x);
  }
  const fiel = [...por.values()].filter(x => x.n >= 2 && !x.atraso && !d.tarefas.some(t => t.status === 'open' && t.title === x.titulo && dentro(t.due_date, p) && t.due_date < hoje)).sort((a, b) => b.n - a.n)[0];
  const destaque = fiel ? `${fiel.titulo} nunca esquecido.` : pct === 100 ? 'Nada ficou para trás.' : null;
  return { pct, feitas: feitas.length, noPrazo, atrasadas, destaque };
}

/* 2) quem fez o quê: as tarefas da casa feitas por pessoa (o "só eu" fica de fora) e a mais feita */
export function quemFezNoPeriodo(d: DadosDoResumo, p: Periodo): QuemFez {
  const feitas = d.conclusoes.filter(c => !c.private && dentro(diaDe(c.completed_at), p));
  const nomes = new Map(d.membros.map(m => [m.user_id, m.display_name || 'Alguém']));
  const conta = new Map<string, number>();
  for (const c of feitas) if (nomes.has(c.user_id)) conta.set(c.user_id, (conta.get(c.user_id) ?? 0) + 1);
  const pessoas = d.membros.map(m => ({ id: m.user_id, nome: nomes.get(m.user_id)!, n: conta.get(m.user_id) ?? 0 })).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome));
  const total = pessoas.reduce((s, x) => s + x.n, 0);
  const tit = new Map<string, number>();
  for (const c of feitas) tit.set(c.title, (tit.get(c.title) ?? 0) + 1);
  const [mt, mn] = [...tit.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [null, 0];
  const plural = total === 1 ? 'tarefa' : 'tarefas';
  let frase: string;
  if (!total) frase = 'Nenhuma tarefa da casa marcada.';
  else if (pessoas.length < 2) frase = `${total} ${plural} feitas.`.replace('1 tarefa feitas', '1 tarefa feita');
  else {
    const ativos = pessoas.filter(x => x.n > 0);
    const dif = pessoas[0].n - pessoas[pessoas.length - 1].n;
    frase = ativos.length >= 2 && dif <= Math.max(1, Math.round(total * 0.2)) ? `${total} ${plural}, quase meio a meio.` : `${total} ${plural}. ${pessoas[0].nome} puxou a fila.`;
  }
  return { total, pessoas, frase, maisFeita: mt && mn >= 2 ? { titulo: mt, n: mn } : null };
}

/* 3) as contas da casa que venceram no período: quantas foram pagas até o vencimento */
export function contasNoPeriodo(d: DadosDoResumo, p: Periodo): ContasDoPeriodo {
  const meses = new Set([mesChave(deYmd(p.de)), mesChave(deYmd(p.ate))]);
  let total = 0, noPrazo = 0, pagas = 0;
  for (const k of meses) {
    const ult = deYmd(somarDias(somarMeses(k, 1), -1)).getDate();
    for (const c of d.contas) {
      if (c.private || !contaNoMes(c, k, d.pagamentos)) continue;
      const vence = `${k.slice(0, 8)}${String(Math.min(c.due_day || 1, ult)).padStart(2, '0')}`;
      if (!dentro(vence, p)) continue;
      const pg = d.pagamentos.find(x => x.bill_id === c.id && String(x.month).slice(0, 10) === k);
      if (pg?.left_unpaid) continue;
      total++;
      if (pg?.paid) {
        pagas++;
        if (!pg.paid_on || String(pg.paid_on).slice(0, 10) <= vence) noPrazo++;
      }
    }
  }
  const frase = !total ? 'Nenhuma conta venceu.' : noPrazo === total ? `${total === 1 ? 'conta paga' : 'contas pagas'} no prazo.` : `${total === 1 ? 'conta paga' : 'contas pagas'} no prazo. ${total - pagas ? `${total - pagas} ainda em aberto.` : ''}`.trim();
  return { total, noPrazo, pagas, frase };
}

/* 3b) o mercado: quantas idas e quantos itens (sem reais: é o que sai do app) */
export function mercadoNoPeriodo(d: DadosDoResumo, p: Periodo): Mercado {
  const idas = d.idas.filter(x => !x.private && dentro(String(x.purchased_on).slice(0, 10), p));
  const itens = idas.reduce((s, x) => s + (x.item_count || 0), 0);
  const frase = !idas.length ? null : idas.length === 1 ? `1 ida ao mercado${itens ? `, ${itens} ${itens === 1 ? 'item' : 'itens'}` : ''}.` : `${idas.length} idas ao mercado${itens ? `, ${itens} itens` : ''}.`;
  return { idas: idas.length, itens, frase };
}

/* 4) a Liga: o lugar no grupo e quanto falta para passar a casa de cima (os pontos são do mês, como na página da Liga) */
export function ligaNoResumo(o: { nome: string; rows: { pos: number; pts: number; me: boolean; name: string }[]; publica: boolean } | null): LigaDoResumo {
  if (!o) return null;
  const eu = o.publica ? o.rows.find(r => r.me) : null;
  if (!eu || eu.pts <= 0 || o.rows.length < 2) return { nome: o.nome, pos: null, faltam: null, frase: 'Marquem tarefas para subir no grupo.' };
  const cima = o.rows.filter(r => r.pos < eu.pos).sort((a, b) => b.pos - a.pos)[0];
  const faltam = cima ? Math.max(1, cima.pts - eu.pts + 1) : null;
  return { nome: o.nome, pos: eu.pos, faltam, frase: cima ? `Faltam ${faltam} pts para o ${cima.pos}º.` : 'Vocês estão em 1º no grupo.' };
}

/* 5) a ideia da Mya para o próximo período, por regra (só a pessoa vê): a tarefa que mais atrasou no mesmo dia da semana; a conta
   sem dono; a tarefa feita sempre pela mesma pessoa, para revezar. Sem nada disso, nenhuma ideia */
export function ideiaDoResumo(d: DadosDoResumo, p: Periodo, hoje: string): Ideia | null {
  // a) a tarefa semanal (repete a cada 7, 14… dias, então cai sempre no mesmo dia da semana) que atrasou 2 vezes ou mais
  const semanal = (t: Tarefa | undefined): t is Tarefa => !!t && !t.private && (t.recurrence_days ?? 0) > 0 && (t.recurrence_days ?? 0) % 7 === 0;
  const atrasos = new Map<string, number>();
  for (const c of d.conclusoes) {
    if (c.private || c.on_time !== false || !c.task_id || !dentro(diaDe(c.completed_at), p)) continue;
    const t = d.tarefas.find(x => x.id === c.task_id);
    if (semanal(t)) atrasos.set(`${t.id}|${deYmd(t.due_date).getDay()}`, (atrasos.get(`${t.id}|${deYmd(t.due_date).getDay()}`) ?? 0) + 1);
  }
  for (const t of d.tarefas) {
    if (t.status !== 'open' || !semanal(t) || !dentro(t.due_date, p) || t.due_date >= hoje) continue;
    const k = `${t.id}|${deYmd(t.due_date).getDay()}`;
    atrasos.set(k, (atrasos.get(k) ?? 0) + 1);
  }
  const [pior, n] = [...atrasos.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  if (pior && n >= 2) {
    const [id, dow] = pior.split('|');
    const t = d.tarefas.find(x => x.id === id)!;
    // aplicar: a próxima vez passa para o dia seguinte da semana (e as seguintes vão junto, porque a tarefa repete dali)
    let para = hoje;
    while (deYmd(para).getDay() !== (Number(dow) + 1) % 7) para = somarDias(para, 1);
    const dia = DIAS[Number(dow)], depois = DIAS[(Number(dow) + 1) % 7];
    return {
      texto: `${t.title} atrasou ${n} vezes ${p.tipo === 'semana' ? 'nesta semana' : 'no mês'}, sempre ${dow === '0' || dow === '6' ? 'no' : 'na'} ${dia}. Que tal passar para ${depois === 'domingo' || depois === 'sábado' ? 'o' : 'a'} ${depois}?`,
      acao: t.status === 'open' ? { tipo: 'mudarDia', tarefa: t.id, para } : null,
    };
  }
  // b) a conta da casa sem dono (com duas pessoas ou mais)
  if (d.membros.length >= 2) {
    const sem = d.contas.find(c => !c.private && c.active && !c.assigned_to && contaNoMes(c, mesChave(deYmd(hoje)), d.pagamentos));
    if (sem) return { texto: `A conta ${sem.title} não tem dono. Que tal escolher quem paga?`, acao: { tipo: 'conta', conta: sem.id } };
  }
  // c) a tarefa que se repete e foi feita sempre pela mesma pessoa (3 vezes ou mais)
  if (d.membros.length >= 2) {
    const por = new Map<string, { n: number; quem: Set<string>; titulo: string }>();
    for (const c of d.conclusoes) {
      if (c.private || !c.task_id || !dentro(diaDe(c.completed_at), p)) continue;
      const x = por.get(c.task_id) ?? { n: 0, quem: new Set<string>(), titulo: c.title };
      x.n++;
      x.quem.add(c.user_id);
      por.set(c.task_id, x);
    }
    const so = [...por.entries()].filter(([id, x]) => x.n >= 3 && x.quem.size === 1 && d.tarefas.some(t => t.id === id && t.status === 'open')).sort((a, b) => b[1].n - a[1].n)[0];
    if (so) {
      const nome = d.membros.find(m => m.user_id === [...so[1].quem][0])?.display_name || 'a mesma pessoa';
      return { texto: `${so[1].titulo} ficou sempre com ${nome}. Que tal revezar?`, acao: { tipo: 'revezar', tarefa: so[0] } };
    }
  }
  return null;
}

export type Resumo = {
  periodo: Periodo;
  rotulo: string;
  emDia: EmDia;
  quem: QuemFez;
  contas: ContasDoPeriodo;
  mercado: Mercado;
  ideia: Ideia | null;
  vazio: boolean;
};
export function montarResumo(d: DadosDoResumo, p: Periodo, hoje: string): Resumo {
  const emDia = emDiaNoPeriodo(d, p, hoje), quem = quemFezNoPeriodo(d, p), contas = contasNoPeriodo(d, p), mercado = mercadoNoPeriodo(d, p);
  return { periodo: p, rotulo: rotuloDoPeriodo(p), emDia, quem, contas, mercado, ideia: ideiaDoResumo(d, p, hoje), vazio: !emDia.feitas && !emDia.atrasadas && !contas.total && !mercado.idas };
}

/* a fala da Mya no alto da primeira tela */
export function falaDaMya(nome: string, p: Periodo, sozinho: boolean) {
  const qual = p.tipo === 'semana' ? 'a semana' : `o mês de ${nomeMes(p.de)}`;
  return `Oi, ${nome}! Eu sou a Mya e separei ${qual} ${sozinho ? 'para você' : 'de vocês'}.`;
}

/* o texto que vai junto com a imagem (ou sozinho, onde não dá para mandar a imagem) */
export function textoParaCompartilhar(r: Resumo, tela: 'em-dia' | 'quem' | 'contas' | 'liga', liga: LigaDoResumo): string {
  const quando = r.periodo.tipo === 'semana' ? `Semana de ${r.rotulo}` : `Mês de ${r.rotulo}`;
  const linha =
    tela === 'em-dia' ? (r.emDia.pct != null ? `${r.emDia.pct}% em dia.${r.emDia.destaque ? ` ${r.emDia.destaque}` : ''}` : 'Uma casa em ordem.')
    : tela === 'quem' ? r.quem.frase
    : tela === 'contas' ? (r.contas.total ? `${r.contas.noPrazo} de ${r.contas.total} ${r.contas.frase}` : r.mercado.frase ?? 'Contas em dia.')
    : liga ? `Liga ${liga.nome}${liga.pos ? ` · ${liga.pos}º do grupo` : ''}.` : '';
  return `${quando} no Homya: ${linha} homya.app`;
}

export const diasDoPeriodo = (p: Periodo) => diasEntre(p.de, p.ate) + 1;
