/* Entrar ou criar (Gus 02/11: quem nunca usou achava que "Entrar" era o cadastro e era barrado): o erro que é do outro
   caminho devolve o desvio, para a tela oferecer "Criar cadastro com este e-mail" ou "Entrar com este e-mail". */
jest.mock('@/dados/supabase', () => ({ supabase: { auth: { signInWithPassword: jest.fn(), signUp: jest.fn() } } }));
import { supabase } from '@/dados/supabase';
import { entrarComSenha, traduzirErro } from '../src/dados/entrar';

const mockAuth = supabase.auth as unknown as { signInWithPassword: jest.Mock; signUp: jest.Mock };

beforeEach(() => jest.resetAllMocks());

test('entrar sem cadastro oferece criar com o mesmo e-mail', async () => {
  mockAuth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } });
  const r = await entrarComSenha('entrar', 'ana@exemplo.com', 'abcdef');
  expect(r.desvio).toBe('criar');
  expect(r.erro).toContain('crie o seu cadastro');
});

test('criar com e-mail que já existe oferece entrar (com e sem confirmação de e-mail)', async () => {
  mockAuth.signUp.mockResolvedValue({ data: {}, error: { message: 'User already registered' } });
  expect((await entrarComSenha('criar', 'ana@exemplo.com', 'abcdef')).desvio).toBe('entrar');
  mockAuth.signUp.mockResolvedValue({ data: { user: { id: 'u', identities: [] }, session: null }, error: null });
  expect((await entrarComSenha('criar', 'ana@exemplo.com', 'abcdef')).desvio).toBe('entrar');
});

test('criado com confirmação de e-mail pede para conferir o e-mail', async () => {
  mockAuth.signUp.mockResolvedValue({ data: { user: { id: 'u', identities: [{ id: 'i' }] }, session: null }, error: null });
  expect(await entrarComSenha('criar', 'ana@exemplo.com', 'abcdef')).toEqual({ confirmar: true });
});

test('senha errada não muda de caminho por outro erro', async () => {
  mockAuth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Failed to fetch' } });
  const r = await entrarComSenha('entrar', 'ana@exemplo.com', 'abcdef');
  expect(r.desvio).toBeUndefined();
  expect(traduzirErro('Failed to fetch')).toContain('Sem internet');
});
