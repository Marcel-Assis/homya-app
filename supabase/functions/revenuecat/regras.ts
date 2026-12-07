// Regras do webhook do RevenueCat, sem Deno nem rede: o que um evento faz com user_plans.
// Testadas em __tests__/revenuecat.test.ts. O index.ts só confere o segredo, chama `decidir` e grava.
// Planos (Gus 06/12/2026, DEC-M-052): Plus Casa e Plus Só Eu. As duas assinaturas dão o direito plus; só as do Casa dão também plus_casa,
// e é por ele que o banco libera a casa toda (user_plans.casa, v202). O pacote pedidos_50 (compra avulsa) soma 50 pedidos à IA no mês.
// No app, appUserID = id do login (src/dados/loja.ts).

export type EventoRC = {
  /** id do evento: o pacote não soma duas vezes quando o RevenueCat entrega de novo */
  id?: string;
  type?: string;
  product_id?: string;
  app_user_id?: string;
  entitlement_ids?: string[] | null;
  expiration_at_ms?: number | null;
  store?: string;
  environment?: string;
  /** TRIAL no período grátis da loja; NORMAL depois da primeira cobrança */
  period_type?: string | null;
};

export type PlanoAtual = { source: string; lifetime: boolean; until?: string | null } | null;

export type Decisao =
  | { acao: 'gravar'; user_id: string; until: string | null; source: 'apple' | 'play'; teste: boolean; casa: boolean }
  | { acao: 'pacote'; user_id: string; evento: string }
  | { acao: 'tirar'; user_id: string }
  | { acao: 'nada'; motivo: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIBERA = new Set([
  'INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE',
  'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT',
]);
export const PACOTE_DE_PEDIDOS = 'pedidos_50';
const LOJA: Record<string, 'apple' | 'play'> = { APP_STORE: 'apple', MAC_APP_STORE: 'apple', PLAY_STORE: 'play' };

export function decidir(ev: EventoRC, atual: PlanoAtual, aceitaSandbox = false): Decisao {
  const uid = ev.app_user_id || '';
  if (!UUID.test(uid)) return { acao: 'nada', motivo: 'pessoa anônima ou id fora do formato' };
  if (ev.environment === 'SANDBOX' && !aceitaSandbox) return { acao: 'nada', motivo: 'compra de teste' };
  // o pacote +50 vale até para quem tem o Plus do admin (não mexe no plano); sem id do evento não dá para evitar somar duas vezes
  if (ev.type === 'NON_RENEWING_PURCHASE' && ev.product_id === PACOTE_DE_PEDIDOS) {
    return ev.id ? { acao: 'pacote', user_id: uid, evento: ev.id } : { acao: 'nada', motivo: 'pacote sem id do evento' };
  }
  // Plano dado pelo admin (ou vitalício) manda: a loja não tira nem encurta
  if (atual && (atual.lifetime || atual.source === 'admin')) return { acao: 'nada', motivo: 'plano dado pelo admin' };
  const source = LOJA[ev.store || ''];
  if (!source) return { acao: 'nada', motivo: 'loja desconhecida' };
  if (ev.type && LIBERA.has(ev.type)) {
    if (!(ev.entitlement_ids || []).includes('plus')) return { acao: 'nada', motivo: 'sem o direito plus' };
    const until = ev.expiration_at_ms ? new Date(ev.expiration_at_ms).toISOString() : null;
    // Reentrega atrasada de um evento antigo não encurta um plano que já vai mais longe
    if (until && atual?.until && Date.parse(atual.until) > ev.expiration_at_ms!) return { acao: 'nada', motivo: 'evento antigo' };
    // no período grátis a IA tem a cota do teste (v200, Gus 06/12/2026); a renovação paga chega como NORMAL e desmarca
    return { acao: 'gravar', user_id: uid, until, source, teste: ev.period_type === 'TRIAL', casa: (ev.entitlement_ids || []).includes('plus_casa') };
  }
  // Cancelar só desliga a renovação: o plano vale até vencer, e o EXPIRATION chega nessa hora.
  // EXPIRATION antigo (reentregue depois de uma renovação) não apaga o plano novo: só tira se o vencimento gravado
  // não passa do vencimento do evento.
  if (ev.type === 'EXPIRATION') {
    if (atual?.until && (!ev.expiration_at_ms || Date.parse(atual.until) > ev.expiration_at_ms)) {
      return { acao: 'nada', motivo: 'expiração antiga: o plano gravado vai mais longe' };
    }
    return { acao: 'tirar', user_id: uid };
  }
  return { acao: 'nada', motivo: `evento ${ev.type || 'sem tipo'} não muda o plano` };
}

// RevenueCat manda o segredo no cabeçalho Authorization (o valor configurado no painel do webhook)
export function autorizado(cabecalho: string | null, segredo: string | undefined): boolean {
  if (!segredo || !cabecalho) return false;
  const recebido = cabecalho.replace(/^Bearer\s+/i, '');
  if (recebido.length !== segredo.length) return false;
  let dif = 0;
  for (let i = 0; i < segredo.length; i++) dif |= recebido.charCodeAt(i) ^ segredo.charCodeAt(i);
  return dif === 0;
}
