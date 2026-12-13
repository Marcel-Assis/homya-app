/* A Casa, sem tela e sem rede (testado em __tests__/casa-pwa.test.ts, conferido com o PWA): os pontos válidos da semana, a meta
   (automática ou fixa, a de cada semana guardada em house_weeks), o prêmio, o equilíbrio, os cômodos (quanto cada um está em dia e
   quando foi cuidado) e as votações. As mesmas contas de js/house.js, js/agenda.js e js/votos.js do PWA, para os dois apps
   fecharem a semana com o mesmo placar. */
import { deYmd, diaLocal, diasEntre, somarDias } from '@/lib/datas';
import { mesmaTarefa } from './habitos/base';
import type { Membro, Tarefa } from './hoje';

/* households: o que a Casa lê */
export type InfoCasa = {
  nome: string;
  convite: string | null;
  metaFixa: number | null;
  modoMeta: 'auto' | 'fixed';
  premio: string | null;
  modoPremio: 'goal' | 'winner';
  regras: string | null;
  comodos: Comodo[] | null;
  /* a liga da casa (0 = Bronze … 9 = Lenda) e se ela aparece no ranking de casas */
  liga: number | null;
  ligaPublica: boolean;
  harmonia: number | null;
  sozinho: boolean;
  /* Editar casa: o emoji, a borda (households.frame), o título (house_title) e a melhor liga a que já chegou (libera bordas) */
  avatar: string | null;
  moldura: string | null;
  titulo: string | null;
  ligaMelhor: number | null;
};
/* i: o ícone escolhido (chave de ICONES_COMODO, Gus 25/10); e: o emoji do PWA */
export type Comodo = { id: string; n: string; e?: string; i?: string };
export type Voto = {
  id: string;
  kind: 'goal' | 'task';
  task_id: string | null;
  change: Partial<{ goal_mode: string; week_goal: number; week_prize: string | null; prize_mode: string }> | null;
  created_by: string;
  yes_ids: string[];
  no_ids: string[];
  status: string;
  created_at: string;
  ends_at: string;
};
export type Recado = { id: string; user_id: string; body: string; created_at: string };
/* a conclusão como a Casa lê (os pontos e se foi no prazo) */
export type Feita = {
  id: string;
  task_id: string | null;
  title: string;
  user_id: string;
  completed_at: string;
  points?: number | null;
  on_time?: boolean | null;
  private?: boolean | null;
  held?: number | null;
  /* o tempo da tarefa (o cronômetro), para a divisão da semana pelo tempo */
  minutes?: number | null;
};
export type TarefaCasa = Tarefa & { created_at?: string | null; points?: number | null };

export const INFO_VAZIA: InfoCasa = {
  nome: '',
  convite: null,
  metaFixa: null,
  modoMeta: 'auto',
  premio: null,
  modoPremio: 'goal',
  regras: null,
  comodos: null,
  liga: null,
  ligaPublica: true,
  harmonia: null,
  sozinho: false,
  avatar: null,
  moldura: null,
  titulo: null,
  ligaMelhor: null,
};

/* a linha de households (o que vier) → InfoCasa */
export function infoDe(h: Record<string, unknown> | null | undefined): InfoCasa {
  if (!h) return INFO_VAZIA;
  return {
    nome: String(h.name ?? ''),
    convite: (h.invite_code as string) ?? null,
    metaFixa: h.week_goal == null ? null : Number(h.week_goal),
    modoMeta: h.goal_mode === 'fixed' ? 'fixed' : 'auto',
    premio: (h.week_prize as string) || null,
    modoPremio: h.prize_mode === 'winner' ? 'winner' : 'goal',
    regras: (h.rules as string) || null,
    comodos: Array.isArray(h.rooms) ? (h.rooms as Comodo[]) : null,
    liga: h.league == null ? null : Number(h.league),
    ligaPublica: h.rank_public !== false,
    harmonia: h.harmony == null ? null : Number(h.harmony),
    sozinho: !!h.lives_alone,
    avatar: (h.avatar as string) || null,
    moldura: (h.frame as string) || null,
    titulo: (h.house_title as string) || null,
    ligaMelhor: h.league_best == null ? null : Number(h.league_best),
  };
}

/* o que as contas leem */
export type CtxCasa = {
  eu: string;
  hoje: string;
  agora: Date;
  info: InfoCasa;
  membros: Membro[];
  tarefas: TarefaCasa[];
  conclusoes: Feita[];
  /* a meta guardada de cada semana (house_weeks) e a do fechamento (house_stats.weeks) */
  metas: Record<string, number>;
  metasStats?: { ws: string; goal: number }[] | null;
  votos: Voto[];
};

