/* Fila de gravação por conta. A primeira operação já tentada fica imutável; ACKs
   e gravações locais pertencem à fila que os originou, nunca à conta atualmente aberta. */
import NetInfo from '@react-native-community/netinfo';
import { ler, gravar } from '@/lib/guardado';
import { solto, supabase, type Funcao, type Tabela } from './supabase';
import type { Database } from './banco.tipos';
import { conflitou, desfecho, ehRpc, enfileirar, esperaDaFila, jaTemAMudanca, novoVisto, semComparar, sessaoSemRede, type Linha, type Op, type OpLinha } from './fila-regras';
import { tabelasDaOp } from './regras/leitura';

type Estado = { pendentes: number; semRede: boolean; semLogin: boolean; semArmazenamento: boolean };
type Ouvinte = (e: Estado) => void;
type AoRecusar = (op: Op, msg: string) => void;
type AoConflitar = (op: OpLinha) => void;
type Fila = {
  uid: string; log: Op[]; pronta: boolean; lendo: Promise<boolean> | null;
  versao: number; salva: number; escrevendo: Promise<boolean> | null;
  semRede: boolean; semLogin: boolean; semArmazenamento: boolean; falhas: number;
  tocadas: Set<string>; idReal: Map<string, string>;
};
const filas = new Map<string, Fila>();
let atual: Fila | null = null;
let enviando: Fila | null = null;
let espera: ReturnType<typeof setTimeout> | null = null;
const ouvintes = new Set<Ouvinte>();
let aoRecusar: AoRecusar = () => {};
let aoConflitar: AoConflitar = () => {};
/* o updated_at que o banco devolveu na última mudança com visto de cada linha (F-027), até a tela reler */
const ultimoVisto = new Map<string, string>();

const chave = (f: Fila) => 'homya-fila-' + f.uid;
const estado = (): Estado => ({
  pendentes: atual?.log.length ?? 0, semRede: atual?.semRede ?? false,
  semLogin: atual?.semLogin ?? false, semArmazenamento: atual?.semArmazenamento ?? false,
});
const avisar = () => ouvintes.forEach(f => f(estado()));
const avisarDa = (f: Fila) => { if (atual === f) avisar(); };
const proteger = (f: Fila) => enviando === f || !!f.log[0]?.tentada;

function agendar(ms = 600) {
  if (espera) clearTimeout(espera);
  espera = setTimeout(() => { espera = null; void enviar(); }, ms);
}

function liberarMemoria(f: Fila) {
  if (atual !== f && enviando !== f && f.pronta && !f.lendo && !f.escrevendo && f.versao === f.salva) filas.delete(f.uid);
}

/* Uma escrita por conta por vez. Versões posteriores nunca são sobrescritas por
   uma promessa antiga. Falha mantém a fila em memória e o selo avisa. */
function persistir(f: Fila): Promise<boolean> {
  if (!f.pronta) return Promise.resolve(false);
  if (f.escrevendo) return f.escrevendo;
  if (f.versao === f.salva) return Promise.resolve(true);
  const tarefa = (async () => {
    while (f.versao !== f.salva) {
      const v = f.versao;
      const snapshot = f.log.length ? f.log.slice() : null;
      let ok = false;
      try { ok = await gravar(chave(f), snapshot); } catch { /* manter em memória */ }
      f.semArmazenamento = !ok;
      if (!ok) {
        avisarDa(f);
        if (atual === f) agendar(15000);
        return false;
      }
      f.salva = v;
      avisarDa(f);
    }
    return true;
  })();
  f.escrevendo = tarefa;
  void tarefa.finally(() => {
    f.escrevendo = null;
    liberarMemoria(f);
  });
  return tarefa;
}

function mudou(f: Fila) {
  f.versao++;
  avisarDa(f);
  if (f.pronta) void persistir(f);
}

