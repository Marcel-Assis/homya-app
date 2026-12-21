/* Regras da fila de gravação, sem tela e sem rede (testadas em __tests__/fila.test.ts).
   Como no PWA (queueRow em js/core.js): a tela muda na hora, a gravação entra na fila e sai quando houver internet.
   Duas mudanças na mesma linha, sem uma função do banco no meio, viram uma só. */

import type { Funcao, Tabela } from './supabase';

export type Linha = Record<string, unknown>;
type Base = { casa: string | null; em: string; tentada?: true };
/* visto: o updated_at da linha que o aparelho tinha quando a pessoa mudou (F-027). Com ele, a mudança só vale se ninguém mudou a linha
   depois; se outra pessoa mudou, a dela fica e a pessoa é avisada, com "Usar a minha" (conflitou) */
export type OpLinha = Base & { t: Tabela; m: Linha; ins?: Linha; patch?: Linha; del?: true; up?: string; visto?: string | null };
/* cid: o id da conclusão criada no aparelho (o banco devolve outro); min: o tempo anotado antes de ela chegar */
export type OpRpc = Base & { rpc: Funcao; args: Linha; cid?: string; min?: number };
export type Op = OpLinha | OpRpc;

export const ehRpc = (o: Op): o is OpRpc => 'rpc' in o;
const chave = (o: OpLinha) => JSON.stringify([o.casa, o.t, o.m]);

/* a: a mais antiga, b: a mais nova, da mesma linha. null: as duas se anulam (criada e apagada antes de chegar ao servidor). */
export function juntar(a: OpLinha, b: OpLinha): OpLinha | null {
  if (b.del) return a.ins ? null : { t: a.t, m: a.m, del: true, casa: a.casa, em: b.em };
  if (b.ins) return a.ins ? { ...a, ins: { ...a.ins, ...b.ins }, em: b.em } : { ...b };
  if (a.del) return { ...a };
  if (a.ins) return { ...a, ins: { ...a.ins, ...b.patch }, em: b.em };
  return { ...a, patch: { ...a.patch, ...b.patch }, em: b.em };
}

/* devolve a fila nova (não muda a de entrada); a operação em envio é imutável até a resposta */
export function enfileirar(fila: readonly Op[], op: Op, protegerPrimeira = false): Op[] {
  const nova = fila.slice();
  if (ehRpc(op)) return [...nova, op];
  const k = chave(op);
  for (let i = nova.length - 1; i >= (protegerPrimeira || fila[0]?.tentada ? 1 : 0); i--) {
    const o = nova[i];
    if (ehRpc(o)) break; // depois de uma função do banco a ordem importa: não junta por cima dela
    if (chave(o) === k) {
      const j = juntar(o, op);
      if (j) nova[i] = j;
      else nova.splice(i, 1);
      return nova;
    }
  }
  return [...nova, op];
}

/* F-027, dois moradores mudando a mesma coisa: a mudança com "visto" que voltou sem nenhuma linha (sem erro) achou a linha já mudada
   (ou apagada) por outra pessoa depois que o aparelho a leu */
export const conflitou = (op: Op, data: unknown) => !ehRpc(op) && !!op.patch && op.visto !== undefined && Array.isArray(data) && data.length === 0;
/* depois que uma mudança passa, o banco dá um updated_at novo à linha: as próximas mudanças da MESMA linha que ainda esperam na fila
   passam a comparar com ele (senão a pessoa entraria em conflito com ela mesma) */
export function novoVisto(fila: readonly Op[], feita: Op, updatedAt: string | null | undefined): Op[] {
  if (ehRpc(feita) || !updatedAt) return fila.slice();
  const k = chave(feita);
  return fila.map(o => (!ehRpc(o) && o.visto !== undefined && chave(o) === k ? { ...o, visto: updatedAt } : o));
}
/* reenvio que voltou sem linha: a 1ª tentativa pode ter chegado ao banco (resposta perdida). Se a linha já tem tudo o que a mudança
   pede, foi esta própria pessoa, não conflito. Números e datas podem voltar noutro formato, por isso a comparação é por valor */
const mesmoValor = (a: unknown, b: unknown): boolean => {
  if (JSON.stringify(a) === JSON.stringify(b)) return true;
  if (typeof a === 'number' || typeof b === 'number') return a != null && b != null && Number(a) === Number(b);
  if (typeof a === 'string' && typeof b === 'string') { const x = Date.parse(a), y = Date.parse(b); return !isNaN(x) && x === y; }
  return false;
};
export const jaTemAMudanca = (patch: Linha | undefined, linha: Record<string, unknown> | null | undefined) =>
  !!patch && !!linha && Object.entries(patch).every(([c, v]) => mesmoValor(v, linha[c]));