const DUO_TITLE = 'Missão em dupla';
const opcoes = (t: { opts?: Record<string, unknown> | null }) => (t.opts && typeof t.opts === 'object' ? t.opts : {}) as Record<string, unknown>;

/* a semana começa na segunda (rangeStart("week") do PWA) */
export const inicioDaSemana = (hoje: string) => somarDias(hoje, -((deYmd(hoje).getDay() + 6) % 7));

/* C7: pontos válidos, as regras de valid_points no banco (v72). Por pessoa e dia: a mesma tarefa conta no máximo 2 vezes; das
   conclusões rápidas (menos de 10 min entre criar e concluir; a Ida ao mercado e a missão em dupla não são rápidas) só as 3 primeiras;
   e no máximo 60 pts. Tarefa apagada conta como rápida, como no banco (sem a data de criação). */
export function pontosValidos(lista: Feita[], tarefas: TarefaCasa[]) {
  const criada = new Map(tarefas.map(t => [t.id, t.created_at])),
    visto: Record<string, number> = {},
    rapida: Record<string, number> = {},
    dia: Record<string, number> = {},
    out: Record<string, number> = {};
  for (const c of [...lista].sort((a, b) => String(a.completed_at).localeCompare(String(b.completed_at)))) {
    const d = c.user_id + '|' + diaLocal(c.completed_at),
      k = d + '|' + String(c.title || '').toLowerCase();
    if ((visto[k] = (visto[k] || 0) + 1) > 2) continue;
    const t0 = c.task_id ? criada.get(c.task_id) : null;
    const lenta = (!c.task_id && (c.title === 'Ida ao mercado' || c.title === DUO_TITLE)) || (!!t0 && new Date(c.completed_at).getTime() - new Date(t0).getTime() >= 6e5);
    if (!lenta && (rapida[d] = (rapida[d] || 0) + 1) > 3) continue;
    dia[d] = (dia[d] || 0) + (c.points || 0);
  }
  for (const d in dia) {
    const u = d.split('|')[0];
    out[u] = (out[u] || 0) + Math.min(60, dia[d]);
  }
  return out;
}

/* as conclusões da casa (sem as "só eu") de [de, ate), os pontos de cada morador e o total (com os de quem saiu: C8) */
export function semana(c: CtxCasa, de: string, ate: string) {
  const lista = c.conclusoes.filter(x => {
    if (x.private) return false;
    const d = diaLocal(x.completed_at);
    return d >= de && d < ate;
  });
  const v = pontosValidos(lista, c.tarefas);
  const por = c.membros.map(m => ({ m, p: v[m.user_id] || 0, n: lista.filter(x => x.user_id === m.user_id).length }));
  return { lista, por, total: Object.values(v).reduce((s, p) => s + p, 0), mtotal: por.reduce((s, r) => s + r.p, 0) };
}

/* vezes por semana de uma tarefa que repete: seg/qua/sex = 3, a cada 2 semanas = ½, dia do mês ≈ ¼, a cada N dias = 7/N */
export function porSemana(t: TarefaCasa) {
  const o = opcoes(t);
  return Array.isArray(o.w) ? o.w.length / (Number(o.n) || 1) : o.m ? 7 / 30 : 7 / (t.recurrence_days || 7);
}
/* meta automática: as que repetem pela média semanal e as avulsas com prazo na semana; toda tarefa vale 10 */
export function metaAutomatica(c: CtxCasa, ws: string) {
  const we = somarDias(ws, 7);
  let soma = 0,
    n = 0;
  for (const t of c.tarefas) {
    if (t.private) continue;
    if (t.recurrence_days) {
      if (t.status === 'open') {
        soma += 10 * porSemana(t);
        n++;
      }
    } else if (t.due_date >= ws && t.due_date < we) {
      soma += 10;
      n++;
    }
  }
  return n ? Math.min(5000, Math.max(20, Math.round(soma / 5) * 5)) : 0;
}
export const metaViva = (c: CtxCasa, ws: string) => (c.info.modoMeta === 'fixed' ? c.info.metaFixa || 150 : metaAutomatica(c, ws) || 50);
/* a meta de uma semana: a passada usa a guardada; a automática desta semana, depois de batida, não sobe mais */
export function metaDa(c: CtxCasa, ws?: string) {
  const atual = inicioDaSemana(c.hoje);
  ws = ws || atual;
  if (ws < atual) return c.metas[ws] || c.metasStats?.find(w => String(w.ws).slice(0, 10) === ws)?.goal || c.info.metaFixa || 150;
  const guardada = c.metas[ws];
  if (guardada && c.info.modoMeta === 'auto' && semana(c, ws, somarDias(ws, 7)).total >= guardada) return guardada;
  return metaViva(c, ws);
}
/* o que vai para house_weeks nesta semana (syncWeekGoal do PWA); null: nada a gravar */
export function metaParaGuardar(c: CtxCasa) {
  const ws = inicioDaSemana(c.hoje),
    guardada = c.metas[ws];
  if (guardada && c.info.modoMeta === 'auto' && semana(c, ws, somarDias(ws, 7)).total >= guardada) return null;
  const g = Math.min(5000, Math.max(10, metaViva(c, ws)));
  return guardada === g ? null : { ws, goal: g };
}

