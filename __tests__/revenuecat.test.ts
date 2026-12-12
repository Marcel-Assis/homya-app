import { autorizado, decidir, linhaDoEvento, protegido } from '../supabase/functions/revenuecat/regras';

const UID = '00000000-0000-4000-a000-00000000000a';
const compra = { type: 'INITIAL_PURCHASE', app_user_id: UID, entitlement_ids: ['plus'], store: 'APP_STORE', expiration_at_ms: Date.UTC(2027, 0, 1) };

describe('webhook do RevenueCat (supabase/functions/revenuecat)', () => {
  it('compra na Apple grava o Plus até o vencimento', () => {
    expect(decidir(compra, null)).toEqual({ acao: 'gravar', user_id: UID, until: '2027-01-01T00:00:00.000Z', source: 'apple', teste: false, casa: false });
  });
  it('o período grátis da loja marca teste (a IA tem a cota do teste); a renovação paga desmarca', () => {
    expect(decidir({ ...compra, period_type: 'TRIAL' }, null)).toMatchObject({ acao: 'gravar', teste: true });
    expect(decidir({ ...compra, type: 'RENEWAL', period_type: 'NORMAL' }, { source: 'apple', lifetime: false })).toMatchObject({ acao: 'gravar', teste: false });
  });
  it('renovação na Play grava com a loja certa', () => {
    expect(decidir({ ...compra, type: 'RENEWAL', store: 'PLAY_STORE' }, { source: 'play', lifetime: false })).toMatchObject({ acao: 'gravar', source: 'play' });
  });
  it('vencer tira o plano; cancelar não (vale até vencer)', () => {
    expect(decidir({ ...compra, type: 'EXPIRATION' }, { source: 'apple', lifetime: false })).toEqual({ acao: 'tirar', user_id: UID });
    expect(decidir({ ...compra, type: 'CANCELLATION' }, { source: 'apple', lifetime: false }).acao).toBe('nada');
  });
  it('evento antigo reentregue não apaga nem encurta o plano renovado', () => {
    const renovado = { source: 'apple', lifetime: false, until: '2027-02-01T00:00:00.000Z' };
    expect(decidir({ ...compra, type: 'EXPIRATION' }, renovado).acao).toBe('nada');
    expect(decidir({ ...compra, type: 'RENEWAL' }, renovado).acao).toBe('nada');
    expect(decidir({ ...compra, type: 'EXPIRATION', expiration_at_ms: Date.UTC(2027, 1, 1) }, renovado).acao).toBe('tirar');
  });
  it('plano dado pelo admin ou vitalício não é mexido pela loja', () => {
    expect(decidir({ ...compra, type: 'EXPIRATION' }, { source: 'admin', lifetime: false }).acao).toBe('nada');
    expect(decidir(compra, { source: 'apple', lifetime: true }).acao).toBe('nada');
  });
  it('ignora anônimo, compra de teste, loja desconhecida e outro direito', () => {
    expect(decidir({ ...compra, app_user_id: '$RCAnonymousID:abc' }, null).acao).toBe('nada');
    expect(decidir({ ...compra, environment: 'SANDBOX' }, null).acao).toBe('nada');
    expect(decidir({ ...compra, environment: 'SANDBOX' }, null, true).acao).toBe('gravar');
    expect(decidir({ ...compra, store: 'STRIPE' }, null).acao).toBe('nada');
    expect(decidir({ ...compra, entitlement_ids: ['outro'] }, null).acao).toBe('nada');
  });
  it('só aceita o segredo certo no Authorization', () => {
    expect(autorizado('Bearer abc123', 'abc123')).toBe(true);
    expect(autorizado('abc123', 'abc123')).toBe(true);
    expect(autorizado('Bearer abc124', 'abc123')).toBe(false);
    expect(autorizado(null, 'abc123')).toBe(false);
    expect(autorizado('Bearer ', undefined)).toBe(false);
    expect(autorizado('Bearer abc123', 'Bearer abc123')).toBe(true);
    expect(autorizado('Bearer ', 'Bearer ')).toBe(false);
  });
});

describe('planos novos no webhook (DEC-M-052, v202)', () => {
  it('o Casa traz plus_casa e libera a casa; o Só Eu, só a pessoa', () => {
    expect(decidir({ ...compra, entitlement_ids: ['plus', 'plus_casa'] }, null)).toMatchObject({ acao: 'gravar', casa: true });
    expect(decidir({ ...compra, entitlement_ids: ['plus'] }, null)).toMatchObject({ acao: 'gravar', casa: false });
  });
  it('o pacote +50 soma pedidos, uma vez por evento, até com o Plus do admin', () => {
    const pacote = { type: 'NON_RENEWING_PURCHASE', app_user_id: UID, product_id: 'pedidos_50', store: 'APP_STORE', entitlement_ids: [], id: 'ev-9' };
    expect(decidir(pacote, null)).toEqual({ acao: 'pacote', user_id: UID, evento: 'ev-9' });
    expect(decidir(pacote, { source: 'admin', lifetime: true })).toMatchObject({ acao: 'pacote' });
    expect(decidir({ ...pacote, id: undefined }, null)).toMatchObject({ acao: 'nada' });
  });
  it('a compra na loja troca o presente de 14 dias', () => {
    expect(decidir(compra, { source: 'presente', lifetime: false, until: '2026-12-20T00:00:00.000Z' })).toMatchObject({ acao: 'gravar' });
  });
});

