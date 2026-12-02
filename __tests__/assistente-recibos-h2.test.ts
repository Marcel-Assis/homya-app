import { criarConsultaRecibosH2 } from '../src/dados/regras/assistente/recibosH2';
import { criarPortaRpcRecibosH2, ORIGEM_H2 } from '../src/dados/homya2/portaPrimeiraFatia';

const a={operacaoId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',criadoEm:'2026-12-02T10:00:00.123455Z',tipo:'criar',estado:'confirmado',revisao:0};
const b={...a,operacaoId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',criadoEm:'2026-12-02T10:00:00.123456Z'};
const pedido={versao:1,limite:1,cursor:null};
const resposta={versao:1,estado:'mais',recibos:[b]};
const c={criadoEm:b.criadoEm,operacaoId:b.operacaoId};
const sessao={accessToken:'fixture',titularId:'a',sessaoId:'s'};
function preparar(){
  const obterSessao=jest.fn().mockResolvedValue(sessao);
  const transporte=jest.fn().mockResolvedValue({ok:true,json:async()=>resposta});
  const config={ambiente:'h2' as const,origem:ORIGEM_H2,chavePublicavel:'sb_publishable_fixture',identidade:sessao,obterSessao,transporte};
  return {obterSessao,transporte,config,consultar:criarConsultaRecibosH2(criarPortaRpcRecibosH2(config))};
}
describe('Recibos H2: leitura histórica candidata',()=>{
  test('RPC fechada, cursor preserva microssegundos e não revela credenciais',async()=>{
    const {consultar,transporte}=preparar();
    expect(await consultar(pedido)).toEqual({estado:'mais',recibos:[b],proximo:c});
    expect(transporte).toHaveBeenCalledWith(ORIGEM_H2+'/rest/v1/rpc/h2_recibos_tarefas',expect.objectContaining({body:JSON.stringify({p:pedido}),redirect:'error',cache:'no-store'}));
  });
  test('página seguinte preserva precisão e aceita desempate por UUID',async()=>{
    const {consultar,transporte}=preparar();
    const anterior={...a,criadoEm:b.criadoEm};
    transporte.mockResolvedValueOnce({ok:true,json:async()=>({...resposta,estado:'completo',recibos:[anterior]})});
    expect(await consultar({...pedido,cursor:c})).toEqual({estado:'completo',recibos:[anterior],proximo:null});
  });
  test('entrada inválida não chama rede',async()=>{
    const {consultar,transporte}=preparar();
    for(const p of [{...pedido,limite:51},{...pedido,limite:0},{...pedido,titular:'a'},{...pedido,cursor:{...c,criadoEm:'2026-02-30T10:00:00.000000Z'}},{...pedido,cursor:{...c,criadoEm:'2026-12-02T10:00:00.123Z'}}]) expect(await consultar(p)).toEqual({estado:'invalido'});
    expect(transporte).not.toHaveBeenCalled();
  });
  test('página fora de ordem, duplicada ou acima do limite é indisponível',async()=>{
    const {consultar,transporte}=preparar();
    for(const r of [{...resposta,recibos:[a,b]},{...resposta,recibos:[b,b]},{...resposta,estado:'mais',recibos:[]},{...resposta,recibos:[a,b,b]}]){
      transporte.mockResolvedValueOnce({ok:true,json:async()=>r});
      expect(await consultar({...pedido,limite:2})).toEqual({estado:'indisponivel'});
    }
    expect(await consultar({...pedido,cursor:c})).toEqual({estado:'indisponivel'});
  });
  test('não aceita campos privados, revisão incompatível ou estado não terminal',async()=>{
    const {consultar,transporte}=preparar();
    for(const r of [{...b,fingerprint:'x'},{...b,titulo:'x'},{...b,estado:'pendente'},{...b,revisao:1},{...b,tipo:'concluir'},{...b,estado:'conflito'}]){
      transporte.mockResolvedValueOnce({ok:true,json:async()=>({...resposta,recibos:[r]})});
      expect(await consultar(pedido)).toEqual({estado:'indisponivel'});
    }
  });
  test('recusa e conflito não têm revisão; vazio confirmado é diferente de falha',async()=>{
    const {consultar,transporte}=preparar();
    const r={operacaoId:a.operacaoId,criadoEm:a.criadoEm,tipo:'concluir',estado:'conflito'};
    transporte.mockResolvedValueOnce({ok:true,json:async()=>({versao:1,estado:'completo',recibos:[r]})});
    expect(await consultar(pedido)).toEqual({estado:'completo',recibos:[r],proximo:null});
    transporte.mockResolvedValueOnce({ok:true,json:async()=>({versao:1,estado:'completo',recibos:[]})});
    expect(await consultar(pedido)).toEqual({estado:'completo',recibos:[],proximo:null});
    transporte.mockRejectedValueOnce(Error('segredo'));
    expect(await consultar(pedido)).toEqual({estado:'indisponivel'});
  });
  test('acesso negado distinguível, sem retry ou corpo de erro',async()=>{
    const {consultar,transporte}=preparar();const json=jest.fn();
    transporte.mockResolvedValueOnce({ok:false,status:403,json});
    expect(await consultar(pedido)).toEqual({estado:'acesso_negado'});
    expect(json).not.toHaveBeenCalled();expect(transporte).toHaveBeenCalledTimes(1);
  });
  test('troca de sessão invalida resposta e sessão ausente impede rede',async()=>{
    const {consultar,transporte,obterSessao}=preparar();
    obterSessao.mockResolvedValueOnce(sessao).mockResolvedValueOnce({...sessao,sessaoId:'outro'});
    expect(await consultar(pedido)).toEqual({estado:'indisponivel'});
    obterSessao.mockResolvedValue(null);
    expect(await consultar(pedido)).toEqual({estado:'indisponivel'});
    expect(transporte).toHaveBeenCalledTimes(1);
  });
  test('recusa origem H1 e segredo mesmo para consulta histórica',()=>{
    const {config}=preparar();
    expect(()=>criarPortaRpcRecibosH2({...config,origem:'https://btxhdniugpyfmhtspiqj.supabase.co'})).toThrow('Configuração H2 inválida');
    expect(()=>criarPortaRpcRecibosH2({...config,chavePublicavel:'sb_secret_fixture'})).toThrow('Configuração H2 inválida');
  });
});
