import { criarControleOcorrenciasH2 } from '../src/dados/regras/assistente/controleOcorrenciasH2';
const op='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', rec='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-07',fuso:'UTC'};
const item={ref:'o1',origem:periodo.inicio,dia:periodo.inicio,estado:'prevista',revisao:0,desfazivel:false};
const resposta={versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[item]};
const pedido={versao:1,acao:'concluir',ref:'o1',revisao:0};
const confirmado={versao:1,operacaoId:op,estado:'confirmado',revisao:1};
function montar(){
  const aprovar=jest.fn(async (_:unknown):Promise<unknown>=>'aprovada');
  const executar=jest.fn(async (_:string):Promise<unknown>=>confirmado);
  const novo=jest.fn(()=>op);
  const encerrarTentativa=jest.fn(async (_:string):Promise<unknown>=>({versao:1,operacaoId:op,estado:'recusado'}));
  const consultarRecibo=jest.fn(async (_:string):Promise<unknown>=>({versao:1,operacaoId:op,estado:'pendente'}));
  let salvo:unknown=null;
  const diario={ler:jest.fn(async()=>salvo),reservar:jest.fn(async (v:unknown)=>{if(salvo!==null){return false;} salvo=v;return true;}),
    finalizar:jest.fn(async (_:string)=>{salvo=null;return true;})};
  const controle=criarControleOcorrenciasH2({aprovar,executar,consultarRecibo,encerrarTentativa},novo,diario);
  const revisar=()=>controle.revisar(pedido,periodo,resposta,rec);
  return {controle,aprovar,executar,novo,revisar,consultarRecibo,diario,encerrarTentativa};
}
describe('Controle candidato de ocorrências H2',()=>{
  test('reserva antes da rede; novo controlador recupera recibo sem nova escrita',async()=>{
    const {controle,aprovar,executar,revisar,consultarRecibo,diario,encerrarTentativa}=montar();
    executar.mockRejectedValueOnce(new Error('rede'));
    const r=revisar();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    expect(await controle.confirmar(r.geracao)).toMatchObject({estado:'indeterminado'});
    expect(diario.reservar.mock.invocationCallOrder[0]).toBeLessThan(aprovar.mock.invocationCallOrder[0]);
    controle.encerrar();
    consultarRecibo.mockResolvedValueOnce(confirmado);
    const segundo=criarControleOcorrenciasH2({aprovar,executar,consultarRecibo,encerrarTentativa},()=>op,diario);
    expect(await segundo.repetir()).toMatchObject({estado:'confirmado'});
    expect(aprovar).toHaveBeenCalledTimes(1);
    expect(executar).toHaveBeenCalledTimes(1);
    expect(diario.finalizar).toHaveBeenCalledWith(op);
  });
  test('falha do diário impede rede; recibo inválido não autoriza retry',async()=>{
    const {controle,aprovar,executar,revisar,diario,consultarRecibo}=montar();
    diario.reservar.mockRejectedValueOnce(new Error('quota'));
    const r=revisar();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    expect(await controle.confirmar(r.geracao)).toEqual({estado:'diario_indisponivel'});
    expect(aprovar).not.toHaveBeenCalled();
    const novo=revisar();
    if(novo.estado!=='revisar') throw new Error('Revisão esperada');
    executar.mockRejectedValueOnce(new Error('rede'));
    await controle.confirmar(novo.geracao);
    consultarRecibo.mockResolvedValueOnce({estado:'confirmado'});
    expect(await controle.repetir()).toMatchObject({estado:'indeterminado'});
    expect(aprovar).toHaveBeenCalledTimes(1);
  });
  test('revisar não escreve; somente gesto atual usa cópia canônica',async()=>{
    const {controle,aprovar,executar,revisar}=montar();
    const r=revisar();
    expect(aprovar).not.toHaveBeenCalled();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    r.anterior.ref='o99';
    expect(await controle.confirmar(r.geracao)).toMatchObject({estado:'confirmado'});
    expect(aprovar).toHaveBeenCalledWith({operacaoId:op,recorte:rec,ref:'o1',revisao:0,acao:'concluir',destino:null});
    expect(executar).toHaveBeenCalledWith(op);
    expect(await controle.confirmar(r.geracao)).toEqual({estado:'obsoleto'});
  });
  test('proposta nova invalida anterior; campos da IA não aprovam',async()=>{
    const {controle,aprovar,revisar}=montar();
    const r=revisar(); revisar();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    expect(await controle.confirmar(r.geracao)).toEqual({estado:'obsoleto'});
    expect(controle.revisar({...pedido,aprovado:true},periodo,resposta,rec)).toEqual({estado:'invalido'});
    expect(aprovar).not.toHaveBeenCalled();
  });
  test('falha incerta preserva UUID e exige retry explícito',async()=>{
    const {controle,aprovar,executar,novo,revisar}=montar();
    executar.mockRejectedValueOnce(new Error('rede'));
    const r=revisar();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    expect(await controle.confirmar(r.geracao)).toEqual({estado:'indeterminado',operacaoId:op});
    expect(revisar()).toEqual({estado:'ocupado'});
    expect(await controle.repetir()).toMatchObject({estado:'confirmado'});
    expect(novo).toHaveBeenCalledTimes(1);
    expect(aprovar.mock.calls[0]).toEqual(aprovar.mock.calls[1]);
  });
  test('aprovação recusada nunca chama executor',async()=>{
    const {controle,aprovar,executar,revisar}=montar();
    aprovar.mockResolvedValueOnce('recusado');
    const r=revisar();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    expect(await controle.confirmar(r.geracao)).toMatchObject({estado:'recusado'});
    expect(executar).not.toHaveBeenCalled();
  });
  test('sessão anterior: recibo de encerramento libera diário sem executar novamente',async()=>{
    const {controle,aprovar,executar,revisar,diario,encerrarTentativa}=montar();
    executar.mockRejectedValueOnce(new Error('rede'));
    const r=revisar();if(r.estado!=='revisar')throw Error('Revisão');
    await controle.confirmar(r.geracao);
    aprovar.mockResolvedValueOnce('recusado');
    encerrarTentativa.mockResolvedValueOnce({estado:'recusado'}); // recibo incompleto
    expect(await controle.repetir()).toMatchObject({estado:'indeterminado'});
    expect(diario.finalizar).not.toHaveBeenCalled();
    aprovar.mockResolvedValueOnce('recusado');
    expect(await controle.repetir()).toMatchObject({estado:'recusado'});
    expect(diario.finalizar).toHaveBeenCalledWith(op);
    expect(executar).toHaveBeenCalledTimes(1);
  });
  test('resposta de revisão errada não confirma; encerramento bloqueia',async()=>{
    const {controle,executar,revisar}=montar();
    executar.mockResolvedValueOnce({...confirmado,revisao:2});
    const r=revisar();
    if(r.estado!=='revisar') throw new Error('Revisão esperada');
    expect(await controle.confirmar(r.geracao)).toMatchObject({estado:'indeterminado'});
    controle.encerrar();
    expect(await controle.repetir()).toEqual({estado:'ocupado'});
  });
});
