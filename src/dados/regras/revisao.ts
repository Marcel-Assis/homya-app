/* Pedir para outra pessoa ver um gasto ou uma conta (curadoria 18/10 do PWA, ideia 7, como o Monarch; money_review, v143).
   Quem recebe vê o pedido no sino e no Hoje ("Está certo" · "Comentar"); quem pediu vê a resposta e toca em "Ok".
   O que é "Só eu" não se pede, e morando sozinho(a) a linha não aparece. */
import { brl, curto } from '@/lib/datas';
import type { Gasto, Revisao } from './dinheiro';
import type { Conta } from './hoje';

export type TipoRev = 'g' | 'b';
export type OpRev = 'ask' | 'ok' | 'note' | 'seen' | 'cancel';
/* a mesma conta de money_review: o que fica no item depois da operação */
export function revisaoDepois(old: Revisao | null | undefined, op: OpRev, eu: string, x: { to?: string; m?: string | null; note?: string } = {}, agora = new Date().toISOString()): Revisao | null {
  if (op === 'ask') return { by: eu, to: x.to!, at: agora, st: 'ask', ...(x.m ? { m: x.m } : {}) };
  if (op === 'seen' || op === 'cancel' || !old) return null;
  return { ...old, st: op, ans_at: agora, ...(op === 'note' ? { note: String(x.note || '').trim().slice(0, 200) } : {}) };
}
/* o que o pedido diz do item: "Farmácia R$ 47,90", "Luz" */
export const tituloRev = (t: TipoRev, x: Gasto | Conta) => (t === 'g' ? `${x.title} ${brl(Number((x as Gasto).amount))}` : x.title);

/* a linha da janela: o estado do pedido, para quem pediu ou recebeu (null = mostra o "Pedir para … ver") */
export function estadoRev(r: Revisao | null | undefined, eu: string, nome: (id: string) => string) {
  if (!r) return null;
  const quem = nome(r.to === eu ? r.by : r.to);
  return {
    texto: r.st === 'ok' ? `${quem} viu: está certo` : r.st === 'note' ? `${quem} comentou: “${r.note || ''}”` : r.to === eu ? `${quem} pediu para você ver` : `Esperando ${quem} ver`,
    meu: r.by === eu,
    feito: r.st === 'ok',
  };
}

export type PedidoRev = { t: TipoRev; id: string; texto: string; sub: string; quem: string; responder: boolean };
/* no sino e no Hoje: o pedido para você ver (responder) e a resposta ao seu pedido (só o Ok) */
export function pedidosRev(contas: Conta[], gastos: Gasto[], eu: string, nome: (id: string) => string): PedidoRev[] {
  const out: PedidoRev[] = [];
  const ver = (t: TipoRev, x: Gasto | Conta) => {
    const r = x.review;
    if (!r || x.private) return;
    if (r.to === eu && r.st === 'ask')
      out.push({ t, id: x.id, texto: `${nome(r.by)} pediu para você ver: ${tituloRev(t, x)}`, sub: t === 'g' ? `gasto de ${curto((x as Gasto).day)}` : 'conta', quem: r.by, responder: true });
    else if (r.by === eu && (r.st === 'ok' || r.st === 'note'))
      out.push({ t, id: x.id, texto: `${nome(r.to)} ${r.st === 'ok' ? 'viu e está certo' : `comentou: “${r.note || ''}”`}`, sub: tituloRev(t, x), quem: r.to, responder: false });
  };
  gastos.forEach(x => ver('g', x));
  contas.forEach(x => ver('b', x));
  return out;
}
