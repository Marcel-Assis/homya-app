/* A avaliação do mês pela IA, nas Análises (Gus 06/12/2026: "pode incluir uma IA pra avaliar e sugerir melhorias nas finanças").
   O app manda o mês já somado (resumoParaIA: a IA não faz conta, só lê) para a rota /chat do homya-mcp com { avaliar }, e volta
   o que está bem, o que pede atenção e até 3 ideias. Gasta 1 pedido da cota. A resposta fica guardada no aparelho por mês e
   por vista: reabrir a tela não gasta outro pedido; "Avaliar de novo" gasta. */
import { supabase } from './supabase';
import { ler, gravar } from '@/lib/guardado';
import { lerUso, type UsoIA } from './chatH2';

export type Avaliacao = { bem: string[]; atencao: string[]; ideias: string[]; em: string };

const limpar = (v: unknown, max: number) =>
  (Array.isArray(v) ? v : [])
    .filter((x): x is string => typeof x === 'string' && !!x.trim())
    .map(x => x.trim().slice(0, 220))
    .slice(0, max);

/** lê o que o servidor mandou; sem nada útil, null */
export function lerAvaliacao(v: unknown, em = new Date().toISOString()): Avaliacao | null {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== 'object') return null;
  const a = { bem: limpar(o.bem, 2), atencao: limpar(o.atencao, 2), ideias: limpar(o.ideias, 3), em };
  return a.bem.length + a.atencao.length + a.ideias.length ? a : null;
}

const chave = (eu: string, k: string, vista: string) => `homya:avaliacao:${eu}:${k}:${vista}`;
export const avaliacaoGuardada = (eu: string, k: string, vista: string) => ler<Avaliacao | null>(chave(eu, k, vista), null);

export type ResultadoDaAvaliacao = { ok: true; a: Avaliacao; uso: UsoIA | null } | { ok: false; erro: string; acabou?: boolean };

export async function avaliarMes(eu: string, k: string, vista: string, resumo: unknown): Promise<ResultadoDaAvaliacao> {
  try {
    const r = await supabase.functions.invoke('homya-mcp/chat', { body: { avaliar: resumo } });
    if (r.error) return { ok: false, erro: 'Não consegui falar com o Homya agora. Confira a internet e tente de novo.' };
    const data = (r.data ?? {}) as Record<string, unknown>;
    const uso = lerUso(data.uso);
    if (data.limite) return { ok: false, erro: 'Os pedidos da IA deste mês acabaram. Voltam no dia 1.', acabou: true };
    const a = lerAvaliacao(data.avaliacao);
    if (!a) return { ok: false, erro: 'A IA não respondeu direito desta vez. Tente de novo.' };
    await gravar(chave(eu, k, vista), a);
    return { ok: true, a, uso };
  } catch {
    return { ok: false, erro: 'Não consegui falar com o Homya agora. Confira a internet e tente de novo.' };
  }
}
