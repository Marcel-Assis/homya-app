/* Contrato do SDK para a proposta de recuperação. Só dados fictícios e transporte em memória. */
import { AuthClient } from '@supabase/supabase-js';

const urlAuth = 'https://auth.teste.invalid';
const senhaFicticia = (fase: string) => `exemplo-${fase}-sem-credencial-real`;
const pessoa = (id: string) => ({
  id,
  aud: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-11-28T00:00:00Z',
});
const sessao = (id: string) => ({
  access_token: `sessao-teste-${id}`,
  refresh_token: `renovacao-teste-${id}`,
  expires_in: 3600,
  token_type: 'bearer',
  user: pessoa(id),
});
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), {
  status,
  headers: { 'Content-Type': 'application/json', 'X-Supabase-API-Version': '2024-01-01' },
});

function criarAuth(storageKey: string) {
  const transporte = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit?]>();
  const auth = new AuthClient({
    url: urlAuth,
    storageKey,
    fetch: transporte,
    flowType: 'pkce',
    persistSession: false,
    detectSessionInUrl: false,
    autoRefreshToken: false,
  });
  return { auth, transporte };
}

test('recuperação sem verificador PKCE usa sessão separada, inclusive ao atualizar a senha e sair', async () => {
  const app = criarAuth('sessao-do-app-teste');
  const recuperacao = criarAuth('sessao-de-recuperacao-teste');
  app.transporte.mockResolvedValueOnce(resposta(sessao('conta-do-app')));
  recuperacao.transporte
    .mockResolvedValueOnce(resposta(sessao('conta-em-recuperacao')))
    .mockResolvedValueOnce(resposta(pessoa('conta-em-recuperacao')))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));

  const inicio = await app.auth.signInWithPassword({ email: 'conta@teste.invalid', password: senhaFicticia('inicial') });
  expect(inicio.error).toBeNull();
  expect((await recuperacao.auth.getSession()).data.session).toBeNull();
  const resultado = await recuperacao.auth.verifyOtp({ type: 'recovery', token_hash: 'hash-ficticio' });
  expect(resultado.error).toBeNull();
  expect(resultado.data.session?.user.id).toBe('conta-em-recuperacao');

  expect((await recuperacao.auth.updateUser({ password: senhaFicticia('nova') })).error).toBeNull();
  expect((await recuperacao.auth.signOut({ scope: 'local' })).error).toBeNull();

  const [verificar, atualizar, sair] = recuperacao.transporte.mock.calls;
  expect(verificar?.[0]).toBe(`${urlAuth}/verify`);
  expect(JSON.parse(String(verificar?.[1]?.body))).toMatchObject({ type: 'recovery', token_hash: 'hash-ficticio' });
  expect(new Headers(atualizar?.[1]?.headers).get('authorization')).toBe('Bearer sessao-teste-conta-em-recuperacao');
  expect(sair?.[0]).toBe(`${urlAuth}/logout?scope=local`);
  expect((await recuperacao.auth.getSession()).data.session).toBeNull();
  expect((await app.auth.getSession()).data.session?.user.id).toBe('conta-do-app');
  expect(app.transporte).toHaveBeenCalledTimes(1);
});

test('quando Auth rejeita código expirado ou já usado, o SDK mantém a recuperação sem sessão', async () => {
  const { auth, transporte } = criarAuth('sessao-de-recuperacao-expirada-teste');
  transporte.mockResolvedValueOnce(resposta({ code: 'otp_expired', msg: 'Código expirado' }, 403));
  const resultado = await auth.verifyOtp({ type: 'recovery', token_hash: 'hash-expirado-ficticio' });

  expect(resultado.error?.code).toBe('otp_expired');
  expect(resultado.data.session).toBeNull();
  expect((await auth.getSession()).data.session).toBeNull();
  expect((await auth.updateUser({ password: senhaFicticia('nova') })).error).not.toBeNull();
  expect(transporte).toHaveBeenCalledTimes(1);
});
