import { criarPlanoDemonstracao } from '../src/homya2/lab/planoDemonstracao';
import { marcarAtividadePlanoLab, mudarEstadoPlanoLab, registrarIndicadorPlanoLab, type PlanoLab } from '../src/homya2/plugins/planoPessoal';
import { codecPlanoLab } from '../src/homya2/dados/codecPlano';
import { exportarBackupPlanoLab, lerBackupPlanoLab, restaurarBackupPlanoLab } from '../src/homya2/dados/backupPlano';
import { criarArmazenamentoMemoria } from '../src/homya2/dados/memoria';
import { abrirRepositorioLocal } from '../src/homya2/dados/armazenamento';
const dono='lab-demonstracao',id='plano-demo',dia='2026-11-29',agora=new Date(dia+'T15:00:00Z');
const codec=codecPlanoLab(dono,id);
const ativo=()=>{
  const p=criarPlanoDemonstracao(dia)!;
  const a=mudarEstadoPlanoLab(p,{dono,revisao:0,acao:'ativar',confirmado:true})!;
  const b=marcarAtividadePlanoLab(a,{dono,revisao:1,atividade:'ler',dia,feita:false},agora)!;
  return registrarIndicadorPlanoLab(b,{dono,revisao:1,indicador:'paginas',periodo:dia,valor:0},agora)!;
};
describe('codec e recuperação sintética de plano',()=>{
  it('valida e copia histórico preservando zero e desmarcação',()=>{
    const p=ativo(), q=codec.validar(p)!;
    expect(q).toEqual(p); expect(q).not.toBe(p);
    expect(q.registros[0].valor).toBe(0);
    expect(q.marcacoes[0].feita).toBe(false);
    expect(codecPlanoLab('lab-outro',id).validar(p)).toBeNull();
    expect(codecPlanoLab(dono,'outro').validar(p)).toBeNull();
  });
  it('rejeita órfãos, condicionadas, datas impossíveis e duplicatas',()=>{
    const p=ativo();
    for(const m of [{atividade:'condicionada',dia,feita:true},{atividade:'inexistente',dia,feita:true},{atividade:'ler',dia:'2026-02-30',feita:true},{atividade:'ler',dia:'2026-11-28',feita:true},p.marcacoes[0]]) {
      expect(codec.validar({...p,marcacoes:[...p.marcacoes,m]})).toBeNull();
    }
    for(const r of [{indicador:'paginas',periodo:dia,valor:-1},{indicador:'paginas',periodo:dia,valor:1.5},{indicador:'outro',periodo:dia,valor:1},p.registros[0]]) {
      expect(codec.validar({...p,registros:[...p.registros,r]})).toBeNull();
    }
  });
  it('rejeita estados inválidos, campos desconhecidos e histórico em rascunho',()=>{
    const p=ativo();
    expect(codec.validar({...p,extra:true})).toBeNull();
    expect(codec.validar({...p,instalacao:{...p.instalacao,estado:'rascunho'}})).toBeNull();
    expect(codec.validar({...p,instalacao:{...p.instalacao,manifestoVersao:2}})).toBeNull();
    expect(codec.validar({...p,instalacao:{...p.instalacao,revisao:-1}})).toBeNull();
  });
  it('backup exige confirmação, formato e identidade e não confunde modelo compartilhável',()=>{
    const p=ativo();
    expect(exportarBackupPlanoLab(p,dono,id,false)).toBeNull();
    const json=exportarBackupPlanoLab(p,dono,id,true)!;
    expect(lerBackupPlanoLab(json,dono,id)).toEqual(p);
    expect(lerBackupPlanoLab(json,'lab-outro',id)).toBeNull();
    expect(lerBackupPlanoLab(json.replace('"versao":1','"versao":2'),dono,id)).toBeNull();
    expect(lerBackupPlanoLab('{',dono,id)).toBeNull();
  });
  it('restaura em armazenamento novo, pausa plano ativo e não sobrescreve',async()=>{
    const p=ativo(),json=exportarBackupPlanoLab(p,dono,id,true)!;
    const a=criarArmazenamentoMemoria(),r=abrirRepositorioLocal<PlanoLab>(a,dono,'planos',codec);
    expect(await restaurarBackupPlanoLab(a,json,dono,id,false)).toEqual({estado:'invalido'});
    expect(await restaurarBackupPlanoLab(a,json,dono,id,true)).toEqual({estado:'gravado',revisao:1});
    expect(await r.ler(id)).toMatchObject({estado:'encontrado',dados:{instalacao:{estado:'pausado',revisao:2},registros:p.registros,marcacoes:p.marcacoes}});
    expect(await restaurarBackupPlanoLab(a,json,dono,id,true)).toEqual({estado:'conflito'});
    await r.remover(id,1);
    expect(await restaurarBackupPlanoLab(a,json,dono,id,true)).toEqual({estado:'conflito'});
  });
});
