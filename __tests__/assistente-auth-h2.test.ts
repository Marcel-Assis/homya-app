import { identificarSessaoH2, criarAuthH2 } from '../src/dados/homya2/authH2';
import { createClient } from '@supabase/supabase-js';
jest.mock('@supabase/supabase-js',()=>({createClient:jest.fn()}));

const usuario='11111111-1111-4111-8111-111111111111';
const sessao='22222222-2222-4222-8222-222222222222';
const claims={role:'authenticated',is_anonymous:false,sub:usuario,session_id:sessao,exp:Date.now()/1000+3600};
const config={ambiente:'h2' as const,origem:'https://tfqhesvkpmleiligoekr.supabase.co',chavePublicavel:'sb_publishable_fixture'};
function fixture() {
  const auth={signInWithPassword:jest.fn().mockResolvedValue({error:null}),getSession:jest.fn().mockResolvedValue({data:{session:{user:{id:usuario},access_token:'fixture'}},error:null}),
    getClaims:jest.fn().mockResolvedValue({data:{claims},error:null}),signOut:jest.fn().mockResolvedValue({error:null})};
  (createClient as jest.Mock).mockReturnValue({auth});
  return auth;
}
beforeEach(()=>jest.clearAllMocks());
test('claims verificados exigem identidade, sessão e validade',()=>{
  expect(identificarSessaoH2(claims,usuario,'fixture')).toEqual({titularId:usuario,sessaoId:sessao,accessToken:'fixture'});
  for(const patch of [{role:'anon'},{is_anonymous:true},{sub:sessao},{session_id:null},{exp:0}]){
    expect(identificarSessaoH2({...claims,...patch},usuario,'fixture')).toBeNull();
  }
});
test('cliente H2 separado sem persistência e sem aceitar origem H1',()=>{
  fixture();
  expect(()=>criarAuthH2({...config,origem:'https://btxhdniugpyfmhtspiqj.supabase.co'})).toThrow();
  expect(createClient).not.toHaveBeenCalled();
  criarAuthH2(config);
  expect(createClient).toHaveBeenCalledWith(config.origem,config.chavePublicavel,expect.objectContaining({
    auth:expect.objectContaining({persistSession:false,detectSessionInUrl:false,storageKey:'homya-2-auth-memoria-h2'}),
  }));
});
test('login verifica o JWT, logout encerra a instância',async()=>{
  const auth=fixture();
  const h=criarAuthH2(config);
  expect(await h.criarWorkspace()).toBeNull();
  expect(await h.entrar('fixture@example.invalid','fixture')).toBe(true);
  expect(auth.getClaims).toHaveBeenCalledWith('fixture');
  expect(await h.sair()).toBe(true);
  expect(auth.signOut).toHaveBeenCalledWith({scope:'local'});
  expect(await h.criarWorkspace()).toBeNull();
  expect(await h.entrar('fixture@example.invalid','fixture')).toBe(false);
});
test('JWT inválido após login não libera sessão',async()=>{
  const auth=fixture();
  auth.getClaims.mockResolvedValueOnce({data:null,error:Error('inválido')});
  const h=criarAuthH2(config);
  expect(await h.entrar('fixture@example.invalid','fixture')).toBe(false);
  expect(await h.criarWorkspace()).toBeNull();
  expect(auth.signOut).toHaveBeenCalledWith({scope:'local'});
});
