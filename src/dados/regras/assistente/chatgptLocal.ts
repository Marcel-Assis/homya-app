/* Experimento pessoal não comercial. A assinatura e os tokens ficam no runtime local;
   este adaptador recebe exclusivamente uma intenção tipada. Nunca usa a Edge Function como proxy. */
import { Platform } from 'react-native';
import { validarPedido, type Pedido } from '../../../../supabase/functions/assistente/contrato';
import type { contextoParaIA } from '../../../../supabase/functions/assistente/ia';
export function chatGPTLocalDisponivel(): boolean {
  return __DEV__ && Platform.OS === 'web' && typeof window !== 'undefined' &&
    ['http://127.0.0.1:8081','http://localhost:8081'].includes(window.location.origin);
}
export async function consultarChatGPTLocal(contexto: Parameters<typeof contextoParaIA>[0], codigo: string): Promise<Pedido> {
  if (!chatGPTLocalDisponivel() || !/^[0-9a-f]{64}$/.test(codigo)) throw new Error('Pareamento local indisponível.');
  const r = await fetch('http://127.0.0.1:8765/interpretar', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-homya-pareamento': codigo },
    body: JSON.stringify(contexto), credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(125_000),
  });
  if (r.status === 429) throw new Error('Limite do plano ChatGPT atingido.');
  if (!r.ok) throw new Error('A ponte local não confirmou o pedido.');
  const bruto: unknown = await r.json();
  const v = validarPedido((bruto as { pedido?: unknown } | null)?.pedido);
  if (!v.ok) throw new Error('Resposta fora do contrato.');
  return v.pedido;
}
