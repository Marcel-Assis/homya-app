/* Google no site e no PWA (Marcel 31/12/2026): a página do Google abre pelo homya.app e nunca pelo endereço do Supabase. */
jest.mock('@/dados/supabase', () => ({ supabase: { auth: { signInWithIdToken: jest.fn() } } }));
import { supabase } from '@/dados/supabase';
import { enderecoDoGoogle, entrarComVoltaDoGoogle } from '@/dados/entrarWeb';
import { lerVolta } from '@/dados/voltaDoGoogle';

const ida = JSON.stringify({ state: 's1', cru: 'n1', quando: 1000 });
const entrar = (supabase.auth as unknown as { signInWithIdToken: jest.Mock }).signInWithIdToken;
beforeEach(() => jest.resetAllMocks());

test('o endereço do Google volta para o homya.app e não cita o Supabase', () => {
  const u = new URL(enderecoDoGoogle('https://homya.app/', 's1', 'resumo'));
  expect(u.host).toBe('accounts.google.com');
  expect(u.searchParams.get('redirect_uri')).toBe('https://homya.app/');
  expect(u.searchParams.get('response_type')).toBe('id_token');
  expect(u.searchParams.get('nonce')).toBe('resumo');
  expect(u.href).not.toContain('supabase');
});

test('a volta só vale para o pedido deste navegador e no prazo', () => {
  expect(lerVolta('#state=s1&id_token=tok', ida, 2000)).toEqual({ token: 'tok', cru: 'n1' });
  expect(lerVolta('#state=outro&id_token=tok', ida, 2000)).toBeNull();
  expect(lerVolta('#state=s1&id_token=tok', null, 2000)).toBeNull();
  expect(lerVolta('#state=s1&id_token=tok', 'quebrado', 2000)).toBeNull();
  expect(lerVolta('#access_token=x', ida, 2000)).toBeNull();
  expect(lerVolta('#state=s1&id_token=tok', ida, 1000 + 11 * 60000)).toEqual({ erro: 'falhou' });
});

test('desistir no Google não mostra erro; outra falha mostra', async () => {
  expect(lerVolta('#state=s1&error=access_denied', ida, 2000)).toEqual({ erro: 'cancelou' });
  expect(await entrarComVoltaDoGoogle({ erro: 'cancelou' })).toEqual({});
  expect((await entrarComVoltaDoGoogle({ erro: 'falhou' })).erro).toContain('Google');
  expect(entrar).not.toHaveBeenCalled();
});

test('o token vai ao Supabase com o nonce cru', async () => {
  entrar.mockResolvedValue({ error: null });
  expect(await entrarComVoltaDoGoogle({ token: 'tok', cru: 'n1' })).toEqual({});
  expect(entrar).toHaveBeenCalledWith({ provider: 'google', token: 'tok', nonce: 'n1' });
  entrar.mockResolvedValue({ error: { message: 'x' } });
  expect((await entrarComVoltaDoGoogle({ token: 'tok', cru: 'n1' })).erro).toBeTruthy();
});
