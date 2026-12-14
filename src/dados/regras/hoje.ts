/* O que entra no Hoje, sem tela e sem rede (testado em __tests__/hoje.test.ts). As mesmas regras do PWA (hojeRows em js/home.js):
   só o que é seu (com você, só seu ou de qualquer pessoa da casa); primeiro o que venceu, depois o que tem hora, em ordem,
   e por fim o que é para hoje sem hora. A conta que outra pessoa paga fica em Finanças, não no seu Hoje. */
import { deYmd, diaLocal, diasNoMes, hora, mesChave, minutosDe, somarDias, somarMeses, ymd } from '@/lib/datas';
import type { ItemCarro } from './carro';
import type { Habito } from './habitos/base';
import type { Etapa } from './projetos';
import type { ParteConta, Revisao } from './dinheiro';
import { ehDividida, partesDaConta } from './partes';

export type Tarefa = {
  id: string;
  household_id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  status: string;
  assigned_to: string | null;
  private: boolean | null;
  recurrence_days: number | null;
  completed_by?: string | null;
  completed_at?: string | null;
  created_by?: string | null;
  created_at?: string | null;
  points?: number | null;
  opts?: Record<string, unknown> | null;
  subtasks?: Passo[] | null;
  repeat_until?: string | null;
};
/* um passo dentro da tarefa (subtasks do PWA): t = o texto; u = quem faz; c = o cômodo; k = a ligação com uma compra ou conta */
export type Passo = { id: string; t: string; done: boolean; u?: string; c?: string; [k: string]: unknown };
/* points, on_time e private: o que a Casa soma na semana (os pontos válidos) */
export type Conclusao = {
  id: string;
  task_id: string | null;
  title: string;
  user_id: string;
  completed_at: string;
  logged_by?: string | null;
  points?: number | null;
  on_time?: boolean | null;
  private?: boolean | null;
  minutes?: number | null;
  /* os pontos que esperam o ok de um responsável (dependente sem "Ganhar pontos sem o ok"); points fica 0 até lá */
  held?: number | null;
};
/* concluir por outra pessoa (ou a dois), num dia que já passou, com o tempo que levou (o cid é o id da conclusão no aparelho) */
export type ComoConcluir = { por?: string[]; dia?: string; minutos?: number; cid?: string; junto?: string[] };
export type Conta = {
  id: string;
  title: string;
  amount: number | null;
  due_day: number;
  recurring: boolean;
  month: string | null;
  active: boolean;
  variable: boolean | null;
  private: boolean | null;
  /* o bolso criado pela pessoa (Empresa, Viagem…), só no "só eu" (v172) */
  pocket?: string | null;
  installments: number | null;
  start_month: string | null;
  assigned_to: string | null;
  currency: string | null;
  split: { mode?: string; parts?: unknown[] } | null;
  yearly: boolean | null;
  created_at: string | null;
  created_by?: string | null;
  /* o pedido para outra pessoa ver (money_review) */
  review?: Revisao | null;
  /* o tipo (Energia, Cartão, Guardar…) e os valores antigos do valor fixo: usados em Finanças */
  category?: string | null;
  /* a parte do Plano só desta conta (Essencial, Desejos, Guardar); sem ela, a do tipo */
  plan_group?: string | null;
  amount_hist?: { to: string; v: number }[] | null;
  /* a chave Pix ou a linha do boleto (um toque copia na hora de pagar) e quem mais recebe o lembrete do vencimento */
  pay_code?: string | null;
  remind_also?: string[] | null;
  /* o dia em que a fatura do cartão fecha (v215, IA-021); sem ele, 7 dias antes do vencimento */
  close_day?: number | null;
};
/* left_unpaid (v176): a pessoa deixou o mês sem pagar ("Deixar em outubro"): a conta fica no mês dela, sem seguir como atrasada */
export type Pagamento = { id: string; bill_id: string; month: string; amount: number; paid: boolean | null; paid_by: string | null; paid_on: string | null; left_unpaid?: boolean | null };
export type Compromisso = {
  id: string;
  title: string;
  on_day: string;
  at_time: string | null;
  end_day: string | null;
  private: boolean | null;
  created_by: string;
  yearly: boolean | null;
};
export type Membro = {
  user_id: string;
  display_name: string;
  avatar: string | null;
  role?: string | null;
  perms?: Record<string, boolean> | null;
  pix?: string | null;
  title?: string | null;
  border?: number | null;
  steps_stage?: number | null;
  photo?: string | null;
};