/* a capa da Casa: os pontos da semana, a meta, quanto falta, quantos dias faltam e o placar de cada um */
export function placar(c: CtxCasa) {
  const ws = inicioDaSemana(c.hoje),
    s = semana(c, ws, somarDias(ws, 7)),
    meta = metaDa(c, ws);
  return {
    ws,
    total: s.total,
    meta,
    falta: Math.max(0, meta - s.total),
    batida: s.total >= meta,
    dias: 6 - ((deYmd(c.hoje).getDay() + 6) % 7),
    por: [...s.por].sort((a, b) => b.p - a.p),
    feitas: s.lista.length,
  };
}

/* o placar só aparece depois da primeira tarefa feita na casa: antes disso, "0 de 50 pts" não diz nada a quem acabou de chegar
   (avaliação de iniciantes, 30/10) */
export const jogoComecou = (c: Pick<CtxCasa, 'conclusoes'>) => c.conclusoes.some(x => !x.private);

/* quanto falta em tarefas, não em pontos (gradiente da meta: "faltam 2 tarefas" puxa mais que "faltam 20 pts"), pela média
   de pontos das tarefas feitas (10 sem histórico) */
export function tarefasQueFaltam(c: Pick<CtxCasa, 'conclusoes'>, falta: number) {
  if (falta <= 0) return 0;
  const ps = c.conclusoes.filter(x => !x.private && (x.points ?? 0) > 0).map(x => x.points!);
  const media = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 10;
  return Math.max(1, Math.ceil(falta / media));
}

export const faltaEmTarefas = (n: number) => (n === 1 ? 'falta 1 tarefa' : `faltam ${n} tarefas`);

/* equilíbrio: cada pessoa a até 10 pontos percentuais da divisão igual */
export function equilibrio(por: { m: Membro; p: number }[], total: number, rotulo: string) {
  if (por.length < 2 || !total) return null;
  const e = 100 / por.length,
    partes = por.map(r => ({ ...r, pct: (r.p / total) * 100 }));
  if (partes.every(r => Math.abs(r.pct - e) <= 10)) return { ok: true, texto: `Equilibrado: cada um fez a sua parte ${rotulo}.`, quem: null as string | null, pct: 0 };
  const top = [...partes].sort((a, b) => b.pct - a.pct)[0];
  return { ok: false, texto: `${top.m.display_name} segurou ${fmtPct(top.pct)} ${rotulo}. Que tal dividir melhor?`, quem: top.m.user_id, pct: top.pct };
}
/* uma casa sempre (26,4% · 13,0%), como o fmtPct do PWA */
const fmtPct = (v: number) => `${(Math.round(v * 10) / 10).toFixed(1).replace('.', ',')}%`;

/* as ligas (js/ranking.js) */
export const LIGAS = ['Bronze', 'Prata', 'Ouro', 'Esmeralda', 'Safira', 'Rubi', 'Ametista', 'Diamante', 'Obsidiana', 'Lenda'];
export const nomeDaLiga = (n: number | null) => LIGAS[n || 0] ?? LIGAS[0];

