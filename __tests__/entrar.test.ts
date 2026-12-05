/* Entrar ou criar (Gus 02/11: quem nunca usou achava que "Entrar" era o cadastro e era barrado): o erro que é do outro
   caminho devolve o desvio, para a tela oferecer "Criar cadastro com este e-mail" ou "Entrar com este e-mail". */
jest.mock('@/dados/supabase', () => ({ supabase: { auth: { signInWithPassword: jest.fn(), signUp: jest.fn(), getSession: jest.fn(), updateUser: jest.fn() } } }));
import { supabase } from '@/dados/supabase';
import { entrarComSenha, traduzirErro, linkDeRecuperacao, erroDaNovaSenha, salvarSenhaRecuperada, erroDeConfiguracaoDoGoogle } from '../src/dados/entrar';

const mockAuth = supabase.auth as unknown as { signInWithPassword: jest.Mock; signUp: jest.Mock; getSession: jest.Mock; updateUser: jest.Mock };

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


test('recuperação: identifica marcador e código somente em link aceito', () => {
  expect(linkDeRecuperacao('https://homya.app/?recuperar=1&code=abc')).toEqual({codigo:'abc',erro:false});
  expect(linkDeRecuperacao('homya://?recuperar=1&error=access_denied')).toEqual({codigo:null,erro:true});
  expect(linkDeRecuperacao('https://outro.exemplo/?recuperar=1&code=abc')).toBeNull();
  expect(linkDeRecuperacao('homya://?code=oauth')).toBeNull();
});
test('nova senha exige tamanho e confirmação', () => {
  expect(erroDaNovaSenha('abc','abc')).not.toBeNull();
  expect(erroDaNovaSenha('abcdef','abcdefg')).not.toBeNull();
  expect(erroDaNovaSenha('abcdef','abcdef')).toBeNull();
});
test('sessão diferente impede alterar senha de outra conta', async () => {
  mockAuth.getSession.mockResolvedValue({data:{session:{user:{id:'b'}}},error:null});
  expect(await salvarSenhaRecuperada('a','abcdef','abcdef')).toMatchObject({ok:false});
  expect(mockAuth.updateUser).not.toHaveBeenCalled();
});
test('senha válida salva somente na sessão esperada e exige usuário correspondente', async () => {
  mockAuth.getSession.mockResolvedValue({data:{session:{user:{id:'a'}}},error:null});
  mockAuth.updateUser.mockResolvedValue({data:{user:{id:'a'}},error:null});
  expect(await salvarSenhaRecuperada('a','abcdef','abcdef')).toEqual({ok:true});
  expect(mockAuth.updateUser).toHaveBeenCalledWith({password:'abcdef'});
  mockAuth.updateUser.mockResolvedValue({data:{user:{id:'b'}},error:null});
  expect(await salvarSenhaRecuperada('a','abcdef','abcdef')).toMatchObject({ok:false});
});
test('falha no servidor ou rede nunca anuncia senha alterada', async () => {
  mockAuth.getSession.mockResolvedValue({data:{session:{user:{id:'a'}}},error:null});
  mockAuth.updateUser.mockResolvedValueOnce({data:{},error:{message:'network'}});
  expect(await salvarSenhaRecuperada('a','abcdef','abcdef')).toMatchObject({ok:false});
  mockAuth.updateUser.mockRejectedValueOnce(Error('network'));
  expect(await salvarSenhaRecuperada('a','abcdef','abcdef')).toMatchObject({ok:false});
});

test('Google no Android: só o erro de configuração (código 10) cai para o navegador', () => {
  expect(erroDeConfiguracaoDoGoogle({ code: '10' })).toBe(true);
  expect(erroDeConfiguracaoDoGoogle({ code: 10 })).toBe(true);
  expect(erroDeConfiguracaoDoGoogle({ code: 'DEVELOPER_ERROR' })).toBe(true);
  expect(erroDeConfiguracaoDoGoogle({ code: '12501' })).toBe(false);
  expect(erroDeConfiguracaoDoGoogle(null)).toBe(false);
});