function lerFila(f: Fila): Promise<boolean> {
  if (f.pronta) return Promise.resolve(true);
  if (f.lendo) return f.lendo;
  const tarefa = (async () => {
    try {
      // Diferencia armazenamento ilegível de fila vazia; nunca sobrescreve o que não conseguiu ler.
      const guardada = await ler<Op[]>(chave(f), [], true);
      if (!Array.isArray(guardada)) throw Error('fila inválida');
      const novas = f.log;
      f.log = [...guardada, ...novas];
      f.pronta = true;
      f.semArmazenamento = false;
      if (novas.length) mudou(f);
      avisarDa(f);
      return true;
    } catch {
      f.semArmazenamento = true;
      avisarDa(f);
      if (atual === f) agendar(15000);
      return false;
    }
  })();
  f.lendo = tarefa;
  void tarefa.finally(() => { f.lendo = null; liberarMemoria(f); });
  return tarefa;
}

export function ouvirFila(f: Ouvinte) {
  ouvintes.add(f);
  f(estado());
  return () => void ouvintes.delete(f);
}
export const quandoRecusar = (f: AoRecusar) => { aoRecusar = f; };
/* F-027: outra pessoa mudou a mesma linha antes (a dela ficou); o aviso oferece "Usar a minha" (usarAMinha) */
export const quandoConflitar = (f: AoConflitar) => { aoConflitar = f; };

/* A troca é síncrona antes da primeira espera. A leitura tardia pertence à conta
   anterior e não pode substituir a atual. */
export async function carregarFila(id: string | null) {
  if (atual?.uid === id || (!atual && !id)) return;
  const anterior = atual;
  if (espera) clearTimeout(espera);
  espera = null;
  atual = id ? filas.get(id) ?? {
    uid: id, log: [], pronta: false, lendo: null, versao: 0, salva: 0, escrevendo: null,
    semRede: false, semLogin: false, semArmazenamento: false, falhas: 0,
    tocadas: new Set<string>(), idReal: new Map<string, string>(),
  } : null;
  if (anterior) liberarMemoria(anterior);
  avisar();
  if (!atual) return;
  const f = atual;
  filas.set(f.uid, f);
  f.semLogin = false;
  await lerFila(f);
  if (atual === f && f.pronta) agendar(0);
}

function adicionar(op: Op) {
  const f = atual;
  if (!f) { aoRecusar(op, 'Entre de novo antes de salvar.'); return; }
  f.log = enfileirar(f.log, op, proteger(f));
  mudou(f);
  agendar();
}

/* up: a inserção que troca a linha que já existe. visto: o updated_at que a tela tinha (F-027: avisa se outra pessoa mudou antes). */
export function gravarLinha(t: Tabela, m: Linha, op: { ins?: Linha; patch?: Linha; del?: true; up?: string; visto?: string | null }, casa: string | null) {
  const { visto: v, ...resto } = op;
  // a última gravação desta pessoa nesta linha já passou e a tela ainda não releu: compara com o updated_at que o banco devolveu
  // (fica com o mais novo: se a tela já releu uma mudança de outra pessoa, vale a dela). Os dois vêm do banco, no mesmo formato
  const u = ultimoVisto.get(JSON.stringify([t, m]));
  // visto null = a tela viu a linha sem updated_at (nunca editada): também compara (IS NULL); undefined = sem comparar
  const visto = v !== undefined && u && (v === null || new Date(u).getTime() > new Date(v).getTime()) ? u : v;
  adicionar({ t, m, ...resto, ...(resto.patch && visto !== undefined ? { visto } : {}), casa, em: new Date().toISOString() });
}

/* "Usar a minha" no aviso do conflito: grava de novo a mesma mudança, sem comparar */
export function usarAMinha(op: OpLinha) {
  adicionar(semComparar(op));
}

export function chamarFuncao(rpc: Funcao, args: Linha, casa: string | null, extra: { cid?: string } = {}) {
  adicionar({ rpc, args, casa, em: new Date().toISOString(), ...extra });
}