/* ---------- cômodos (js/agenda.js) ---------- */
export const COMODOS_PADRAO: Comodo[] = [
  { id: 'cozinha', e: '🍳', n: 'Cozinha' },
  { id: 'sala', e: '🛋️', n: 'Sala' },
  { id: 'banheiro', e: '🚿', n: 'Banheiro' },
  { id: 'quartos', e: '🛏️', n: 'Quartos' },
  { id: 'servico', e: '🧺', n: 'Área de serviço' },
  { id: 'varanda', e: '🪴', n: 'Varanda' },
];
export const comodosDe = (info: InfoCasa) => (Array.isArray(info.comodos) ? info.comodos : COMODOS_PADRAO);
/* todos os cômodos da tarefa: cs (mais de um) ou só c */
export function comodosDaTarefa(t: TarefaCasa) {
  const o = opcoes(t);
  return Array.isArray(o.cs) && o.cs.length ? (o.cs as string[]) : o.c ? [String(o.c)] : [];
}
/* a tarefa mãe com tarefas dentro (isBlock do PWA): não conta como atrasada */
export const ehBloco = (t: TarefaCasa, ts: TarefaCasa[]) => !!opcoes(t).b && t.status === 'open' && ts.some(k => k.status === 'open' && opcoes(k).in === t.id);
/* o cômodo de uma conclusão: pela tarefa (task_id) ou, sem ela, pelo nome de uma tarefa com cômodo */
export function comodosDaFeita(c: CtxCasa, f: Feita) {
  const t = (f.task_id && c.tarefas.find(x => x.id === f.task_id)) || c.tarefas.find(x => opcoes(x).c && mesmaTarefa(x.title, f.title));
  return t ? comodosDaTarefa(t) : [];
}
/* quanto o cômodo está em dia (v128): enche com as tarefas dele feitas no prazo (últimos 30 dias) e esvazia com as feitas com
   atraso e as atrasadas agora. O que é pessoal não entra. null: ainda nada para medir, ou o cômodo sem tarefas abertas
   (Gus 16/11: a Cozinha sem tarefa nenhuma aparecia "100% em dia" só porque uma tarefa de uma vez dela foi feita no mês) */
export function emDia(c: CtxCasa, id: string) {
  if (!c.tarefas.some(t => !t.private && t.status === 'open' && comodosDaTarefa(t).includes(id))) return null;
  const de = somarDias(c.hoje, -30);
  const cs = c.conclusoes.filter(x => !x.private && diaLocal(x.completed_at) >= de && comodosDaFeita(c, x).includes(id));
  const atrasadas = c.tarefas.filter(t => !t.private && t.status === 'open' && comodosDaTarefa(t).includes(id) && t.due_date < c.hoje && !ehBloco(t, c.tarefas)).length;
  const ok = cs.filter(x => x.on_time).length,
    ruim = cs.length - ok + atrasadas;
  return ok + ruim ? { p: ok / (ok + ruim), ok, ruim } : null;
}
/* há quanto tempo o cômodo foi cuidado: passou do costume (o menor "a cada N dias" das tarefas dele), fica na cor de atraso */
export function ultimaVez(c: CtxCasa, id: string) {
  const ult = c.conclusoes
    .filter(x => !x.private && comodosDaFeita(c, x).includes(id))
    .map(x => diaLocal(x.completed_at))
    .sort()
    .pop();
  if (!ult) return null;
  const n = diasEntre(ult, c.hoje),
    cada = Math.min(...c.tarefas.filter(t => !t.private && t.status === 'open' && comodosDaTarefa(t).includes(id) && t.recurrence_days).map(t => t.recurrence_days!));
  return { n, atrasado: Number.isFinite(cada) && n > cada, texto: n <= 0 ? 'limpo hoje' : n === 1 ? 'limpo ontem' : `limpo há ${n} dias` };
}
/* as tarefas abertas do cômodo (as "só eu" só de quem criou), por prazo */
export const tarefasDoComodo = (c: CtxCasa, id: string) =>
  c.tarefas
    .filter(t => t.status === 'open' && comodosDaTarefa(t).includes(id) && (!t.private || t.created_by === c.eu))
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.title.localeCompare(b.title));
/* a linha curta do bloco do cômodo: o que pede ação primeiro (atrasadas, sua vez hoje), depois quando é a próxima; o nome das tarefas fica na janela.
   O verbo vai junto ("Limpar em 3 dias"), para não se confundir com o "Limpo há 3 dias" do cômodo ao lado */
export function resumoDoComodo(c: CtxCasa, id: string): { texto: string; estado: 'atrasado' | 'hoje' | 'ok' | 'normal' } {
  const ts = tarefasDoComodo(c, id).filter(t => !ehBloco(t, c.tarefas));
  const atr = ts.filter(t => t.due_date < c.hoje).length;
  if (atr) return { texto: atr === 1 ? '1 atrasada' : `${atr} atrasadas`, estado: 'atrasado' };
  const hj = ts.filter(t => t.due_date === c.hoje);
  if (hj.length) return { texto: hj.some(t => t.assigned_to === c.eu) ? 'Sua vez hoje' : 'Limpar hoje', estado: 'hoje' };
  const prox = ts[0];
  if (prox) {
    const n = diasEntre(c.hoje, prox.due_date);
    return { texto: n === 1 ? 'Limpar amanhã' : `Limpar em ${n} dias`, estado: 'normal' };
  }
  const u = ultimaVez(c, id);
  return u ? { texto: u.texto.replace(/^l/, 'L'), estado: u.atrasado ? 'atrasado' : 'ok' } : { texto: 'Sem tarefas', estado: 'normal' };
}

