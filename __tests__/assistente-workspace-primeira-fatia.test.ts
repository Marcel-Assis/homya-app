import { criarWorkspacePrimeiraFatia } from '../src/dados/homya2/workspacePrimeiraFatia';
import { criarCasosPrimeiraFatia } from '../src/dados/regras/assistente/casosPrimeiraFatia';

const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-31',fuso:'UTC'};
const recorte='22222222-2222-4222-8222-222222222222';
const op='11111111-1111-4111-8111-111111111111';
const item={tipo:'tarefa',ref:'t1',titulo:'Ler',dia:'2026-12-01',hora:null,estado:'aberta',revisao:0};
const resposta={versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[item]};
const concluir={tipo:'concluir' as const,ref:'t1',revisao:0};
function preparar() {
  const porta={consultar:jest.fn().mockResolvedValue({recorte,resposta}),executar:jest.fn().mockResolvedValue({versao:1,operacaoId:op,estado:'confirmado',revisao:1})};
  const novoId=jest.fn(()=>op);
  return {porta,novoId,w:criarWorkspacePrimeiraFatia(criarCasosPrimeiraFatia(porta),novoId)};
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
});
