/* Sentry: liga só no app de verdade e não manda dados da pessoa (src/dados/regras/erros.ts) */
import { migalhaSemDados, semDadosPessoais, sentryLigado } from '@/dados/regras/erros';

describe('sentryLigado', () => {
  it('no celular, fora do desenvolvimento', () => {
    expect(sentryLigado('ios', false, undefined, false)).toBe(true);
    expect(sentryLigado('android', true, undefined, false)).toBe(false);
  });
  it('na web, só em homya.app (o CI e o localhost ficam de fora)', () => {
    expect(sentryLigado('web', false, 'homya.app', false)).toBe(true);
    expect(sentryLigado('web', false, 'localhost', false)).toBe(false);
    expect(sentryLigado('web', false, 'claude-x.homya-app.workers.dev', false)).toBe(false);
  });
  it('nunca nos testes', () => expect(sentryLigado('ios', false, undefined, true)).toBe(false));
});

describe('sem dados da pessoa', () => {
  it('fica só o id da conta e o endereço sem o "?"', () => {
    const e = semDadosPessoais({
      user: { id: 'u1', email: 'a@b.c', ip_address: 'ip-da-pessoa' },
      request: { url: 'https://homya.app/habito/1?x=2', headers: { Authorization: 'Bearer x' }, cookies: 'c' },
    });
    expect(e.user).toEqual({ id: 'u1' });
    expect(e.request).toEqual({ url: 'https://homya.app/habito/1' });
  });
  it('o console sai das migalhas e o pedido perde o filtro', () => {
    expect(migalhaSemDados({ category: 'console', message: 'texto' })).toBeNull();
    expect(migalhaSemDados({ category: 'fetch', data: { url: 'https://x.supabase.co/rest/v1/tasks?title=eq.Pagar', method: 'GET' } })?.data).toEqual({
      url: 'https://x.supabase.co/rest/v1/tasks',
      method: 'GET',
    });
  });
});
