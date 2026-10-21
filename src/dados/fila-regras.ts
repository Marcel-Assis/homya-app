/* Regras da fila de gravação, sem tela e sem rede (testadas em __tests__/fila.test.ts).
   Como no PWA (queueRow em js/core.js): a tela muda na hora, a gravação entra na fila e sai quando houver internet.
   Duas mudanças na mesma linha, sem uma função do banco no meio, viram uma só. */

export type Linha = Record<string, unknown>;
type Base = { casa: string | null; em: string };
export type OpLinha = Base & { t: string; m: Linha; ins?: Linha; patch?: Linha; del?: true; up?: string };
/* cid: o id da conclusão criada no aparelho (o banco devolve outro); min: o tempo anotado antes de ela chegar */
export type OpRpc = Base & { rpc: string; args: Linha; cid?: string; min?: number };
export type Op = OpLinha | OpRpc;

export const ehRpc = (o: Op): o is OpRpc => 'rpc' in o;
const chave = (o: OpLinha) => `${o.t}:${JSON.stringify(o.m)}`;

/* a: a mais antiga, b: a mais nova, da mesma linha. null: as duas se anulam (criada e apagada antes de chegar ao servidor). */
export function juntar(a: OpLinha, b: OpLinha): OpLinha | null {
  if (b.del) return a.ins ? null : { t: a.t, m: a.m, del: true, casa: a.casa, em: b.em };
  if (b.ins) return a.ins ? { ...a, ins: { ...a.ins, ...b.ins }, em: b.em } : { ...b };
  if (a.del) return { ...a };
  if (a.ins) return { ...a, ins: { ...a.ins, ...b.patch }, em: b.em };
  return { ...a, patch: { ...a.patch, ...b.patch }, em: b.em };
}

/* devolve a fila nova (não muda a de entrada) */
export function enfileirar(fila: readonly Op[], op: Op): Op[] {
  const nova = fila.slice();
  if (ehRpc(op)) return [...nova, op];
  const k = chave(op);
  for (let i = nova.length - 1; i >= 0; i--) {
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

/* o que fazer com a resposta do servidor */
export type Desfecho = 'ok' | 'sem-rede' | 'sem-login' | 'recusada';
export function desfecho(status: number, erro: boolean): Desfecho {
  if (!erro) return 'ok';
  if (status === 0 || status === 408 || status === 429 || status >= 500) return 'sem-rede'; // tenta de novo depois
  if (status === 401) return 'sem-login'; // espera a pessoa entrar de novo; nada se perde
  return 'recusada'; // o banco disse não (regra, permissão): sai da fila e a pessoa é avisada
}