/* Só desfaz localmente o que nunca foi tentado. */
export function tirarDaFila(achar: (op: Op) => boolean) {
  const f = atual;
  if (!f?.pronta) return false;
  const i = f.log.findIndex((o, j) => (j > 0 || !proteger(f)) && achar(o));
  if (i < 0) return false;
  f.log = f.log.filter((_, j) => j !== i);
  mudou(f);
  return true;
}

export function anotarMinutos(cid: string, min: number, casa: string | null) {
  const f = atual;
  if (!f) return;
  const i = f.log.findIndex((o, j) => (j > 0 || !proteger(f)) && ehRpc(o) && o.cid === cid);
  if (i >= 0) {
    f.log = f.log.map((o, j) => j === i ? { ...o, min } : o);
    mudou(f);
    return;
  }
  chamarFuncao('set_completion_minutes', { p_completion_id: f.idReal.get(cid) ?? cid, p_minutes: min }, casa);
}

export const novoId = () =>
  globalThis.crypto?.randomUUID?.() ??
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (Number(c) ^ ((Math.random() * 16) >> (Number(c) / 4))).toString(16));

/* a mesma linha mandada de novo (a resposta da 1ª vez se perdeu): a inserção pelo id que o aparelho criou vira "insere se ainda não
   existe" (ON CONFLICT (id) DO NOTHING). Sem isso, o reenvio de uma conta paga ou de um gasto voltava com "já existe" e a tela
   avisava "não deu para salvar", e a pessoa marcava de novo (IA-085; P0 da avaliação, 12/12/2026). Outra regra única (a mesma
   conta no mesmo mês, por exemplo) continua sendo recusa de verdade. Só no reenvio: na 1ª vez, "já existe" é sempre informação. */
export const reenvioSemDobro = (op: Op, repetida: boolean) =>
  repetida && !ehRpc(op) && !!op.ins && !op.up && Object.keys(op.m).length === 1 && typeof op.m.id === 'string';

async function mandar(op: Op, token: string, repetida = false) {
  if (ehRpc(op)) {
    const q = solto.rpc(op.rpc, op.args);
    if (op.casa) q.setHeader('x-casa', op.casa);
    return q.setHeader('Authorization', 'Bearer ' + token);
  }
  const tab = solto.from(op.t);
  let q;
  if (op.ins && reenvioSemDobro(op, repetida)) q = tab.upsert({ ...op.ins, ...op.m }, { onConflict: 'id', ignoreDuplicates: true });
  else if (op.ins) q = op.up ? tab.upsert({ ...op.ins, ...op.m }, { onConflict: op.up }) : tab.insert({ ...op.ins, ...op.m });
  else if (op.del) q = tab.delete().match(op.m);
  // F-027: compara com o updated_at que a tela tinha (também no reenvio: se voltar sem linha, enviar() confere se a mudança já está lá)
  else if (op.visto !== undefined) {
    const b = tab.update(op.patch ?? {}).match(op.m);
    q = (op.visto === null ? b.is('updated_at', null) : b.eq('updated_at', op.visto)).select('updated_at');
  }
  else q = tab.update(op.patch ?? {}).match(op.m);
  if (op.casa) q.setHeader('x-casa', op.casa);
  return q.setHeader('Authorization', 'Bearer ' + token);
}

