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
  const controle=criarControleOcorrenciasH2({aprovar,executar},novo);
  const revisar=()=>controle.revisar(pedido,periodo,resposta,rec);
  return {controle,aprovar,executar,novo,revisar};
}
describe('Controle candidato de ocorrências H2',()=>{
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