/* ---------- quem não abre o app (v153, js/house.js do PWA) ----------
   Quem não abre o Homya há 2 dias continua em tudo; só a votação deixa de esperar o voto (depois de 1 dia) e o revezamento pula a
   vez. A casa que só você usa ganha um pedido de uma vez no Hoje para chamar a pessoa de volta. */
export const PARADO_DIAS = 2;
export const paradosOutros = (c: CtxCasa, parados: string[] = []) => c.membros.filter(m => m.user_id !== c.eu && parados.includes(m.user_id));
export const nomesDosParados = (ms: Membro[]) =>
  ms.length === 1 ? ms[0].display_name : ms.length === 2 ? `${ms[0].display_name} e ${ms[1].display_name}` : 'Quem mora com você';
/* o pedido do Hoje: só quando todos os outros estão parados, para quem é responsável */
export function pedidoParado(c: CtxCasa, parados: string[] = []) {
  const ps = paradosOutros(c, parados);
  if (c.membros.length < 2 || ps.length !== c.membros.length - 1 || ehDependente(c.membros.find(m => m.user_id === c.eu))) return null;
  const um = ps.length === 1;
  return { quem: um ? ps[0].user_id : undefined, texto: `Faz ${PARADO_DIAS} dias que ${nomesDosParados(ps)} não ${um ? 'abre' : 'abrem'} o Homya`, nome: um ? ps[0].display_name : null };
}
/* Tarefas: as de hoje ou atrasadas com quem está parado, para passar para você ("Deixar" guarda no aparelho as que você já viu) */
export const tarefasDoParado = (c: CtxCasa, parados: string[] = [], deixadas: string[] = []) =>
  ehDependente(c.membros.find(m => m.user_id === c.eu))
    ? []
    : c.tarefas.filter(
        t => t.status === 'open' && !t.private && !!t.assigned_to && t.assigned_to !== c.eu && parados.includes(t.assigned_to) && !!t.due_date && t.due_date <= c.hoje && !deixadas.includes(t.id),
      );
/* a frase da regra, embaixo de "Chamar de volta" */
export const regraDoParado = (nome: string) =>
  `Faz ${PARADO_DIAS} dias que ${nome} não abre o Homya. Enquanto isso, a votação espera 1 dia e depois vale sem esse voto, e o revezamento pula a vez. Quando abrir o app, tudo volta ao normal.`;
/* o recado que vai pelo WhatsApp (quem está parado já é da casa: vai o link do app, sem convite) */
export const recadoDeVolta = (nome: string | null, casa: string) =>
  `${nome ? `Oi, ${nome}! ` : ''}Estou usando o Homya na nossa casa “${casa || 'Casa'}”. Abre para ver o que é seu: https://homya.app/`;

/* ---------- votações (js/votos.js) ---------- */
export const ehDependente = (m?: Membro | null) => m?.role === 'dependent';
/* quem vota: os responsáveis (com a proposta aberta há 1 dia, quem está parado e não votou deixa de contar) */
export function eleitores(c: CtxCasa, v?: Voto | null, parados: string[] = []) {
  return c.membros
    .filter(
      m =>
        !ehDependente(m) &&
        !(
          v &&
          m.user_id !== c.eu &&
          parados.includes(m.user_id) &&
          !v.yes_ids.includes(m.user_id) &&
          !v.no_ids.includes(m.user_id) &&
          c.agora.getTime() - new Date(v.created_at).getTime() >= 864e5
        ),
    )
    .map(m => m.user_id);
}
export const votosNecessarios = (c: CtxCasa, v?: Voto | null, parados: string[] = []) => Math.floor(eleitores(c, v, parados).length / 2) + 1;
/* abertas, no prazo, de quem ainda mora na casa; a de meta só com Pontos e ranking ligado */
export const votosAbertos = (c: CtxCasa, jogo = true) =>
  c.votos.filter(
    v =>
      v.status === 'open' &&
      new Date(v.ends_at).getTime() > c.agora.getTime() &&
      (!c.membros.length || c.membros.some(m => m.user_id === v.created_by)) &&
      (v.kind !== 'goal' || jogo),
  );
/* a votação aberta para tirar a tarefa, e se você pode propor (canAskRemove do PWA): responsável, tarefa da casa, aberta, de outra pessoa */
export const votoDaTarefa = (c: CtxCasa, t: Tarefa) => votosAbertos(c).find(v => v.kind === 'task' && v.task_id === t.id) ?? null;
export const podeProporTirar = (c: CtxCasa, t: Tarefa) =>
  !ehDependente(c.membros.find(m => m.user_id === c.eu)) && !t.private && t.status === 'open' && !!t.created_by && t.created_by !== c.eu && !votoDaTarefa(c, t);
