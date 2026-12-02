import {entradaTemporariaH1,verificarAcessoH1} from '../src/dados/acessoTemporarioH1';
const sessao={access_token:'fixture-token',user:{id:'fixture-uid'}};
const resposta=(status:number,body:unknown)=>({status,json:async()=>body}) as Response;
test('somente web do domínio original e build explícito',()=>{
  expect(entradaTemporariaH1('true','web','https://homya.app')).toBe(true);
  for(const [flag,p,o] of [['false','web','https://homya.app'],['true','web','https://lab.homya.app'],['true','ios','https://homya.app'],['true','web','https://homya.app.evil.invalid']]){
    expect(entradaTemporariaH1(flag,p,o)).toBe(false);
  }
});
test('valida token e identidade, nunca e-mail fornecido pelo cliente',async()=>{
  const transporte=jest.fn().mockResolvedValue(resposta(200,{permitido:true,uid:'fixture-uid'}));
  expect(await verificarAcessoH1(sessao,transporte)).toBe('permitido');
  expect(transporte).toHaveBeenCalledWith('/__homya/h1/autorizar',expect.objectContaining({method:'POST',headers:{Authorization:'Bearer fixture-token',Accept:'application/json'},redirect:'error',cache:'no-store'}));
  transporte.mockResolvedValue(resposta(200,{permitido:true,uid:'outra'}));
  expect(await verificarAcessoH1(sessao,transporte)).toBe('negado');
  transporte.mockResolvedValue(resposta(403,{}));expect(await verificarAcessoH1(sessao,transporte)).toBe('negado');
  transporte.mockResolvedValue(resposta(503,{}));expect(await verificarAcessoH1(sessao,transporte)).toBe('indisponivel');
  transporte.mockRejectedValue(Error('rede'));expect(await verificarAcessoH1(sessao,transporte)).toBe('indisponivel');
});
