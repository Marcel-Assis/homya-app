import { autorizado, decidir } from '../supabase/functions/revenuecat/regras';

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