export const meuVoto = (c: CtxCasa, v: Voto) => (v.yes_ids.includes(c.eu) ? 'sim' : v.no_ids.includes(c.eu) ? 'nao' : null);
/* com 2 ou mais responsáveis (ou sendo dependente), mudar a meta e o prêmio vira proposta */
export const metaPedeVoto = (c: CtxCasa) => ehDependente(c.membros.find(m => m.user_id === c.eu)) || eleitores(c).length > 1;
/* o que a proposta muda, em palavras */
export function textoDaMudanca(info: InfoCasa, ch: NonNullable<Voto['change']>) {
  const partes: string[] = [];
  if (ch.goal_mode === 'auto' && info.modoMeta !== 'auto') partes.push('desafio automático');
  else if (ch.week_goal && (ch.week_goal !== info.metaFixa || info.modoMeta === 'auto')) partes.push(`desafio de ${ch.week_goal} pts`);
  if ('week_prize' in ch && (ch.week_prize || null) !== (info.premio || null)) partes.push(ch.week_prize ? `prêmio “${ch.week_prize}”` : 'sem prêmio');
  if (!partes.length && ch.prize_mode && ch.prize_mode !== info.modoPremio) partes.push(ch.prize_mode === 'winner' ? 'prêmio para quem fizer mais' : 'prêmio pelo desafio da semana');
  return partes.join(' e ') || 'mudar o desafio';
}
/* quanto falta para a proposta valer */
export function esperando(c: CtxCasa, v: Voto, parados: string[] = []) {
  const vs = eleitores(c, v, parados),
    faltam = vs.filter(u => !v.yes_ids.includes(u) && !v.no_ids.includes(u)),
    precisa = votosNecessarios(c, v, parados) - v.yes_ids.filter(u => vs.includes(u)).length;
  if (precisa <= 0) return 'vale em instantes';
  if (faltam.length === 1 && precisa === 1) {
    const nome = c.membros.find(m => m.user_id === faltam[0])?.display_name ?? 'alguém';
    return `esperando ${nome}${parados.includes(faltam[0]) ? ' até amanhã' : ''}`;
  }
  return `falta${precisa === 1 ? '' : 'm'} ${precisa} voto${precisa === 1 ? '' : 's'}`;
}

/* ---------- Dia da faxina (js/agenda.js) ---------- */
export type PassoFaxina = { id: string; t: string; done: boolean; m: number; c?: string; u?: string; h?: string };
export const FAXINA_PADRAO: [string, string, number][] = [
  ['Lavar o banheiro', 'banheiro', 45],
  ['Limpar a cozinha', 'cozinha', 45],
  ['Trocar a roupa de cama', 'quartos', 30],
  ['Aspirar o chão', 'sala', 30],
  ['Tirar o pó', 'sala', 20],
  ['Tirar o lixo', 'cozinha', 10],
];
export const FAXINA_MINUTOS = [10, 15, 20, 30, 45, 60, 90, 120];
const paraMin = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};
const paraHm = (n: number) => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
/* o horário de cada passo: cada pessoa faz os seus em sequência, a partir da hora marcada (faxTimes do PWA) */
export function horariosDaFaxina(passos: PassoFaxina[], inicio: string) {
  const em: Record<string, number> = {},
    t0 = paraMin(inicio) ?? 540;
  return passos.map(x => {
    const k = x.u || '-',
      s = em[k] ?? t0;
    em[k] = s + (x.m || 30);
    return { ...x, h: paraHm(s), fim: paraHm(s + (x.m || 30)) };
  });
}
/* os passos de partida: os seis de sempre, nos cômodos que a casa tem, divididos entre os moradores */
export function faxinaInicial(comodos: Comodo[], ids: string[], novo: () => string): PassoFaxina[] {
  return FAXINA_PADRAO.map(([t, c, m], i) => ({
    id: novo().slice(0, 8),
    t,
    done: false,
    m,
    ...(comodos.some(r => r.id === c) ? { c } : {}),
    ...(ids.length > 1 ? { u: ids[i % ids.length] } : {}),
  }));
}
/* a tarefa "Dia da faxina" (faxsave do PWA): toda semana no mesmo dia da semana, ou só desta vez; opts.e = quando termina */
export function tarefaDaFaxina(o: { dia: string; inicio: string; semanal: boolean; passos: PassoFaxina[] }) {
  const ps = horariosDaFaxina(o.passos, o.inicio);
  const fim = Math.max(...ps.map(x => paraMin(x.h)! + (x.m || 30)));
  const opts: Record<string, unknown> = o.semanal ? { w: [deYmd(o.dia).getDay()] } : {};
  if (o.inicio && fim > (paraMin(o.inicio) ?? 0)) opts.e = paraHm(fim);
  return {
    title: 'Dia da faxina',
    due_date: o.dia,
    due_time: o.inicio || null,
    recurrence_days: o.semanal ? 7 : null,
    points: 10,
    private: false,
    opts: Object.keys(opts).length ? opts : null,
    subtasks: ps.map(({ fim: _, ...x }) => ({ ...x, done: false })),
  };
}
/* o próximo dia da faxina marcado */
export const proximaFaxina = (c: CtxCasa) =>
  c.tarefas
    .filter(t => t.status === 'open' && t.title === 'Dia da faxina' && Array.isArray((t as { subtasks?: unknown[] }).subtasks) && (!t.private || t.created_by === c.eu))
    .sort((a, b) => a.due_date.localeCompare(b.due_date))[0] ?? null;