export async function enviar() {
  const f = atual;
  if (enviando || !f || f.semLogin) return;
  enviando = f;
  try {
    if (!await lerFila(f) || atual !== f) return;
    // Inclusive quando a fila já esvaziou: confirmar a remoção local antes de encerrar.
    if (!await persistir(f)) return;
    while (atual === f && f.log.length && !f.semLogin) {
      // Marca antes da rede; após resposta perdida, não compactar nem desfazer como se nunca tivesse saído.
      // Já marcada antes desta volta = a operação pode ter chegado ao servidor: o reenvio não pode gravar em dobro.
      const repetida = !!f.log[0].tentada;
      if (!repetida) { f.log[0] = { ...f.log[0], tentada: true }; mudou(f); }
      if (!await persistir(f) || atual !== f) return;
      const op = f.log[0];
      let r: { error: { message: string } | null; status: number; data?: unknown };
      try {
        const { data, error } = await solto.auth.getSession();
        if (atual !== f) return;
        if (sessaoSemRede(error)) throw error; // vai para o "sem rede" abaixo e tenta de novo depois
        if (error || data.session?.user.id !== f.uid || !data.session.access_token) {
          f.semLogin = true; avisarDa(f); return;
        }
        // Não deixar o cliente escolher um token de outra conta após a troca de sessão.
        r = await mandar(op, data.session.access_token, repetida);
        // reenvio sem linha: a 1ª tentativa pode ter gravado (resposta perdida). Se a linha já tem a mudança, não é conflito
        if (repetida && !r.error && conflitou(op, r.data) && !ehRpc(op)) {
          const cols = [...new Set([...Object.keys(op.patch ?? {}), 'updated_at'])].join(',');
          const ql = solto.from(op.t).select(cols).match(op.m).maybeSingle();
          if (op.casa) ql.setHeader('x-casa', op.casa);
          const lida = await ql.setHeader('Authorization', 'Bearer ' + data.session.access_token);
          const linha = lida.data as Record<string, unknown> | null;
          if (!lida.error && jaTemAMudanca(op.patch, linha)) r = { ...r, data: [{ updated_at: linha?.updated_at ?? null }] };
        }
      } catch {
        r = { error: { message: 'sem rede' }, status: 0 };
      }
      const d = desfecho(r.status, !!r.error);
      if (d === 'sem-rede') {
        f.semRede = true; f.falhas++; avisarDa(f);
        if (atual === f) agendar(esperaDaFila(f.falhas, r.status));
        return;
      }
      if (d === 'sem-login') { f.semLogin = true; avisarDa(f); return; }
      f.falhas = 0;
      // 409 não é ACK: pode ser FK/unique de outra linha. Recusar explicitamente e reler.
      f.log = f.log.slice(1);
      tabelasDaOp(op).forEach(t => f.tocadas.add(t));
      const id = (r.data as { id?: string } | null)?.id;
      if (d === 'ok' && ehRpc(op) && op.cid && id) {
        f.idReal.set(op.cid, id);
        if (op.min != null) f.log = [{ rpc: 'set_completion_minutes', args: { p_completion_id: id, p_minutes: op.min }, casa: op.casa, em: op.em }, ...f.log];
        f.log = f.log.map(o => ehRpc(o) && o.rpc === 'set_completion_minutes' && o.args.p_completion_id === op.cid ? { ...o, args: { ...o.args, p_completion_id: id } } : o);
      }
      // F-027: a linha mudou depois que o aparelho a leu: a mudança de quem gravou antes fica; a releitura traz a versão dela
      if (d === 'ok' && conflitou(op, r.data)) {
        if (atual === f && !ehRpc(op)) aoConflitar(op);
      } else if (d === 'ok' && !ehRpc(op) && op.visto !== undefined) {
        const novo = (r.data as { updated_at?: string }[] | null)?.[0]?.updated_at;
        f.log = novoVisto(f.log, op, novo);
        if (novo) ultimoVisto.set(JSON.stringify([op.t, op.m]), novo);
      }
      // Nunca exibir mensagem de erro de outra conta na sessão atual.
      if (d === 'recusada' && atual === f) aoRecusar(op, r.error?.message ?? '');
      f.semRede = false;
      mudou(f);
      if (!await persistir(f)) return;
    }
  } finally {
    enviando = null;
    liberarMemoria(f);
    if (atual && atual !== f) agendar(0);
  }
}

export function tirarTocadas() {
  if (!atual) return [];
  const ts = [...atual.tocadas];
  atual.tocadas.clear();
  return ts;
}

export function liberarFila() {
  if (!atual) return;
  atual.semLogin = false;
  avisar();
  agendar(0);
}

