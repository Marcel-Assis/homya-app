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
  /** para o registro em store_events (o funil e a receita do painel) */
  event_timestamp_ms?: number | null;
  is_trial_conversion?: boolean | null;
  price?: number | null;
  price_in_purchased_currency?: number | null;
  currency?: string | null;
  /** TRANSFER: a assinatura passou de uma conta para outra (Restaurar compras em outro login) */
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
};

export type PlanoAtual = { source: string; lifetime: boolean; until?: string | null } | null;

export type Decisao =
  | { acao: 'gravar'; user_id: string; until: string | null; source: 'apple' | 'play'; teste: boolean; casa: boolean }
  | { acao: 'pacote'; user_id: string; evento: string }
  | { acao: 'tirar'; user_id: string }
  | { acao: 'mover'; de: string[]; para: string }
  | { acao: 'nada'; motivo: string };

/* o plano do admin ainda vale (sem data = sem fim) */
const adminVale = (p: NonNullable<PlanoAtual>, agora: number) => !p.until || Date.parse(p.until) > agora;
/* a loja não mexe neste plano: vitalício, ou dado pelo admin e ainda valendo (usado também na transferência, com o plano de quem recebe) */
export const protegido = (p: PlanoAtual | undefined, agora = Date.now()) => !!p && (p.lifetime || (p.source === 'admin' && adminVale(p, agora)));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIBERA = new Set([
  'INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE',
  'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT',
]);
export const PACOTE_DE_PEDIDOS = 'pedidos_50';
const LOJA: Record<string, 'apple' | 'play'> = { APP_STORE: 'apple', MAC_APP_STORE: 'apple', PLAY_STORE: 'play' };

export function decidir(ev: EventoRC, atual: PlanoAtual, aceitaSandbox = false): Decisao {
  // Restaurar compras em outro login (a RevenueCat transfere a assinatura): o plano da loja passa para a conta nova.
  // O evento não traz o vencimento; o index.ts copia a linha da conta de antes (só as de apple/play) e apaga a de lá
  if (ev.type === 'TRANSFER') {
    const para = (ev.transferred_to || []).filter(x => UUID.test(x));
    const de = (ev.transferred_from || []).filter(x => UUID.test(x) && !para.includes(x));
    if (ev.environment === 'SANDBOX' && !aceitaSandbox) return { acao: 'nada', motivo: 'compra de teste' };
    return para.length === 1 && de.length ? { acao: 'mover', de, para: para[0] } : { acao: 'nada', motivo: 'transferência sem as duas contas' };
  }
  const uid = ev.app_user_id || '';
  if (!UUID.test(uid)) return { acao: 'nada', motivo: 'pessoa anônima ou id fora do formato' };
  if (ev.environment === 'SANDBOX' && !aceitaSandbox) return { acao: 'nada', motivo: 'compra de teste' };
  // o pacote +50 vale até para quem tem o Plus do admin (não mexe no plano); sem id do evento não dá para evitar somar duas vezes
  if (ev.type === 'NON_RENEWING_PURCHASE' && ev.product_id === PACOTE_DE_PEDIDOS) {
    return ev.id ? { acao: 'pacote', user_id: uid, evento: ev.id } : { acao: 'nada', motivo: 'pacote sem id do evento' };
  }
  // Plano dado pelo admin (ou vitalício) manda enquanto vale: a loja não tira nem encurta. Vencido, a loja volta a mandar
  // (antes, uma linha do admin vencida travava a compra para sempre; P0 da avaliação, 12/12/2026)
  if (protegido(atual, ev.event_timestamp_ms ?? Date.now())) {
    return { acao: 'nada', motivo: 'plano dado pelo admin' };
  }
  const source = LOJA[ev.store || ''];
  if (!source) return { acao: 'nada', motivo: 'loja desconhecida' };
  if (ev.type && LIBERA.has(ev.type)) {
    if (!(ev.entitlement_ids || []).includes('plus')) return { acao: 'nada', motivo: 'sem o direito plus' };
    const until = ev.expiration_at_ms ? new Date(ev.expiration_at_ms).toISOString() : null;
    // Reentrega atrasada de um evento antigo não encurta um plano que já vai mais longe
    if (until && atual?.until && atual.source !== 'admin' && atual.source !== 'presente' && Date.parse(atual.until) > ev.expiration_at_ms!) return { acao: 'nada', motivo: 'evento antigo' };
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
  // o segredo gravado com ou sem o "Bearer " na frente (o LEIA-ME antigo mandava gravar com ele)
  segredo = segredo?.replace(/^Bearer\s+/i, '');
  if (!segredo || !cabecalho) return false;
  const recebido = cabecalho.replace(/^Bearer\s+/i, '');
  if (recebido.length !== segredo.length) return false;
  let dif = 0;
  for (let i = 0; i < segredo.length; i++) dif |= recebido.charCodeAt(i) ^ segredo.charCodeAt(i);
  return dif === 0;
}

/* a linha de store_events de cada evento autorizado (o funil e a receita do painel leem dela; antes ninguém gravava, e o painel
   mostrava zero mesmo com compras). Só números e nomes da loja, nada da pessoa além do id. null: evento sem id (não dá para
   evitar gravar duas vezes) */
export type LinhaEvento = {
  id: string; user_id: string | null; type: string; period: string | null; conv: boolean; store: string | null; product: string | null;
  price: number | null; currency: string | null; price_usd: number | null; env: string | null; at: string;
};
export function linhaDoEvento(ev: EventoRC, agora = Date.now()): LinhaEvento | null {
  if (!ev.id || !ev.type) return null;
  const uid = ev.app_user_id && UUID.test(ev.app_user_id) ? ev.app_user_id : (ev.transferred_to || []).find(x => UUID.test(x)) ?? null;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  return {
    id: String(ev.id).slice(0, 100),
    user_id: uid,
    type: String(ev.type).slice(0, 40),
    period: ev.period_type ? String(ev.period_type).slice(0, 20) : null,
    conv: !!ev.is_trial_conversion,
    store: ev.store ? String(ev.store).slice(0, 30) : null,
    product: ev.product_id ? String(ev.product_id).slice(0, 100) : null,
    price: num(ev.price_in_purchased_currency),
    currency: ev.currency ? String(ev.currency).slice(0, 3) : null,
    price_usd: num(ev.price),
    env: ev.environment ? String(ev.environment).slice(0, 20) : null,
    at: new Date(num(ev.event_timestamp_ms) ?? agora).toISOString(),
  };
}