export type Dados = { tarefas: Tarefa[]; conclusoes: Conclusao[]; contas: Conta[]; pagamentos: Pagamento[]; compromissos: Compromisso[]; membros: Membro[]; partes?: ParteConta[] };

/* uma linha do Hoje: o que é, o detalhe (no máximo duas partes) e o estado da cor do detalhe */
export type ItemHoje =
  | { tipo: 'tarefa'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: string | null; t: Tarefa }
  /* a tarefa com tarefas dentro (blockRowHtml do PWA): a mãe no horário dela, as de dentro de hoje abertas e as já feitas
     hoje por qualquer pessoa da casa, riscadas, para todo mundo ver o que já foi */
  | { tipo: 'bloco'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: string | null; t: Tarefa; dentro: Tarefa[]; feitas: Conclusao[] }
  | { tipo: 'conta'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: null; c: Conta; mes: string; valor: number | null; est?: boolean; moeda?: string | null; simples: boolean; guardar?: boolean; meses?: number }
  | { tipo: 'compromisso'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: string | null; e: Compromisso }
  /* o gasto do carro vencido ou de hoje (troca de óleo, revisão) e o hábito que pede algo hoje: montados em hoje-mais.ts */
  | { tipo: 'carro'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: null; it: ItemCarro; valor: number | null }
  | { tipo: 'habito'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: null; g: Habito }
  /* a etapa de projeto com prazo até hoje, sua ou sem quem faz (Gus, 25/10): o círculo marca a etapa, o toque abre o projeto */
  | { tipo: 'etapa'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: null; g: Habito; x: Etapa }
  /* a refeição da dieta com horário (agDiet do PWA): o círculo marca que comeu */
  | { tipo: 'refeicao'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: string; g: Habito; m: string }
  /* a sessão de filme da casa marcada para hoje (no PWA, uma linha de Para hoje): abre o filme, onde se diz se vai */
  | { tipo: 'filme'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: string; ref: string }
  /* o que você já fez hoje (Gus 16/11: "o usuário não consegue ver o que foi feito durante o dia?"): riscado, na hora dele na
     linha do tempo (a tarefa e o remédio com hora) ou no fim de "A qualquer hora" (sem hora, o hábito marcado); montado em
     feitosDoHoje (linhaDoTempo.ts). c = a conclusão (desmarcar); g = o hábito (abre a página dele) */
  | { tipo: 'feito'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: string | null; c?: Conclusao; g?: Habito }
  /* as contas atrasadas de meses anteriores numa linha só (hojeOldBillsRow do PWA): abre Finanças, onde cada uma tem o círculo */
  | { tipo: 'atrasadas'; id: string; titulo: string; detalhe: string[]; estado: Estado; hora: null; valor: number; est: boolean; n: number };
export type Estado = 'atrasado' | 'hoje' | 'normal';

/* limpeza por frequência (isFreq do PWA): repete e pede atenção aos poucos, então não "atrasa" */
export const ehFreq = (t: Pick<Tarefa, 'recurrence_days' | 'opts'>) => !!t.recurrence_days && !!(t.opts as { f?: unknown } | null)?.f;
/* venceu (isLate do PWA, a mesma regra no Hoje, em Tarefas, na Agenda e no sino): aberta, antes de hoje e sem ser por frequência.
   A mãe com tarefas dentro não atrasa sozinha (agrupar, em tarefas.ts) */
export const venceu = (t: Pick<Tarefa, 'status' | 'due_date' | 'recurrence_days' | 'opts'>, hoje: string) => t.status === 'open' && t.due_date < hoje && !ehFreq(t);
/* o texto de quando venceu, igual em todo lugar: "venceu ontem" ou "venceu 12/10" */
/* a mesma palavra em todo lugar para o que passou do dia (DEC-M-180, Gus 14/12/2026): "atrasada desde ontem", no Hoje, na Casa,
   nas Tarefas e nas contas, no lugar de "venceu ontem" num lugar e "atrasada" no outro */
