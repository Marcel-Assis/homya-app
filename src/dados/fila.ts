/* A fila de gravação: guarda no aparelho o que a pessoa mudou e envia em ordem quando há internet.
   Sem internet, o que se faz fica guardado (e aparece no selo "Sem internet · N mudanças guardadas").
   Login vencido: espera a pessoa entrar de novo. O banco recusou: tira da fila e avisa. */
import NetInfo from '@react-native-community/netinfo';

import { ler, gravar } from '@/lib/guardado';
import { solto, supabase, type Funcao, type Tabela } from './supabase';
import type { Database, Json } from './banco.tipos';
import { desfecho, ehRpc, enfileirar, esperaDaFila, type Linha, type Op } from './fila-regras';
import { tabelasDaOp } from './regras/leitura';

type Estado = { pendentes: number; semRede: boolean; semLogin: boolean };
type Ouvinte = (e: Estado) => void;
type AoRecusar = (op: Op, msg: string) => void;

let uid: string | null = null;
let log: Op[] = [];
let enviando = false;
let semRede = false;
let semLogin = false;
let espera: ReturnType<typeof setTimeout> | null = null;
/* as falhas seguidas do servidor (ocupado, fora do ar): a espera até a próxima tentativa cresce com elas */
let falhas = 0;
const ouvintes = new Set<Ouvinte>();
/* as tabelas que as gravações enviadas mudaram (as aceitas e as recusadas, que precisam voltar ao que o banco tem):
   quando a fila esvazia, a leitura relê só essas (tirarTocadas) */
const tocadas = new Set<string>();
let aoRecusar: AoRecusar = () => {};

const chave = () => (uid ? `homya-fila-${uid}` : null);
const estado = (): Estado => ({ pendentes: log.length, semRede, semLogin });
const avisar = () => ouvintes.forEach(f => f(estado()));
const salvar = () => {
  const k = chave();
  if (k) gravar(k, log.length ? log : null);
  avisar();
};

export function ouvirFila(f: Ouvinte) {
  ouvintes.add(f);
  f(estado());
  return () => void ouvintes.delete(f);
}
export const quandoRecusar = (f: AoRecusar) => {
  aoRecusar = f;
};

/* ao entrar (ou trocar de conta): o que ficou sem enviar da última vez. A fila de outra conta fica guardada com ela. */
export async function carregarFila(id: string | null) {
  if (id === uid) return;
  uid = id;
  tocadas.clear();
  log = id ? await ler<Op[]>(chave()!, []) : [];
  semLogin = false;
  avisar();
  enviar();
}

/* up: a inserção que troca a linha que já existe (as colunas da chave única, como em shop_eans: "household_id,ean") */
export function gravarLinha(t: Tabela, m: Linha, op: { ins?: Linha; patch?: Linha; del?: true; up?: string }, casa: string | null) {
  log = enfileirar(log, { t, m, ...op, casa, em: new Date().toISOString() });
  salvar();
  agendar();
}

export function chamarFuncao(rpc: Funcao, args: Linha, casa: string | null, extra: { cid?: string } = {}) {
  log = enfileirar(log, { rpc, args, casa, em: new Date().toISOString(), ...extra });
  salvar();
  agendar();
}

/* Desfazer antes de sair: tira da fila a operação que ainda não foi enviada (a primeira, se já está saindo, não).
   true: tirou, e o banco nunca soube; false: já foi, e quem desfaz precisa mandar o contrário. */
export function tirarDaFila(achar: (op: Op) => boolean) {
  const i = log.findIndex((o, j) => (j > 0 || !enviando) && achar(o));
  if (i < 0) return false;
  log = log.filter((_, j) => j !== i);
  salvar();
  return true;
}

/* "Quanto tempo levou": a conclusão ainda na fila leva o tempo junto; a que já chegou muda pelo id que o banco deu
   (set_completion_minutes, como o openMinutes do PWA) */