/* o primeiro sábado a partir de hoje */
export const proximoSabado = (hoje: string) => {
  let d = hoje;
  while (deYmd(d).getDay() !== 6) d = somarDias(d, 1);
  return d;
};

/* ---------- Para você responder: as votações em que é a sua vez (HOJE_PEDIDOS de js/votos.js) ---------- */
/* "Bia propõe meta de 300 pts", "Você pediu para tirar “Lixo”" */
export function textoDoVoto(c: CtxCasa, v: Voto) {
  const quem = v.created_by === c.eu ? 'Você' : (c.membros.find(m => m.user_id === v.created_by)?.display_name ?? 'Alguém');
  if (v.kind === 'goal') return `${quem} ${v.created_by === c.eu ? 'propôs' : 'propõe'} ${textoDaMudanca(c.info, v.change || {})}`;
  const t = c.tarefas.find(x => x.id === v.task_id);
  return `${quem} pediu para tirar “${t?.title ?? 'uma tarefa'}”`;
}
/* é a sua vez: a proposta é de outra pessoa, você ainda não votou e não é dependente */
export const minhaVez = (c: CtxCasa, v: Voto) => v.created_by !== c.eu && !meuVoto(c, v) && !ehDependente(c.membros.find(m => m.user_id === c.eu));
export type PedidoVoto = { id: string; v: Voto; quem: string; texto: string; fecha: string; hoje: boolean; sim: string; nao: string };
/* o que o sino conta e o Hoje mostra: a votação que fecha hoje vai inteira no alto do Hoje; a de tarefa que já saiu não conta */
export function pedidosDaCasa(c: CtxCasa, jogo = true): PedidoVoto[] {
  return votosAbertos(c, jogo)
    .filter(v => minhaVez(c, v) && (v.kind === 'goal' || c.tarefas.some(t => t.id === v.task_id)))
    .sort((a, b) => a.ends_at.localeCompare(b.ends_at))
    .map(v => {
      const d = diasEntre(c.hoje, diaLocal(v.ends_at));
      return {
        id: v.id,
        v,
        quem: v.created_by,
        texto: textoDoVoto(c, v),
        fecha: d <= 0 ? 'Fecha hoje' : d === 1 ? 'Fecha amanhã' : `Fecha em ${d} dias`,
        hoje: d <= 0,
        sim: v.kind === 'goal' ? 'Concordo' : 'Tirar',
        nao: v.kind === 'goal' ? 'Prefiro o desafio atual' : 'Manter',
      };
    });
}

/* ---------- Na casa: o que os outros fizeram (como a atividade do sino do PWA) ---------- */
export type Evento =
  | { tipo: 'voto'; id: string; quando: string; quem: string; texto: string; v: Voto; minhaVez: boolean }
  | { tipo: 'feita'; id: string; quando: string; quem: string; texto: string; pts: number }
  | { tipo: 'compras'; id: string; quando: string; quem: string; texto: string; n: number }
  | { tipo: 'pagou'; id: string; quando: string; quem: string; texto: string; valor: number }
  | { tipo: 'recado'; id: string; quando: string; quem: string; texto: string };
