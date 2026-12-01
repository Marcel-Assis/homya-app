import { criarCasosPrimeiraFatia } from '../src/dados/regras/assistente/casosPrimeiraFatia';

const recorte = '22222222-2222-4222-8222-222222222222';
const operacaoId = '11111111-1111-4111-8111-111111111111';
const consulta = {versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-31',fuso:'UTC'};
const resposta = {versao:1,inicio:consulta.inicio,fim:consulta.fim,fuso:consulta.fuso,estado:'completo',itens:[]};
const concluir = {versao:1,tipo:'concluir',operacaoId,ref:'t1',revisao:0};
const criar = {versao:1,tipo:'criar',operacaoId,titulo:' Ler ',dia:'2026-12-01',hora:null};

function preparar() {
  const porta = { consultar:jest.fn().mockResolvedValue({recorte,resposta}),
    executar:jest.fn().mockResolvedValue({versao:1,operacaoId,estado:'confirmado',revisao:1}) };
  return {porta,casos:criarCasosPrimeiraFatia(porta)};
}

describe('Casos de uso da primeira fatia',()=>{
  test('consulta válida entrega projeção validada e recorte separado',async()=>{
    const {porta,casos}=preparar();
    expect(await casos.consultar(consulta)).toEqual({ok:true,resultado:{estado:'completo',itens:[]},recorte});
    expect(porta.consultar).toHaveBeenCalledWith(consulta);
    expect(porta.executar).not.toHaveBeenCalled();
  });
  test('entrada inválida e comando na leitura não chegam à porta',async()=>{
    const {porta,casos}=preparar();
    expect(await casos.consultar({...consulta,versao:2})).toEqual({ok:false,motivo:'versao'});
    expect(await casos.consultar(concluir)).toEqual({ok:false,motivo:'formato'});
    expect(porta.consultar).not.toHaveBeenCalled();
  });
  test('leitura com recorte inválido, resposta inválida ou falha não vira vazio confirmado',async()=>{
    const {porta,casos}=preparar();
    const esperado={ok:true,resultado:{estado:'indisponivel'},recorte:null};
    porta.consultar.mockResolvedValueOnce({recorte:'t1',resposta})
      .mockResolvedValueOnce({recorte,resposta:{...resposta,versao:2}})
      .mockResolvedValueOnce({recorte,resposta,extra:true}).mockRejectedValueOnce(Error('rede'));
    for(let i=0;i<4;i++)expect(await casos.consultar(consulta)).toEqual(esperado);
  });
  test('escrita exige aprovação, comando válido e recorte nas edições',async()=>{
    const {porta,casos}=preparar();
    expect(await casos.executar(concluir,false,recorte)).toEqual({ok:false,motivo:'aprovacao'});
    expect(await casos.executar(concluir,true)).toEqual({ok:false,motivo:'recorte'});
    expect(await casos.executar(concluir,true,'t1')).toEqual({ok:false,motivo:'recorte'});
    expect(await casos.executar(consulta,true,recorte)).toEqual({ok:false,motivo:'formato'});
    expect(await casos.executar({...concluir,owner:'outro'},true,recorte)).toEqual({ok:false,motivo:'formato'});
    expect(await casos.executar(criar,true,recorte)).toEqual({ok:false,motivo:'recorte'});
    expect(porta.executar).not.toHaveBeenCalled();
  });
  test('criação normalizada sem recorte e revisão inicial zero',async()=>{
    const {porta,casos}=preparar();
    porta.executar.mockResolvedValueOnce({versao:1,operacaoId,estado:'confirmado',revisao:0});
    expect(await casos.executar(criar,true)).toEqual({ok:true,resultado:{estado:'confirmado',operacaoId,revisao:0}});
    expect(porta.executar).toHaveBeenCalledWith({...criar,titulo:'Ler'},null);
  });
  test('edição delega replay ao adaptador atômico, preservando UUID e recorte',async()=>{
    const {porta,casos}=preparar();
    const esperado={ok:true,resultado:{estado:'confirmado',operacaoId,revisao:1}};
    expect(await casos.executar(concluir,true,recorte)).toEqual(esperado);
    expect(await casos.executar(concluir,true,recorte)).toEqual(esperado);
    expect(porta.executar.mock.calls).toEqual([[concluir,recorte],[concluir,recorte]]);
    // O mock não prova replay persistido: prova que não há novo ID nem pré-checagem local que bloqueie replay.
  });
  test('falha de transporte e confirmação divergente preservam resultado incerto, sem retry',async()=>{
    const {porta,casos}=preparar();
    porta.executar.mockRejectedValueOnce(Error('timeout')).mockResolvedValueOnce({versao:1,operacaoId,estado:'confirmado',revisao:2});
    const esperado={ok:true,resultado:{estado:'indeterminado',operacaoId}};
    expect(await casos.executar(concluir,true,recorte)).toEqual(esperado);
    expect(porta.executar).toHaveBeenCalledTimes(1);
    expect(await casos.executar(concluir,true,recorte)).toEqual(esperado);
    expect(porta.executar).toHaveBeenCalledTimes(2);
  });
  test('conflito, recusa e pendência do servidor são preservados',async()=>{
    const {porta,casos}=preparar();
    for(const estado of ['conflito','recusado','pendente']){
      porta.executar.mockResolvedValueOnce({versao:1,operacaoId,estado});
      expect(await casos.executar(concluir,true,recorte)).toEqual({ok:true,resultado:{estado,operacaoId}});
    }
  });
});