const idReal = new Map<string, string>();
export function anotarMinutos(cid: string, min: number, casa: string | null) {
  const i = log.findIndex((o, j) => (j > 0 || !enviando) && ehRpc(o) && o.cid === cid);
  if (i >= 0) {
    log = log.map((o, j) => (j === i ? { ...o, min } : o));
    salvar();
    return;
  }
  chamarFuncao('set_completion_minutes', { p_completion_id: idReal.get(cid) ?? cid, p_minutes: min }, casa);
}

/* id novo para uma linha criada no aparelho (o banco aceita o id que vem do app, como no PWA) */
export const novoId = () =>
  globalThis.crypto?.randomUUID?.() ??
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (Number(c) ^ ((Math.random() * 16) >> (Number(c) / 4))).toString(16));

/* junta toques seguidos num envio só (como o WQ_IDLE do PWA) */
function agendar(ms = 600) {
  if (espera) clearTimeout(espera);
  espera = setTimeout(enviar, ms);
}

async function mandar(op: Op) {
  if (ehRpc(op)) {
    const q = solto.rpc(op.rpc, op.args);
    return op.casa ? q.setHeader('x-casa', op.casa) : q;
  }
  const tab = solto.from(op.t);
  let q;
  if (op.ins) q = op.up ? tab.upsert({ ...op.ins, ...op.m }, { onConflict: op.up }) : tab.insert({ ...op.ins, ...op.m });
  else if (op.del) q = tab.delete().match(op.m);
  else q = tab.update(op.patch ?? {}).match(op.m);
  return op.casa ? q.setHeader('x-casa', op.casa) : q;
}

export async function enviar() {
  if (enviando || !uid || semLogin) return;
  enviando = true;
  try {
    while (log.length) {
      const op = log[0];
      let r: { error: { message: string } | null; status: number; data?: unknown };
      try {
        r = await mandar(op);
      } catch {
        r = { error: { message: 'sem rede' }, status: 0 };
      }
      // a linha nova já chegou numa tentativa cuja resposta se perdeu: o banco diz que ela existe (409), e está tudo certo
      const d = !ehRpc(op) && op.ins && r.status === 409 ? 'ok' : desfecho(r.status, !!r.error);
      if (d === 'sem-rede') {
        if (!semRede) { semRede = true; avisar(); }
        falhas += 1;
        agendar(esperaDaFila(falhas, r.status)); // tenta de novo sozinha, esperando mais a cada falha; a volta da internet também chama enviar()
        return;
      }
      if (d === 'sem-login') { semLogin = true; avisar(); return; }
      falhas = 0;
      log = log.slice(1);
      tabelasDaOp(op).forEach(t => tocadas.add(t));
      const id = (r.data as { id?: string } | null)?.id;
      if (d === 'ok' && ehRpc(op) && op.cid && id) {
        idReal.set(op.cid, id);
        if (op.min) log = [{ rpc: 'set_completion_minutes', args: { p_completion_id: id, p_minutes: op.min }, casa: op.casa, em: op.em }, ...log];
      }
      if (d === 'recusada') aoRecusar(op, r.error?.message ?? '');
      semRede = false;
      salvar();
    }
  } finally {
    enviando = false;
  }
}

/* as tabelas que a fila mudou desde a última vez que alguém perguntou ('*': uma função que a leitura não conhece) */
export function tirarTocadas() {
  const ts = [...tocadas];
  tocadas.clear();
  return ts;
}

/* depois de entrar de novo */
export function liberarFila() {
  semLogin = false;
  avisar();
  enviar();
}

NetInfo.addEventListener(s => {
  if (s.isConnected && s.isInternetReachable !== false) enviar();
  else if (s.isConnected === false && !semRede) { semRede = true; avisar(); }
});

/* Faixa privada, exclusivamente online, da fila. Nunca grava payload sensível
   no AsyncStorage, nunca usa o contexto de casa e nunca exibe erros brutos.
   O chamador conserva a mesma chave até receber confirmação ou recusa. */
