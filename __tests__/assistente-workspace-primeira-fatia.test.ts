import type { DiarioH2, TentativaH2 } from '../src/dados/homya2/diarioH2';
import { criarWorkspacePrimeiraFatia } from '../src/dados/homya2/workspacePrimeiraFatia';
import { criarCasosPrimeiraFatia } from '../src/dados/regras/assistente/casosPrimeiraFatia';

const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-31',fuso:'UTC'};
const recorte='22222222-2222-4222-8222-222222222222';
const op='11111111-1111-4111-8111-111111111111';
const item={tipo:'tarefa',ref:'t1',titulo:'Ler',dia:'2026-12-01',hora:null,estado:'aberta',revisao:0};
const resposta={versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[item]};
const concluir={tipo:'concluir' as const,ref:'t1',revisao:0};
function memoria():DiarioH2 {
  let pendente:TentativaH2|null=null;
  return {
    ler:async()=>pendente,
    reservar:async t=>{
      if(pendente) { return false; }
      pendente=t;
      return true;
    },
    finalizar:async id=>{
      if(pendente&&pendente.pedido.operacaoId!==id) { return false; }
      pendente=null;
      return true;
    },
  };
}
function preparar(diario:DiarioH2=memoria()) {
  const porta={consultar:jest.fn().mockResolvedValue({recorte,resposta}),executar:jest.fn().mockResolvedValue({versao:1,operacaoId:op,estado:'confirmado',revisao:1})};
  const novoId=jest.fn(()=>op);
  return {porta,novoId,w:criarWorkspacePrimeiraFatia(criarCasosPrimeiraFatia(porta),novoId,diario)};
}
describe('Workspace funcional isolado H2',()=>{
  test('carrega projeção real sem expor recorte',async()=>{
    const {w}=preparar();
    expect(w.snapshot().leitura).toBe('inicial');
    const s=await w.consultar(periodo);
    expect(s).toEqual({leitura:'completo',operacao:'nenhuma',itens:[item],ocupado:false,precisaRepetir:false});
  });
  test('recusa edição obsoleta, não aprovada e compromisso',async()=>{
    const {w,porta,novoId}=preparar();
    await w.consultar(periodo);
    await w.alterar(concluir,false);
    expect((await w.alterar({...concluir,revisao:1},true)).operacao).toBe('conflito');
    expect((await w.alterar({...concluir,ref:'c1'},true)).operacao).toBe('conflito');
    expect(porta.executar).not.toHaveBeenCalled();
    expect(novoId).not.toHaveBeenCalled();
  });
  test('após confirmação consulta de novo, não inventa estado',async()=>{
    const {w,porta}=preparar();
    await w.consultar(periodo);
    porta.consultar.mockResolvedValueOnce({recorte,resposta:{...resposta,itens:[{...item,estado:'concluida',revisao:1}]}});
    const s=await w.alterar(concluir,true);
    expect(s.operacao).toBe('confirmado');
    expect(s.itens[0]).toMatchObject({estado:'concluida',revisao:1});
    expect(porta.consultar).toHaveBeenCalledTimes(2);
  });
  test('timeout bloqueia nova escrita; repetição explícita conserva envelope e recorte',async()=>{
    const {w,porta,novoId}=preparar();
    await w.consultar(periodo);
    porta.executar.mockRejectedValueOnce(Error('rede'));
    const s=await w.alterar(concluir,true);
    expect(s).toMatchObject({operacao:'indeterminado',precisaRepetir:true,itens:[item]});
    await w.alterar({tipo:'criar',titulo:'Outra',dia:'2026-12-01',hora:null},true);
    await w.repetir(false);
    expect(porta.executar).toHaveBeenCalledTimes(1);
    expect((await w.repetir(true)).operacao).toBe('confirmado');
    expect(porta.executar.mock.calls[1]).toEqual(porta.executar.mock.calls[0]);
    expect(novoId).toHaveBeenCalledTimes(1);
  });
  test('consulta indisponível limpa recorte e não parece vazio confirmado',async()=>{
    const {w,porta}=preparar();
    await w.consultar(periodo);
    porta.consultar.mockRejectedValueOnce(Error('rede'));
    expect(await w.consultar(periodo)).toMatchObject({leitura:'indisponivel',itens:[]});
    await w.alterar(concluir,true);
    expect(porta.executar).not.toHaveBeenCalled();
  });
  test('toques simultâneos não disparam segunda operação',async()=>{
    const {w,porta}=preparar();
    await w.consultar(periodo);
    const primeira=w.alterar(concluir,true);
    expect(w.snapshot().ocupado).toBe(true);
    await w.alterar(concluir,true);
    await primeira;
    expect(porta.executar).toHaveBeenCalledTimes(1);
  });
  test('recarga restaura sem reenviar; repetição conserva UUID',async()=>{
    const diario=memoria();const a=preparar(diario);
    await a.w.consultar(periodo);a.porta.executar.mockRejectedValueOnce(Error('rede'));
    await a.w.alterar(concluir,true);
    const b=preparar(diario);expect((await b.w.consultar(periodo)).precisaRepetir).toBe(true);
    expect(b.porta.executar).not.toHaveBeenCalled();
    await b.w.repetir(true);
    expect(b.porta.executar.mock.calls[0]).toEqual(a.porta.executar.mock.calls[0]);
    expect(b.novoId).not.toHaveBeenCalled();expect(await diario.ler()).toBeNull();
  });
  test('falha de reserva bloqueia rede',async()=>{
    const diario=memoria();diario.reservar=async()=>{throw Error('quota');};
    const {w,porta}=preparar(diario);await w.consultar(periodo);
    expect((await w.alterar(concluir,true)).operacao).toBe('diario_indisponivel');
    expect(porta.executar).not.toHaveBeenCalled();
  });
  test('registro corrompido não equivale a vazio',async()=>{
    const diario=memoria();diario.ler=async()=>({pedido:{},recorte:null});
    const {w,porta}=preparar(diario);await w.consultar(periodo);
    expect((await w.alterar(concluir,true)).operacao).toBe('diario_indisponivel');
    expect(porta.executar).not.toHaveBeenCalled();
  });
  test('duas instâncias disputam reserva; somente uma envia',async()=>{
    const diario=memoria();const a=preparar(diario);const b=preparar(diario);
    await Promise.all([a.w.consultar(periodo),b.w.consultar(periodo)]);
    a.porta.executar.mockRejectedValueOnce(Error('rede'));
    await Promise.all([a.w.alterar(concluir,true),b.w.alterar(concluir,true)]);
    expect(a.porta.executar.mock.calls.length+b.porta.executar.mock.calls.length).toBe(1);
  });
});
