import { criarAdaptadorSqlLab, SQL_CRIAR_LAB, type ConexaoSqlLab, type ExecutorSqlLab } from '../src/homya2/dados/sqliteContrato';
import type { RegistroLocal } from '../src/homya2/dados/armazenamento';
const chave={dono:'lab-a',colecao:'planos',id:'p'};
const registro:RegistroLocal={chave,esquema:1,revisao:1,removido:false,dados:'{"n":0}'};
function fixture(alteracoes=1) {
  const executar=jest.fn(async()=>({alteracoes}));
  const tx:ExecutorSqlLab={executar,primeiro:jest.fn()};
  const conexao:ConexaoSqlLab={primeiro:jest.fn(),executar:jest.fn(),exclusiva:async op=>op(tx)};
  return {conexao,executar,adaptador:criarAdaptadorSqlLab(conexao)};
}
describe('contrato SQL nativo sintético, sem driver real',()=>{
  it('usa chave composta e parâmetros, nunca interpola dados ou chave',async()=>{
    const {adaptador,executar}=fixture();
    expect(SQL_CRIAR_LAB).toContain('PRIMARY KEY(dono,colecao,id)');
    expect(await adaptador.compararEGravar(chave,null,registro)).toBe('gravado');
    expect(executar).toHaveBeenCalledWith(expect.stringContaining('ON CONFLICT'),['lab-a','planos','p',1,1,0,'{"n":0}']);
    await adaptador.compararEGravar(chave,1,{...registro,revisao:2,removido:true,dados:null});
    expect(executar).toHaveBeenLastCalledWith(expect.stringContaining('revisao=? AND esquema=? AND removido=0'),[2,1,null,'lab-a','planos','p',1,1]);
  });
  it('zero alterações significa conflito e falha de commit não é sucesso',async()=>{
    const {adaptador,conexao}=fixture(0);
    expect(await adaptador.compararEGravar(chave,null,registro)).toBe('conflito');
    const erro=criarAdaptadorSqlLab({...conexao,exclusiva:async op=>{await conexao.exclusiva(op);throw Error('commit');}});
    expect(await erro.compararEGravar(chave,null,registro)).toBe('indisponivel');
  });
  it('rejeita dono não sintético e revisão incompatível sem tocar driver',async()=>{
    const {adaptador,executar}=fixture();
    expect(await adaptador.compararEGravar({...chave,dono:'real'},null,registro)).toBe('indisponivel');
    expect(await adaptador.compararEGravar(chave,null,{...registro,revisao:3})).toBe('indisponivel');
    expect(executar).not.toHaveBeenCalled();
  });
  it('diferencia ausência, falha e registro removido',async()=>{
    const {conexao}=fixture();
    const primeiro=jest.mocked(conexao.primeiro);
    primeiro.mockResolvedValueOnce(null).mockRejectedValueOnce(Error('I/O')).mockResolvedValueOnce({...chave,esquema:1,revisao:2,removido:1,dados:null});
    const a=criarAdaptadorSqlLab(conexao);
    expect(await a.ler(chave)).toEqual({estado:'ausente'});
    expect(await a.ler(chave)).toEqual({estado:'indisponivel'});
    expect(await a.ler(chave)).toEqual({estado:'encontrado',registro:{chave,esquema:1,revisao:2,removido:true,dados:null}});
  });
});