type ArgsVinculo = Omit<Database['public']['Functions']['personal_plan_habit_link']['Args'],'p_goal'|'p_open'> & {p_goal:string|null;p_open:string|null};
type ArgsExcecao = Omit<Database['public']['Functions']['personal_plan_day_override']['Args'],'p_time'|'p_duration'> & {p_time:string|null;p_duration:number|null};
type ArgsLembrete = Omit<Database['public']['Functions']['personal_plan_set_reminders']['Args'],'p_checkin'> & {p_checkin:string|null};
type ArgsPular = Database['public']['Functions']['personal_plan_set_skipped']['Args'];
type ArgsComparar = Omit<Database['public']['Functions']['personal_plan_compare_record']['Args'],'p_undo_of'> & {p_undo_of:string|null};
type ArgsEscala = Omit<Database['public']['Functions']['personal_plan_schedule_link']['Args'],'p_source'> & {p_source:string|null};
type ArgsPlanoPrivado = Database['public']['Functions']['personal_plan_mutate']['Args'] | Database['public']['Functions']['personal_plan_set_favorites']['Args'] | ArgsVinculo | ArgsExcecao | ArgsLembrete | ArgsPular | ArgsComparar | ArgsEscala;
type RespostaPrivada = { estado: 'ok' | 'recusada' | 'incerta'; mensagem: string; resultado?: Json };
let faixaPrivada: Promise<unknown> = Promise.resolve();
export function chamarFuncaoPrivada(args: ArgsPlanoPrivado): Promise<RespostaPrivada> {
  const executar = async (): Promise<RespostaPrivada> => {
    try {
      const s = await supabase.auth.getSession();
      if (s.data.session?.user.id !== args.p_owner) return { estado: 'recusada', mensagem: 'Conta mudou. Abra o plano novamente.' };
      const r = 'p_mapping' in args ? await supabase.rpc('personal_plan_schedule_link',args as Database['public']['Functions']['personal_plan_schedule_link']['Args']) : 'p_before' in args ? await supabase.rpc('personal_plan_compare_record',args as Database['public']['Functions']['personal_plan_compare_record']['Args']) : 'p_skipped' in args ? await supabase.rpc('personal_plan_set_skipped',args) : 'p_checkin' in args ? await supabase.rpc('personal_plan_set_reminders',args as Database['public']['Functions']['personal_plan_set_reminders']['Args']) : 'p_activity' in args ? await supabase.rpc('personal_plan_day_override',args as Database['public']['Functions']['personal_plan_day_override']['Args']) : 'p_favorites' in args ? await supabase.rpc('personal_plan_set_favorites', args) : 'p_series' in args ? await supabase.rpc('personal_plan_habit_link', args as Database['public']['Functions']['personal_plan_habit_link']['Args']) : await supabase.rpc('personal_plan_mutate', args);
      const atual = await supabase.auth.getSession();
      if (atual.data.session?.user.id !== args.p_owner) return { estado: 'incerta', mensagem: 'A sessão mudou. Confira o plano na conta original.' };
      if (!r.error) return { estado: 'ok', mensagem: 'Alteração confirmada.', ...('p_mapping' in args ? {resultado:r.data as Json} : {}) };
      if (r.status === 0 || r.status === 408 || r.status === 429 || r.status >= 500) return { estado: 'incerta', mensagem: 'Sem confirmação do servidor. Tente novamente a mesma operação.' };
      return { estado: 'recusada', mensagem: r.error.code === '40001' ? 'O plano mudou em outro dispositivo. Atualize e tente novamente.' : 'Não foi possível salvar. Confira os dados e a conexão.' };
    } catch {
      return { estado: 'incerta', mensagem: 'Sem confirmação do servidor. Tente novamente a mesma operação.' };
    }
  };
  const tarefa = faixaPrivada.then(executar, executar);
  faixaPrivada = tarefa.then(() => undefined, () => undefined);
  return tarefa;
}