/* P0 da avaliação crítica (12/12/2026): a cobrança de ponta a ponta */
describe('compra, renovação, cancelamento, restauração e expiração', () => {
  const OUTRO = '00000000-0000-4000-a000-00000000000b';
  it('o plano do admin vencido não trava mais a compra na loja; o que ainda vale, sim', () => {
    expect(decidir(compra, { source: 'admin', lifetime: false, until: '2026-01-01T00:00:00.000Z' }).acao).toBe('gravar');
    expect(decidir({ ...compra, event_timestamp_ms: Date.UTC(2026, 11, 12) }, { source: 'admin', lifetime: false, until: '2027-03-31T00:00:00.000Z' }).acao).toBe('nada');
    expect(decidir({ ...compra, event_timestamp_ms: Date.UTC(2027, 3, 1) }, { source: 'admin', lifetime: false, until: '2027-03-31T00:00:00.000Z' }).acao).toBe('gravar');
  });
  it('restaurar compras em outro login passa o plano da conta de antes para a nova', () => {
    const t = { type: 'TRANSFER', store: 'APP_STORE', transferred_from: [UID], transferred_to: [OUTRO] };
    expect(decidir(t, null)).toEqual({ acao: 'mover', de: [UID], para: OUTRO });
    expect(decidir({ ...t, transferred_from: ['$RCAnonymousID:x'] }, null).acao).toBe('nada');
    expect(decidir({ ...t, transferred_to: [UID], transferred_from: [UID] }, null).acao).toBe('nada');
  });
  it('na transferência, o plano vitalício ou do admin de quem recebe não é trocado (achado do Codex no #453)', () => {
    const fs = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string };
    const idx = fs.readFileSync(process.cwd() + '/supabase/functions/revenuecat/index.ts', 'utf8');
    expect(idx).toMatch(/eq\("user_id", d\.para\)/);
    expect(idx).toMatch(/!protegido\(dele\)/);
    expect(protegido({ source: 'apple', lifetime: true })).toBe(true);
    expect(protegido({ source: 'admin', lifetime: false, until: null })).toBe(true);
    expect(protegido({ source: 'admin', lifetime: false, until: '2026-01-01T00:00:00.000Z' }, Date.UTC(2026, 11, 12))).toBe(false);
    expect(protegido({ source: 'play', lifetime: false, until: '2099-01-01T00:00:00.000Z' })).toBe(false);
    expect(protegido(null)).toBe(false);
  });
  it('voltar a renovar (desfazer o cancelamento) grava de novo até o vencimento', () => {
    expect(decidir({ ...compra, type: 'UNCANCELLATION' }, { source: 'apple', lifetime: false })).toMatchObject({ acao: 'gravar' });
  });
  it('problema no cartão não tira o plano na hora (a loja dá um prazo; a expiração chega depois)', () => {
    expect(decidir({ ...compra, type: 'BILLING_ISSUE' }, { source: 'play', lifetime: false }).acao).toBe('nada');
  });
  it('todo evento vira uma linha de store_events com o preço da moeda da compra e em dólar', () => {
    const l = linhaDoEvento({ ...compra, id: 'ev-1', period_type: 'NORMAL', price: 4.4, price_in_purchased_currency: 24.9, currency: 'BRL', environment: 'PRODUCTION', event_timestamp_ms: Date.UTC(2026, 11, 12), product_id: 'plus_mes' });
    expect(l).toEqual({ id: 'ev-1', user_id: UID, type: 'INITIAL_PURCHASE', period: 'NORMAL', conv: false, store: 'APP_STORE', product: 'plus_mes', price: 24.9, currency: 'BRL', price_usd: 4.4, env: 'PRODUCTION', at: '2026-12-12T00:00:00.000Z' });
    expect(linhaDoEvento({ ...compra, id: undefined })).toBeNull();
    expect(linhaDoEvento({ id: 'ev-2', type: 'TRANSFER', transferred_to: [OUTRO], transferred_from: [UID] })?.user_id).toBe(OUTRO);
    expect(linhaDoEvento({ id: 'ev-3', type: 'RENEWAL', app_user_id: '$RCAnonymousID:x' })?.user_id).toBeNull();
  });
});