export const textoVenceu = (dia: string, hoje: string) => (dia.slice(0, 10) === somarDias(hoje, -1) ? 'atrasada desde ontem' : `atrasada desde ${dia.slice(8, 10)}/${dia.slice(5, 7)}`);

/* forMe do PWA (js/core.js): com você, sem ninguém, ou com alguém que já não mora na casa */
export const ehMinha = (t: { assigned_to: string | null }, eu: string, membros: Membro[]) =>
  !t.assigned_to || t.assigned_to === eu || !membros.some(m => m.user_id === t.assigned_to);

const paga = (p?: Pagamento) => !!p && p.paid !== false;
/* o mês que a pessoa deixou sem pagar: não segue como atrasada (Finanças, Hoje, widgets) */
export const deixada = (p?: Pagamento) => !!p && p.paid === false && !!p.left_unpaid;
/* até quantos meses para trás a atrasada acompanha (Gus 04/11: até ser paga ou deixada no mês dela) */
export const MESES_ATRASADA = 12;
const pagamentoDe = (c: Conta, k: string, ps: Pagamento[]) => ps.find(p => p.bill_id === c.id && String(p.month).slice(0, 10) === k);
export const vencimento = (c: Conta, k: string) => `${k.slice(0, 8)}${String(Math.min(c.due_day, diasNoMes(k))).padStart(2, '0')}`;
const parcela = (c: Conta, k: string) => {
  const ini = c.start_month ? String(c.start_month).slice(0, 10) : mesChave(new Date(c.created_at ?? Date.now()));
  const a = deYmd(ini),
    b = deYmd(k);
  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1;
};
/* billApplies do PWA (js/bills.js): a conta vale neste mês? */
/* o mês em que a conta começa, do jeito que contaNoMes lê: a "uma vez" pelo mês dela; as outras pelo start_month ou, sem ele
   (contas antigas), pelo mês em que foi criada. A janela de editar parte daqui: salvar sem mexer em "Desde quando" não pode
   mudar o mês da conta (Gus 10/12/2026: mudou o valor do aluguel e a conta sumiu do mês) */
export function inicioDaConta(c: Pick<Conta, 'recurring' | 'month' | 'start_month' | 'created_at'>) {
  if (c.recurring === false) return String(c.month ?? c.start_month ?? mesChave(new Date(c.created_at ?? Date.now()))).slice(0, 10);
  return String(c.start_month ?? mesChave(new Date(c.created_at ?? Date.now()))).slice(0, 10);
}
export function contaNoMes(c: Conta, k: string, ps: Pagamento[]) {
  const temPg = !!pagamentoDe(c, k, ps);
  if (!c.recurring) return String(c.month ?? '').slice(0, 10) === k && (c.active !== false || temPg);
  if (c.installments) {
    const n = parcela(c, k);
    return n >= 1 && n <= c.installments && (c.active || temPg);
  }
  const ini = c.start_month ? String(c.start_month).slice(0, 10) : mesChave(new Date(c.created_at ?? Date.now()));
  if (c.yearly && k.slice(5, 7) !== ini.slice(5, 7)) return false;
  return k >= ini && (c.active || temPg);
}
/* pagar num toque só quando o valor é certo (fixo, em reais, sem divisão); o resto abre a janela de pagar (fase de Finanças) */
const ehSimples = (c: Conta) => !c.variable && c.amount != null && !c.currency && !(c.split && Array.isArray(c.split.parts) && c.split.parts.length > 1);

/* as contas que vencem até hoje e não foram pagas: as deste mês e as dos 12 meses antes (só nos meses em que a casa já marcava contas),
   menos as que a pessoa deixou no mês dela */
