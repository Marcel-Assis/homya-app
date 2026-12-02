import { resolverEntradaLabH2 } from '@/dados/homya2/entradaLabH2';

const base={plataforma:'web',origemPagina:'https://lab.homya.app',ativacao:'true',chavePublicavel:'sb_publishable_fixture',agora:new Date('2026-12-02T01:30:00Z')};
test('entrada fechada por padrão e só no host privado exato',()=>{
  for(const patch of [{ativacao:undefined},{ativacao:'false'},{ativacao:'TRUE'},{origemPagina:'https://homya.app'},{origemPagina:'https://lab.homya.app.evil.invalid'},{origemPagina:'http://lab.homya.app'},{plataforma:'ios'},{chavePublicavel:undefined},{chavePublicavel:'sb_secret_fixture'},{chavePublicavel:'jwt-legado'}]){
    expect(resolverEntradaLabH2({...base,...patch})).toBeNull();
  }
});
test('configuração fixa projeto H2 e usa data civil de São Paulo',()=>{
  expect(resolverEntradaLabH2(base)).toEqual({habilitado:true,config:{ambiente:'h2',origem:'https://tfqhesvkpmleiligoekr.supabase.co',chavePublicavel:'sb_publishable_fixture'},inicio:'2026-12-01',fim:'2026-12-31',fuso:'America/Sao_Paulo'});
});
test('janela inclusiva atravessa ano e fevereiro bissexto',()=>{
  expect(resolverEntradaLabH2({...base,agora:new Date('2026-12-31T18:00:00Z')})).toMatchObject({inicio:'2026-12-31',fim:'2027-01-30'});
  expect(resolverEntradaLabH2({...base,agora:new Date('2028-02-01T12:00:00Z')})).toMatchObject({inicio:'2028-02-01',fim:'2028-03-02'});
  expect(resolverEntradaLabH2({...base,agora:new Date(NaN)})).toBeNull();
});
