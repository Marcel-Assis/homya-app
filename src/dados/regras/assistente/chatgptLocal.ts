/* Experimento pessoal não comercial. A assinatura e os tokens ficam no runtime local;
   este adaptador recebe exclusivamente uma intenção tipada. Nunca usa a Edge Function como proxy. */
import { Platform } from 'react-native';
import { validarPedido, type Pedido } from '../../../../supabase/functions/assistente/contrato';
import { catalogoCompativel, VERSAO_CATALOGO, type contextoParaIA } from '../../../../supabase/functions/assistente/ia';
export function chatGPTLocalDisponivel(): boolean {
  return __DEV__ && Platform.OS === 'web' && typeof window !== 'undefined' &&
    ['http://127.0.0.1:8081','http://localhost:8081'].includes(window.location.origin);
}
/** Descoberta não envia contexto, não usa assinatura, não grava nada. */
export async function descobrirChatGPTLocal(codigo: string): Promise<void> {
  if (!chatGPTLocalDisponivel() || !/^[0-9a-f]{64}$/.test(codigo)) throw new Error('Pareamento local indisponível.');
  const r = await fetch('http://127.0.0.1:8765/capacidades', {
    method: 'GET', headers: { 'x-homya-pareamento': codigo },
    credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw new Error('Catálogo local indisponível.');
  const resposta: unknown = await r.json();
  if (!catalogoCompativel((resposta as { catalogo?: unknown } | null)?.catalogo)) {
    throw new Error('Atualize o Homya e reinicie a ponte na mesma versão.');
  }
}
export async function consultarChatGPTLocal(contexto: Parameters<typeof contextoParaIA>[0], codigo: string): Promise<Pedido> {
  if (!chatGPTLocalDisponivel() || !/^[0-9a-f]{64}$/.test(codigo)) throw new Error('Pareamento local indisponível.');
  await descobrirChatGPTLocal(codigo);
  const r = await fetch('http://127.0.0.1:8765/interpretar', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-homya-pareamento': codigo, 'x-homya-catalogo': String(VERSAO_CATALOGO) },
    body: JSON.stringify(contexto), credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(125_000),
  });
  if (r.status === 429) throw new Error('Limite do plano ChatGPT atingido.');
  if (!r.ok) throw new Error('A ponte local não confirmou o pedido.');
  const bruto: unknown = await r.json();
  const v = validarPedido((bruto as { pedido?: unknown } | null)?.pedido);
  if (!v.ok) throw new Error('Resposta fora do contrato.');
  return v.pedido;
}