function contasDoDia(d: Dados, eu: string, hoje: string) {
  const agora = mesChave(deYmd(hoje));
  const meses = Array.from({ length: MESES_ATRASADA }, (_, i) => somarMeses(agora, i - MESES_ATRASADA)).filter(k => d.pagamentos.some(p => String(p.month).slice(0, 10) === k));
  const out: Extract<ItemHoje, { tipo: 'conta' }>[] = [];
  for (const k of [...meses, agora])
    for (const c of d.contas) {
      if (c.private && c.created_by && c.created_by !== eu) continue;
      if (!contaNoMes(c, k, d.pagamentos)) continue;
      const pg = pagamentoDe(c, k, d.pagamentos),
        venc = vencimento(c, k);
      if (paga(pg) || deixada(pg) || venc > hoje) continue;
      if (k !== agora && c.created_at && venc < diaLocal(c.created_at)) continue; // venceu antes de existir no Homya
      if (c.assigned_to && c.assigned_to !== eu && !c.private && d.membros.some(m => m.user_id === c.assigned_to)) continue; // outra pessoa paga
      const atrasada = venc < hoje;
      /* a que varia (luz, água): o valor de costume, senão o do mês anterior, como estimativa, como em Finanças (o "~" na frente) */
      const ant = !pg && c.variable ? pagamentoDe(c, somarMeses(k, c.yearly ? -12 : -1), d.pagamentos) : null;
      const total = pg ? Number(pg.amount) : c.amount != null ? Number(c.amount) : ant ? Number(ant.amount) : null;
      /* a dividida mostra a sua parte (o que falta dela); a sua parte já paga sai do seu Hoje (hojeBills do PWA) */
      const sr = ehDividida(c) && d.membros.length > 1 && total != null && !c.currency ? partesDaConta(c, k, total, { partes: d.partes ?? [], membros: d.membros, cotacao: null }) : null;
      const minha = sr?.linhas.find(r => r.u === eu);
      if (minha?.falta != null && minha.falta <= 0.004) continue;
      const valor = minha?.falta != null ? minha.falta : total;
      out.push({
        tipo: 'conta',
        id: `${c.id}:${k}`,
        /* a conta que o objetivo cria ("Guardar: Viagem") aparece pelo nome do objetivo, com o cofrinho e "guardar" no detalhe
           (curadoria 01/11: "Guardar:" é nome interno) */
        titulo: guardarDe(c.title) ?? c.title,
        guardar: guardarDe(c.title) != null,
        c,
        mes: k,
        valor,
        est: !!ant && minha?.falta == null,
        /* a conta em dólar ou euro mostra o valor na moeda dela (o pagamento já anotado fica em real) */
        moeda: !pg && c.currency && c.currency !== 'BRL' ? c.currency : null,
        simples: ehSimples(c) && !pg,
        hora: null,
        estado: atrasada ? 'atrasado' : 'hoje',
        detalhe: [atrasada ? textoVenceu(venc, hoje) : 'vence hoje', minha?.falta != null ? 'sua parte' : guardarDe(c.title) != null ? 'guardar' : ''].filter(Boolean),
      });
    }
  out.sort((a, b) => vencimento(a.c, a.mes).localeCompare(vencimento(b.c, b.mes)));
  /* a mesma conta atrasada em mais de um mês vira uma linha só, "2 meses atrasados", com a soma; o círculo paga o mês mais
     antigo e o toque abre a conta, com os meses (curadoria 01/11: "Academia" aparecia duas vezes) */
  const juntas: typeof out = [];
  for (const x of out) {
    const ja = juntas.find(y => y.c.id === x.c.id && y.estado === 'atrasado' && x.estado === 'atrasado');
    if (!ja) {
      juntas.push(x);
      continue;
    }
    const n = (ja.meses ?? 1) + 1;
    ja.meses = n;
    ja.valor = ja.valor != null && x.valor != null && !ja.moeda && !x.moeda ? Math.round((ja.valor + x.valor) * 100) / 100 : ja.valor;
    ja.est = ja.est || x.est;
    ja.simples = false;
    ja.detalhe = [`${n} meses atrasados`, ...ja.detalhe.filter(t => t === 'sua parte' || t === 'guardar')];
  }
  return juntas;
}

/* "Guardar: Viagem para o Nordeste" → "Viagem para o Nordeste" (a conta que o objetivo de juntar dinheiro cria) */
export const guardarDe = (t: string) => (/^Guardar:\s*/i.test(t) ? t.replace(/^Guardar:\s*/i, '') || null : null);

