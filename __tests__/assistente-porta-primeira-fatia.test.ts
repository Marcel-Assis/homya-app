import { criarPortaRpcPrimeiraFatia } from '../src/dados/homya2/portaPrimeiraFatia';
import { criarCasosPrimeiraFatia } from '../src/dados/regras/assistente/casosPrimeiraFatia';

const origem = 'https://tfqhesvkpmleiligoekr.supabase.co';
const chavePublicavel = 'sb_publishable_fixture';
const sessao = {accessToken:'token-ficticio',titularId:'titular-a',sessaoId:'sessao-a'};
const operacaoId = '11111111-1111-4111-8111-111111111111';
const recorte = '22222222-2222-4222-8222-222222222222';
const pedido = {versao:1 as const,tipo:'consultar' as const,inicio:'2026-12-01',fim:'2026-12-31',fuso:'UTC'};
const comando = {versao:1 as const,tipo:'concluir' as const,operacaoId,ref:'t1',revisao:0};
const leitura = {recorte,resposta:{versao:1,inicio:pedido.inicio,fim:pedido.fim,fuso:pedido.fuso,estado:'completo',itens:[]}};
const confirmado = {versao:1,operacaoId,estado:'confirmado',revisao:1};

function preparar() {
  const obterSessao = jest.fn().mockResolvedValue(sessao);
  const transporte = jest.fn().mockResolvedValue({ok:true,json:async()=>leitura});
  const config = {ambiente:'h2' as const,origem,chavePublicavel,identidade:{titularId:sessao.titularId,sessaoId:sessao.sessaoId},obterSessao,transporte};
  const porta = criarPortaRpcPrimeiraFatia(config);
  return {config,porta,obterSessao,transporte,casos:criarCasosPrimeiraFatia(porta)};
}

describe('Transporte isolado H2',()=>{
  test('consulta utiliza RPC fechada e chave publicável, sem titular no envelope',async()=>{
    const {casos,transporte}=preparar();
    expect(await casos.consultar(pedido)).toEqual({ok:true,resultado:{estado:'completo',itens:[]},recorte});
    expect(transporte).toHaveBeenCalledWith(origem+'/rest/v1/rpc/h2_consultar_primeira_fatia',expect.objectContaining({
      method:'POST',headers:{apikey:chavePublicavel,Authorization:'Bearer '+sessao.accessToken,'Content-Type':'application/json'},
      body:JSON.stringify({p:pedido}),redirect:'error',cache:'no-store',
    }));
  });
  test('gravação aprovada conserva UUID e recorte',async()=>{
    const {casos,transporte}=preparar();
    transporte.mockResolvedValueOnce({ok:true,json:async()=>confirmado});
    expect(await casos.executar(comando,true,recorte)).toEqual({ok:true,resultado:{estado:'confirmado',operacaoId,revisao:1}});
    expect(transporte).toHaveBeenCalledWith(origem+'/rest/v1/rpc/h2_executar_primeira_fatia',expect.objectContaining({
      body:JSON.stringify({p:comando,recorte}),
    }));
  });
  test('nega origens H1, arbitrárias, protocolo inseguro e credencial secreta',()=>{
    const {config}=preparar();
    for(const v of [
      {origem:'https://btxhdniugpyfmhtspiqj.supabase.co'}, {origem:origem+'.example.invalid'},
      {origem:'http://tfqhesvkpmleiligoekr.supabase.co'}, {chavePublicavel:'sb_secret_fixture'},
      {chavePublicavel:'legacy-jwt'}, {ambiente:'local' as const},
    ]) expect(()=>criarPortaRpcPrimeiraFatia({...config,...v})).toThrow('Configuração H2 inválida');
    expect(()=>criarPortaRpcPrimeiraFatia({...config,ambiente:'local',origem:'http://127.0.0.1:55321'})).not.toThrow();
  });
  test('sem sessão ou aprovação não chama rede',async()=>{
    const {casos,obterSessao,transporte}=preparar();
    obterSessao.mockResolvedValue(null);
    expect(await casos.consultar(pedido)).toEqual({ok:true,resultado:{estado:'indisponivel'},recorte:null});
    expect(await casos.executar(comando,false,recorte)).toEqual({ok:false,motivo:'aprovacao'});
    expect(transporte).not.toHaveBeenCalled();
  });
  test('sessão diferente antes da chamada impede uso de workspace antigo',async()=>{
    const {casos,obterSessao,transporte}=preparar();
    obterSessao.mockResolvedValue({...sessao,titularId:'outro',sessaoId:'outra'});
    expect(await casos.consultar(pedido)).toEqual({ok:true,resultado:{estado:'indisponivel'},recorte:null});
    expect(transporte).not.toHaveBeenCalled();
  });
  test('troca de sessão descarta leitura mesmo se o servidor responde sucesso',async()=>{
    const {casos,obterSessao}=preparar();
    obterSessao.mockResolvedValueOnce(sessao).mockResolvedValueOnce({...sessao,sessaoId:'outra'});
    expect(await casos.consultar(pedido)).toEqual({ok:true,resultado:{estado:'indisponivel'},recorte:null});
  });
  test('troca de titular ou resposta HTTP inválida deixa escrita indeterminada e sem retry',async()=>{
    const {casos,obterSessao,transporte}=preparar();
    obterSessao.mockResolvedValueOnce(sessao).mockResolvedValueOnce({...sessao,titularId:'outro'});
    transporte.mockResolvedValueOnce({ok:true,json:async()=>confirmado}).mockResolvedValueOnce({ok:false});
    const esperado={ok:true,resultado:{estado:'indeterminado',operacaoId}};
    expect(await casos.executar(comando,true,recorte)).toEqual(esperado);
    expect(transporte).toHaveBeenCalledTimes(1);
    expect(await casos.executar(comando,true,recorte)).toEqual(esperado);
    expect(transporte).toHaveBeenCalledTimes(2);
  });
  test('falha de transporte não expõe detalhe e não repete operação',async()=>{
    const {porta,transporte}=preparar();
    transporte.mockRejectedValueOnce(Error('segredo fictício'));
    await expect(porta.executar(comando,recorte)).rejects.toThrow('Operação H2 indisponível');
    expect(transporte).toHaveBeenCalledTimes(1);
  });
});