export type FontesNaCasa = {
  compras: { id: string; title: string; added_by?: string | null; created_at?: string }[];
  pagamentos: { id: string; bill_id: string; amount: number; paid: boolean | null; paid_by: string | null; paid_on: string | null }[];
  contas: { id: string; title: string; private: boolean | null }[];
  recados: Recado[];
};
/* "Há 12 min", "Há 3 h", "Ontem", "Há 4 dias" */
export function haQuanto(iso: string, agora: Date) {
  const min = Math.max(0, Math.round((agora.getTime() - new Date(iso).getTime()) / 6e4));
  if (min < 1) return 'Agora';
  if (min < 60) return `Há ${min} min`;
  const d = diasEntre(diaLocal(iso), diaLocal(agora.toISOString()));
  if (d <= 0) return `Há ${Math.round(min / 60)} h`;
  return d === 1 ? 'Ontem' : `Há ${d} dias`;
}
/* os últimos 3 dias da casa, do mais novo para o mais velho, com as votações abertas primeiro (a sua vez antes) */
export function naCasa(c: CtxCasa, f: FontesNaCasa, jogo = true): Evento[] {
  const de = somarDias(c.hoje, -2),
    nome = (id: string) => (id === c.eu ? 'Você' : (c.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém')),
    recente = (iso?: string | null) => !!iso && diaLocal(iso) >= de;
  const votos = votosAbertos(c, jogo).map(v => ({
    tipo: 'voto' as const,
    id: 'v' + v.id,
    quando: v.created_at,
    quem: v.created_by,
    texto: textoDoVoto(c, v),
    v,
    minhaVez: minhaVez(c, v),
  }));
  const out: Evento[] = [];
  for (const x of c.conclusoes)
    if (!x.private && x.user_id !== c.eu && recente(x.completed_at))
      out.push({ tipo: 'feita', id: 'c' + x.id, quando: x.completed_at, quem: x.user_id, texto: `${nome(x.user_id)} fez: ${x.title}`, pts: jogo ? x.points || 0 : 0 });
  /* os itens que a mesma pessoa pôs na lista na mesma hora viram uma linha só */
  const grupos = new Map<string, { quem: string; quando: string; n: number; titulo: string }>();
  for (const i of f.compras) {
    if (!i.added_by || i.added_by === c.eu || !recente(i.created_at)) continue;
    const k = i.added_by + '|' + i.created_at!.slice(0, 13),
      g = grupos.get(k);
    if (g) {
      g.n++;
      if (i.created_at! > g.quando) g.quando = i.created_at!;
    } else grupos.set(k, { quem: i.added_by, quando: i.created_at!, n: 1, titulo: i.title });
  }
  for (const [k, g] of grupos)
    out.push({ tipo: 'compras', id: 'l' + k, quando: g.quando, quem: g.quem, n: g.n, texto: `${nome(g.quem)} pôs ${g.n === 1 ? g.titulo : `${g.n} itens`} na lista` });
  for (const p of f.pagamentos) {
    if (p.paid === false || !p.paid_by || p.paid_by === c.eu || !p.paid_on || p.paid_on < de) continue;
    const conta = f.contas.find(x => x.id === p.bill_id);
    if (!conta || conta.private) continue;
    out.push({ tipo: 'pagou', id: 'p' + p.id, quando: p.paid_on + 'T12:00:00', quem: p.paid_by, valor: p.amount, texto: `${nome(p.paid_by)} pagou ${conta.title}` });
  }
  for (const r of f.recados) if (recente(r.created_at)) out.push({ tipo: 'recado', id: 'r' + r.id, quando: r.created_at, quem: r.user_id, texto: `${nome(r.user_id)}: ${r.body}` });
  out.sort((a, b) => b.quando.localeCompare(a.quando));
  return [...[...votos].sort((a, b) => Number(b.minhaVez) - Number(a.minhaVez)), ...out] as Evento[];
}

/* os números da capa da Casa (Gus 02/11: "o primeiro card sendo um resumo da seção, que nem as outras fazem"): quanto a casa está
   em dia (a média dos cômodos que já têm o que medir), as tarefas da casa de hoje (feitas de quantas, com as atrasadas) e, com o
   placar, o desafio. O que é pessoal não entra. */
export function numerosDaCasa(c: CtxCasa) {
  const ps = comodosDe(c.info)
    .map(r => emDia(c, r.id))
    .filter((x): x is NonNullable<ReturnType<typeof emDia>> => !!x);
  const emDiaPct = ps.length ? ps.reduce((s, x) => s + x.p, 0) / ps.length : null;
  const abertas = c.tarefas.filter(t => !t.private && t.status === 'open' && t.due_date <= c.hoje && !ehBloco(t, c.tarefas));
  const atrasadas = abertas.filter(t => t.due_date < c.hoje).length;
  const feitas = c.conclusoes.filter(x => !x.private && diaLocal(x.completed_at) === c.hoje).length;
  return { emDia: emDiaPct, feitas, total: feitas + abertas.length, atrasadas };
}