/* o compromisso cai hoje? (de um dia, de vários dias, ou que se repete todo ano) */
export function compromissoHoje(e: Compromisso, hoje: string) {
  if (e.yearly) return e.on_day.slice(5, 10) === hoje.slice(5, 10) && e.on_day.slice(0, 10) <= hoje;
  const fim = (e.end_day ?? e.on_day).slice(0, 10);
  return e.on_day.slice(0, 10) <= hoje && hoje <= fim;
}

/* tarefa com tarefas dentro (js/dentro.js do PWA): a mãe tem opts.b e cada de dentro guarda o id dela em opts.in */
const optsDe = (t?: { opts?: Record<string, unknown> | null } | null) => (t?.opts && typeof t.opts === 'object' ? t.opts : {}) as { b?: unknown; in?: unknown };
/* as mães abertas com alguma de dentro aberta (isBlock do PWA): não aparecem sozinhas, só como o bloco das de dentro */
export function maesComDentro(ts: Tarefa[]) {
  const maes = new Set(ts.filter(t => t.status === 'open' && optsDe(t).b).map(t => t.id));
  return new Set(ts.filter(t => t.status === 'open' && !optsDe(t).b && maes.has(optsDe(t).in as string)).map(t => optsDe(t).in as string));
}
/* as mães de hoje (agItems e blockDone do PWA): a mãe aberta com alguma de dentro aberta. No bloco entram as de dentro de hoje
   que são suas e as feitas hoje por qualquer pessoa (a só sua de outra pessoa, não), uma por tarefa; a de dentro que venceu fica
   solta, com as atrasadas. A mãe não aparece sozinha: cai no horário dela, e sem nada hoje não entra */
export function blocosDoHoje(d: Pick<Dados, 'tarefas' | 'conclusoes' | 'membros'>, eu: string, hoje: string) {
  const maes = new Map(d.tarefas.filter(t => t.status === 'open' && optsDe(t).b).map(t => [t.id, t]));
  const dentroDe = (t?: Tarefa) => {
    const m = optsDe(t).in;
    return typeof m === 'string' && !optsDe(t).b ? maes.get(m) : undefined;
  };
  const comDentro = maesComDentro(d.tarefas);
  const blocos: { mae: Tarefa; dentro: Tarefa[]; feitas: Conclusao[] }[] = [];
  for (const id of comDentro) {
    const mae = maes.get(id)!;
    if (mae.private && mae.created_by && mae.created_by !== eu) continue;
    const dentro = d.tarefas.filter(t => t.status === 'open' && dentroDe(t) === mae && t.due_date === hoje && ehMinha(t, eu, d.membros));
    const vistas = new Set<string>();
    const feitas = d.conclusoes
      .filter(c => diaLocal(c.completed_at) === hoje && !(c.private && c.user_id !== eu) && !!c.task_id && dentroDe(d.tarefas.find(t => t.id === c.task_id)) === mae)
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at))
      .filter(c => !vistas.has(c.task_id!) && !!vistas.add(c.task_id!));
    if (dentro.length || feitas.length) blocos.push({ mae, dentro, feitas });
  }
  /* as mães e as de dentro que já estão no bloco saem das linhas soltas */
  const fora = new Set<string>([...comDentro, ...blocos.flatMap(b => b.dentro.map(t => t.id))]);
  return { blocos, fora };
}

/* concluir a última de dentro aberta (blockCloseIfLast do PWA): a mãe se encerra junto, sem pontos. Só quando nenhuma de dentro
   repete (a que repete volta aberta na próxima data) e a mãe também não repete. junto: as de dentro concluídas no mesmo toque */
export function maeQueFecha(t: Tarefa, tarefas: Tarefa[], junto: string[] = []) {
  const id = optsDe(t).in;
  const mae = typeof id === 'string' ? tarefas.find(x => x.id === id && x.status === 'open' && optsDe(x).b) : undefined;
  if (!mae || mae.recurrence_days || t.recurrence_days) return null;
  const outras = tarefas.filter(x => x.id !== t.id && optsDe(x).in === mae.id);
  return outras.some(x => x.recurrence_days || (x.status === 'open' && !junto.includes(x.id))) ? null : mae;
}

/* os passos que o Hoje e Tarefas mostram abaixo da tarefa (Gus, 02/11): os seus e os de ninguém. O passo com quem faz (o dia da
   faxina, o "Quem faz" do passo numa casa com mais gente) só aparece para quem faz; o cômodo (r) também entra, e o último marcado
   conclui a tarefa, como na janela */
