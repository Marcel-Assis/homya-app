import { criarControleSeriesH2 } from '../src/dados/regras/assistente/controleSeriesH2';
import { validarRecorteSeriesH2 } from '../src/dados/regras/assistente/recorteSeriesH2';
import { type ResultadoMutacaoPrimeiraFatia } from '../src/dados/regras/assistente/primeiraFatia';
const hoje='2026-12-01',op='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',rec='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const dados={titulo:'Estudar',primeira:hoje,ate:null,hora:'09:00',fuso:'UTC',regra:{tipo:'dias',intervalo:1},duracaoMin:30,prioridade:'alta',avisoMin:15};
const periodo={versao:1,tipo:'consultar',inicio:hoje,fim:'2026-12-03',fuso:'UTC'};
const recorte={recorte:rec,resposta:{versao:1,inicio:hoje,fim:periodo.fim,fuso:'UTC',estado:'completo',itens:[{...dados,ref:'s1',revisao:0}]}};
const criar={versao:2,tipo:'criar_serie',...dados};
const editar={...criar,tipo:'substituir_serie',ref:'s1',revisao:0,primeira:'2026-12-02',aPartirDe:'2026-12-02'};
function montar(){
  let salvo:unknown=null;
  const diario={ler:jest.fn(async()=>salvo),reservar:jest.fn(async(v:unknown)=>{if(salvo!==null){return false;} salvo=v;return true;}),
    finalizar:jest.fn(async(_id:string)=>{salvo=null;return true;})};
  const confirmado={estado:'confirmado',operacaoId:op,revisao:0} as const;
  const porta={confirmarSerie:jest.fn(async(_v:unknown,_h:unknown,_o:string,_r:string|null):Promise<ResultadoMutacaoPrimeiraFatia>=>confirmado),
    consultarReciboSerie:jest.fn(async(_id:string):Promise<unknown>=>({versao:1,operacaoId:op,estado:'pendente'}))};
  return {diario,porta,controle:criarControleSeriesH2(porta,diario,()=>op)};
}
describe('Controle séries H2 candidato',()=>{
  test('recorte válido e revisão não escrita',async()=>{
    const {controle,porta,diario}=montar();
    expect(validarRecorteSeriesH2(periodo,recorte)).toMatchObject({estado:'completo'});
    const r=controle.revisar(editar,hoje,periodo,recorte);
    if(r.estado!=='revisar')throw new Error('Revisão');
    expect(porta.confirmarSerie).not.toHaveBeenCalled();
    expect(await controle.confirmar(r.geracao)).toMatchObject({estado:'confirmado'});
    expect(diario.reservar.mock.invocationCallOrder[0]).toBeLessThan(porta.confirmarSerie.mock.invocationCallOrder[0]);
    expect(porta.confirmarSerie).toHaveBeenCalledWith(editar,hoje,op,rec);
  });
  test('alvo obsoleto e nova proposta invalidam gesto anterior',async()=>{
    const {controle,porta}=montar();
    expect(controle.revisar({...editar,revisao:1},hoje,periodo,recorte)).toEqual({estado:'obsoleto'});
    const r=controle.revisar(criar,hoje,periodo,null);
    if(r.estado!=='revisar')throw new Error('Revisão');
    controle.revisar(criar,hoje,periodo,null);
    expect(await controle.confirmar(r.geracao)).toEqual({estado:'obsoleto'});
    expect(porta.confirmarSerie).not.toHaveBeenCalled();
  });
  test('falha de rede preserva operação e novo controlador consulta recibo',async()=>{
    const {controle,porta,diario}=montar();
    porta.confirmarSerie.mockRejectedValueOnce(new Error('rede'));
    const r=controle.revisar(criar,hoje,periodo,null);
    if(r.estado!=='revisar')throw new Error('Revisão');
    expect(await controle.confirmar(r.geracao)).toMatchObject({estado:'indeterminado'});
    controle.encerrar();
    porta.consultarReciboSerie.mockResolvedValueOnce({versao:1,operacaoId:op,estado:'confirmado',revisao:0});
    expect(await criarControleSeriesH2(porta,diario,()=>op).repetir()).toMatchObject({estado:'confirmado'});
    expect(porta.confirmarSerie).toHaveBeenCalledTimes(1);
  });
});