NetInfo.addEventListener(s => {
  if (s.isConnected && s.isInternetReachable !== false) void enviar();
  else if (s.isConnected === false && atual && !atual.semRede) { atual.semRede = true; avisar(); }
});

/* Faixa privada, exclusivamente online, da fila. Nunca grava payload sensível
   no AsyncStorage, nunca usa o contexto de casa e nunca exibe erros brutos.
   O chamador conserva a mesma chave até receber confirmação ou recusa. */
type ArgsVinculo = Omit<Database['public']['Functions']['personal_plan_habit_link']['Args'],'p_goal'|'p_open'> & {p_goal:string|null;p_open:string|null};
type ArgsExcecao = Omit<Database['public']['Functions']['personal_plan_day_override']['Args'],'p_time'|'p_duration'> & {p_time:string|null;p_duration:number|null};
type ArgsLembrete = Omit<Database['public']['Functions']['personal_plan_set_reminders']['Args'],'p_checkin'> & {p_checkin:string|null};
type ArgsPular = Database['public']['Functions']['personal_plan_set_skipped']['Args'];
type ArgsComparar = Omit<Database['public']['Functions']['personal_plan_compare_record']['Args'],'p_undo_of'> & {p_undo_of:string|null};
type ArgsPlanoPrivado = Database['public']['Functions']['personal_plan_mutate']['Args'] | Database['public']['Functions']['personal_plan_set_favorites']['Args'] | ArgsVinculo | ArgsExcecao | ArgsLembrete | ArgsPular | ArgsComparar;
type RespostaPrivada = { estado: 'ok' | 'recusada' | 'incerta'; mensagem: string };
let faixaPrivada: Promise<unknown> = Promise.resolve();
export function chamarFuncaoPrivada(args: ArgsPlanoPrivado): Promise<RespostaPrivada> {
  const executar = async (): Promise<RespostaPrivada> => {
    try {
      const s = await supabase.auth.getSession();
      if (s.data.session?.user.id !== args.p_owner) return { estado: 'recusada', mensagem: 'Conta mudou. Abra o plano novamente.' };
      const r = 'p_before' in args ? await supabase.rpc('personal_plan_compare_record',args as Database['public']['Functions']['personal_plan_compare_record']['Args']) : 'p_skipped' in args ? await supabase.rpc('personal_plan_set_skipped',args) : 'p_checkin' in args ? await supabase.rpc('personal_plan_set_reminders',args as Database['public']['Functions']['personal_plan_set_reminders']['Args']) : 'p_activity' in args ? await supabase.rpc('personal_plan_day_override',args as Database['public']['Functions']['personal_plan_day_override']['Args']) : 'p_favorites' in args ? await supabase.rpc('personal_plan_set_favorites', args) : 'p_series' in args ? await supabase.rpc('personal_plan_habit_link', args as Database['public']['Functions']['personal_plan_habit_link']['Args']) : await supabase.rpc('personal_plan_mutate', args);
      const atual = await supabase.auth.getSession();
      if (atual.data.session?.user.id !== args.p_owner) return { estado: 'incerta', mensagem: 'Você trocou de conta. Confira o plano na conta de antes.' };
      if (!r.error) return { estado: 'ok', mensagem: 'Alteração confirmada.' };
      if (r.status === 0 || r.status === 408 || r.status === 429 || r.status >= 500) return { estado: 'incerta', mensagem: 'O Homya não confirmou a mudança. Tente de novo.' };
      return { estado: 'recusada', mensagem: r.error.code === '40001' ? 'O plano mudou em outro aparelho. Atualize e tente de novo.' : 'Não deu para salvar. Confira o que escreveu e a internet.' };
    } catch {
      return { estado: 'incerta', mensagem: 'O Homya não confirmou a mudança. Tente de novo.' };
    }
  };
  const tarefa = faixaPrivada.then(executar, executar);
  faixaPrivada = tarefa.then(() => undefined, () => undefined);
  return tarefa;
}