export function passosNoHoje(t: Pick<Tarefa, 'subtasks'>, eu?: string | null): Passo[] {
  return (t.subtasks ?? []).filter(x => x && typeof x.t === 'string' && x.t.trim() && (!x.u || x.u === eu));
}

export type Hoje = { itens: ItemHoje[]; agora: ItemHoje | null; feitas: Conclusao[]; nAtrasadas: number };

/* agoraMin: os minutos do dia agora (para escolher o que vem "Agora": o que venceu, senão o próximo com hora, senão o primeiro).
   mais: o carro e os hábitos de hoje (hoje-mais.ts); o carro vencido entra com o que venceu, o de hoje e os hábitos no fim,
   como em hojeRows do PWA. O "Agora" é sempre uma tarefa, conta ou compromisso: o carro e o hábito têm o toque deles na linha. */
export function montarHoje(d: Dados, eu: string, hoje: string, agoraMin: number, mais: { carro?: ItemHoje[]; habitos?: ItemHoje[]; filmes?: ItemHoje[]; refeicoes?: ItemHoje[]; etapas?: ItemHoje[] } = {}): Hoje {
  const { blocos, fora } = blocosDoHoje(d, eu, hoje);
  const abertas = d.tarefas.filter(t => t.status === 'open' && t.due_date <= hoje && ehMinha(t, eu, d.membros) && !fora.has(t.id));
  /* dentro de cada grupo, o que está com você vem antes do que é de qualquer pessoa (mineFirst do PWA) */
  const minhaAntes = (a: Tarefa, b: Tarefa) => +(b.assigned_to === eu) - +(a.assigned_to === eu);
  const atrasadas = abertas.filter(t => venceu(t, hoje)).sort((a, b) => a.due_date.localeCompare(b.due_date)).sort(minhaAntes);
  const doDia = abertas.filter(t => !atrasadas.includes(t)).sort(minhaAntes);
  const linhaT = (t: Tarefa): ItemHoje => {
    const late = venceu(t, hoje);
    const det = [late ? textoVenceu(t.due_date, hoje) : t.due_time ? hora(t.due_time.slice(0, 5)) : ''];
    const ps = passosNoHoje(t, eu);
    /* os passos da tarefa (Gus, 02/11): ficam logo abaixo dela no Hoje, cada um com o círculo; no detalhe, quantos já foram */
    if (ps.length) det.push(`${ps.filter(x => x.done).length} de ${ps.length} ${ps.length === 1 ? 'passo' : 'passos'}`);
    else if (t.private) det.push('só eu');
    return { tipo: 'tarefa', id: t.id, titulo: t.title, t, hora: t.due_time ? t.due_time.slice(0, 5) : null, estado: late ? 'atrasado' : 'normal', detalhe: det.filter(Boolean) };
  };
  const contas = contasDoDia(d, eu, hoje);
  const comps: ItemHoje[] = d.compromissos
    .filter(e => compromissoHoje(e, hoje) && (!e.private || e.created_by === eu))
    .map(e => ({
      tipo: 'compromisso',
      id: e.id,
      titulo: e.title,
      e,
      hora: e.at_time ? e.at_time.slice(0, 5) : null,
      estado: 'normal',
      detalhe: [e.at_time ? hora(e.at_time.slice(0, 5)) : 'o dia todo', 'compromisso'],
    }));

  const linhasB: ItemHoje[] = blocos.map(({ mae, dentro, feitas }) => {
    const n = dentro.length + feitas.length;
    return {
      tipo: 'bloco',
      id: mae.id,
      titulo: mae.title,
      t: mae,
      dentro,
      feitas,
      hora: mae.due_time ? mae.due_time.slice(0, 5) : null,
      estado: 'normal',
      detalhe: [mae.due_time ? hora(mae.due_time.slice(0, 5)) : mae.private ? 'só eu' : '', `${feitas.length} de ${n} ${n === 1 ? 'tarefa' : 'tarefas'}`].filter(Boolean),
    };
  });
  const carro = mais.carro ?? [];
  const mesAgora = mesChave(deYmd(hoje));
  const antigas = contas.filter(c => c.estado === 'atrasado' && c.mes !== mesAgora);
  const nAntigas = antigas.reduce((s, c) => s + (c.tipo === 'conta' ? (c.meses ?? 1) : 1), 0);
  const juntas: ItemHoje[] =
    antigas.length > 1
      ? [
          {
            tipo: 'atrasadas',
            id: 'contas-atrasadas',
            titulo: `${antigas.length} contas atrasadas`,
            detalhe: [(v => `desde ${v.slice(8)}/${v.slice(5, 7)}`)(vencimento(antigas[0].c, antigas[0].mes))],
            estado: 'atrasado',
            hora: null,
            /* a conta em dólar ou euro fica fora da soma (aqui não há cotação) e a soma vira estimativa */
            valor: Math.round(antigas.reduce((s, c) => s + (c.moeda ? 0 : (c.valor ?? 0)), 0) * 100) / 100,
            est: antigas.some(c => c.est || !!c.moeda),
            n: nAntigas,
          },
        ]
      : antigas;
  const vencidas = [...juntas, ...contas.filter(c => c.estado === 'atrasado' && c.mes === mesAgora), ...carro.filter(c => c.estado === 'atrasado'), ...atrasadas.map(linhaT), ...(mais.etapas ?? []).filter(e => e.estado === 'atrasado')];
  const comHora = [...doDia.filter(t => t.due_time).map(linhaT), ...comps.filter(c => c.hora), ...linhasB.filter(b => b.hora), ...(mais.filmes ?? []), ...(mais.refeicoes ?? [])].sort((a, b) => minutosDe(a.hora!) - minutosDe(b.hora!));
  const semHora = [
    ...comps.filter(c => !c.hora),
    ...contas.filter(c => c.estado === 'hoje'),
    ...carro.filter(c => c.estado !== 'atrasado'),
    ...doDia.filter(t => !t.due_time).map(linhaT),
    ...(mais.etapas ?? []).filter(e => e.estado !== 'atrasado'),
    ...(mais.habitos ?? []),
    ...linhasB.filter(b => !b.hora),
  ];
  const itens = [...vencidas, ...comHora, ...semHora];

  const fazer = (i: ItemHoje) => i.tipo === 'tarefa' || i.tipo === 'conta' || i.tipo === 'etapa' || (i.tipo === 'bloco' && i.dentro.length > 0);
  const proxima = comHora.find(i => minutosDe(i.hora!) >= agoraMin - 30); // o que começou há pouco ainda é "agora"
  const agora = vencidas.find(fazer) ?? proxima ?? semHora.find(fazer) ?? null;

  const feitas = d.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at) === hoje).sort((a, b) => b.completed_at.localeCompare(a.completed_at));
  return { itens, agora, feitas, nAtrasadas: vencidas.length - juntas.length + nAntigas };
}