/* a mesma mudança, agora sem comparar (a pessoa escolheu "Usar a minha") */
export const semComparar = (op: OpLinha): OpLinha => {
  const { visto: _, tentada: __, ...resto } = op;
  return { ...resto, em: new Date().toISOString() };
};

/* a frase do aviso do conflito (F-027), em linguagem simples */
export function fraseDoConflito(op: OpLinha): string {
  const oque = op.t === 'tasks' ? 'esta tarefa' : op.t === 'bills' ? 'esta conta' : 'isto';
  return `Outra pessoa da casa mudou ${oque} antes de você. Ficou a versão dela.`;
}

/* o que fazer com a resposta do servidor */
export type Desfecho = 'ok' | 'sem-rede' | 'sem-login' | 'recusada';
/* a sessão não renovou porque faltou rede (o login venceu com o celular sem sinal): é "sem internet", não "entre de novo";
   o Supabase marca esse erro como AuthRetryableFetchError e não apaga a sessão, que renova sozinha quando a rede volta */
export function sessaoSemRede(erro: { name?: string; status?: number } | null | undefined) {
  return !!erro && (erro.name === 'AuthRetryableFetchError' || (erro.status ?? 0) >= 500 || erro.status === 408 || erro.status === 429);
}

export function desfecho(status: number, erro: boolean): Desfecho {
  if (!erro) return 'ok';
  if (status === 0 || status === 408 || status === 429 || status >= 500) return 'sem-rede'; // tenta de novo depois
  if (status === 401) return 'sem-login'; // espera a pessoa entrar de novo; nada se perde
  return 'recusada'; // o banco disse não (regra, permissão): sai da fila e a pessoa é avisada
}

/* quanto esperar para tentar de novo (curadoria 31/10, contra o "estouro da manada"): se o servidor está ocupado ou fora do ar,
   todos os aparelhos tentando a cada 15 s ao mesmo tempo atrapalham a volta dele. A espera dobra a cada falha seguida
   (15 s, 30 s, 1 min, 2 min, até 5 min) e varia um pouco de aparelho para aparelho; a volta da internet tenta na hora.
   O 429 (muitas gravações seguidas) já começa em 1 min. */
export function esperaDaFila(falhas: number, status: number, sorte = Math.random()) {
  const base = status === 429 ? 60000 : 15000;
  const ms = Math.min(300000, base * 2 ** Math.max(0, falhas - 1));
  return Math.round(ms * (0.8 + 0.4 * sorte));
}

/* a frase do aviso quando o banco recusa uma gravação (heurística 1: a tela volta ao que o banco tem, e a pessoa precisa saber
   por quê). As regras do banco falam em português ("borda ainda não conquistada"): essas vão como estão, depois de
   "Não foi salvo:". O resto (erro técnico, em inglês) vira uma frase só, sem termos internos. */
const DO_BANCO = /[ãõçáéíóúâêô]|\b(ainda|não|só|escolha|limite|precisa)\b/i;
/* recusas que têm explicação simples para a pessoa (a regra única do banco que já diz o que aconteceu) */
const RECUSAS_CONHECIDAS: [RegExp, string][] = [
  /* duas pessoas marcaram a mesma conta no mesmo mês sem internet: vale a primeira que chegou (P0 da avaliação, 12/12/2026) */
  [/bill_payments_bill_id_month_key/, 'Alguém da casa já marcou essa conta neste mês. A tela agora mostra o que vale.'],
  [/sem aceite de dados de saude/, 'Falta o seu aceite para guardar dados de saúde. Abra de novo e toque em Concordo.'],
];
export function fraseDaRecusa(msg: string): string {
  const conhecida = RECUSAS_CONHECIDAS.find(([r]) => r.test(msg));
  if (conhecida) return conhecida[1];
  const m = msg.trim().replace(/\.$/, '');
  if (m && m.length <= 120 && DO_BANCO.test(m) && !/violates|duplicate|syntax|column|relation/i.test(m)) return `Não foi salvo: ${m.charAt(0).toLowerCase()}${m.slice(1)}.`;
  return 'Não deu para salvar uma mudança. Ela voltou ao que estava.';
}

/* a frase do selo: curta, numa linha (o que espera e por quê); sem armazenamento é a exceção, que pede uma ação */
export function fraseDoSelo({ pendentes: n, semLogin, semArmazenamento }: { pendentes: number; semLogin: boolean; semArmazenamento: boolean }) {
  if (semArmazenamento) return 'Não deu para guardar o que você mudou neste celular. Deixe o app aberto.';
  const esperam = n ? `${n} ${n === 1 ? 'mudança espera' : 'mudanças esperam'}` : '';
  if (semLogin) return esperam ? `Entre de novo · ${esperam} o envio` : 'Entre de novo para enviar o que mudou';
  return esperam ? `Sem internet · ${esperam} a conexão` : 'Sem internet · o que mudar fica guardado';
}