/* teto do "Para hoje" (HOJE_MAX do PWA): até 8 linhas; o que venceu, o que tem hora e o hábito do dia ficam sempre à vista */
export const HOJE_MAX = 8;
export function cortar(itens: ItemHoje[]) {
  const fixa = (i: ItemHoje) => i.estado === 'atrasado' || !!i.hora || i.tipo === 'habito';
  let sobra = Math.max(3, HOJE_MAX - itens.filter(fixa).length);
  const vis = itens.filter(i => fixa(i) || sobra-- > 0);
  return itens.length - vis.length <= 1 ? { vis: itens, resto: 0 } : { vis, resto: itens.length - vis.length };
}

/* o resumo do dia na capa do Hoje (Gus, 25/10): quanto do que é seu hoje já foi feito e o que ainda espera você.
   feitasFora: o que saiu da lista hoje sem virar conclusão (a conta paga hoje por você, o hábito marcado hoje).
   O compromisso e o filme lembram, não se fazem: ficam fora da conta, mas podem ser a próxima coisa com hora */
export type Resumo = { feitas: number; total: number; venceu: number; proxima: ItemHoje | null; primeira: ItemHoje | null };
/* a tarefa com tarefas dentro conta cada uma de dentro que falta (as feitas por você já estão nas conclusões) */
const pesoDe = (i: ItemHoje) => (i.tipo === 'atrasadas' ? i.n : i.tipo === 'bloco' ? i.dentro.length : i.tipo === 'compromisso' || i.tipo === 'filme' ? 0 : 1);
export function resumoDoDia(h: Hoje, feitasFora: number, agoraMin: number): Resumo {
  const falta = h.itens.reduce((s, i) => s + pesoDe(i), 0),
    feitas = h.feitas.length + feitasFora;
  const venceu = h.itens.filter(i => i.estado === 'atrasado').reduce((s, i) => s + pesoDe(i), 0);
  const proxima = h.itens.find(i => i.hora && i.estado !== 'atrasado' && minutosDe(i.hora) >= agoraMin) ?? null;
  return { feitas, total: feitas + falta, venceu, proxima, primeira: h.itens.find(i => pesoDe(i) > 0) ?? null };
}
/* o título e a linha do que espera: "3 de 8 feitas" e "1 venceu · depois: Dentista, 15h30"; sem nada vencido nem com hora, por onde começar.
   O dia sem nada a fazer ensina (hojeVazioHtml do PWA): com tarefas nos próximos dias, leva a Tarefas; casa sem tarefa, o Anotar;
   quem não cria tarefas (dependente), espera a casa combinar; só compromisso no dia, "Nenhuma tarefa hoje" */
export type Vazio = { outrosDias: boolean; podeCriar: boolean };
export function textoDoResumo(r: Resumo, v: Vazio = { outrosDias: false, podeCriar: true }) {
  const espera = [r.venceu ? `${r.venceu} ${r.venceu === 1 ? 'venceu' : 'venceram'}` : '', r.proxima ? `depois: ${r.proxima.titulo}, ${hora(r.proxima.hora!)}` : ''].filter(Boolean).join(' · ');
  if (!r.total) {
    const titulo = r.proxima ? 'Nenhuma tarefa hoje' : 'Seu dia está livre';
    if (v.outrosDias) return { titulo, linha: espera || 'O que vem nos próximos dias está em Tarefas.', botao: 'tarefas' as const };
    if (!v.podeCriar) return { titulo, linha: espera || 'Quando combinarem uma tarefa com você, ela aparece aqui.', botao: null };
    return { titulo, linha: espera || 'Crie o que precisa fazer, comprar ou pagar.', botao: 'anotar' as const };
  }
  if (r.feitas >= r.total) return { titulo: 'Tudo feito por hoje', linha: r.proxima ? espera : `Você fez ${r.feitas} hoje. Bom trabalho.`, botao: null };
  return {
    titulo: !r.feitas ? `${r.total} para hoje` : `${r.feitas} de ${r.total} feitas`,
    linha: espera || (r.primeira ? `Comece por: ${r.primeira.titulo}` : ''),
    botao: null,
  };
}

type TarefaDoCartao = { status: string; due_date: string; title: string; due_time?: string | null; recurrence_days?: number | null; opts?: Record<string, unknown> | null };

/* o cartão Tarefas do Eu: as abertas que são suas até hoje (as atrasadas primeiro, depois as com hora) e as que você concluiu hoje */
export function tarefasDeHoje<X extends TarefaDoCartao>(tarefas: X[], conclusoes: Conclusao[], eu: string, minha: (t: X) => boolean, hoje = ymd(new Date())) {
  const abertas = tarefas
    .filter(t => t.status === 'open' && t.due_date <= hoje && minha(t))
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || (a.due_time ?? '99').localeCompare(b.due_time ?? '99'));
  const feitas = conclusoes.filter(k => k.user_id === eu && k.task_id && diaLocal(k.completed_at) === hoje).length;
  /* atrasada pela mesma regra de Tarefas (venceu): a limpeza por frequência não atrasa e a mãe de tarefas dentro não conta
     sozinha (as de dentro contam), para o número do cartão bater com o grupo Atrasadas que o toque abre (Gus 02/11) */
  const atrasadas = abertas.filter(t => venceu({ ...t, recurrence_days: t.recurrence_days ?? null }, hoje) && !t.opts?.b).length;
  return { feitas, total: feitas + abertas.length, atrasadas, proxima: abertas[0]?.title ?? null };
}
