import { detectarConflitosPlano, compararIndicadorLocal } from '../src/homya2/inteligencia/detectores';
import { criarPlanoDemonstracao } from '../src/homya2/lab/planoDemonstracao';
import { configurarPlanoLab, mudarEstadoPlanoLab, registrarIndicadorPlanoLab, type PlanoLab } from '../src/homya2/plugins/planoPessoal';
const dono = 'lab-demonstracao', agora = new Date('2026-11-29T15:00:00Z');
const pedido = (p: PlanoLab) => ({ dono, revisao:p.instalacao.revisao });
function ativo(comHorarios = false) {
  const p = criarPlanoDemonstracao('2026-11-01')!;
  const atividades = p.modelo.activities.map(a=> !comHorarios ? a : { ...a,
    time:a.id==='organizar'?'09:00':'09:15', durationMinutes:a.id==='organizar'?30:15 });
  const editado = configurarPlanoLab(p,pedido(p),{...p.modelo,durationDays:30,activities:atividades})!;
  return mudarEstadoPlanoLab(editado,{...pedido(editado),acao:'ativar',confirmado:true})!;
}
function registros(p: PlanoLab, dias: number[], valor: number) {
  return dias.reduce((a,d)=>{
    const dia='2026-11-'+String(d).padStart(2,'0');
    return registrarIndicadorPlanoLab(a,{...pedido(a),indicador:'paginas',periodo:dia,valor},new Date(dia+'T15:00:00Z'))!;
  },p);
}
describe('detectores locais determinísticos',()=>{
  it('detecta sobreposição explícita sem incluir condicionadas nem duração desconhecida',()=>{
    const p=ativo(true);
    expect(detectarConflitosPlano(p,pedido(p),agora)).toMatchObject({
      cobertura:{previstas:2,comIntervalo:2}, conflitos:[{atividades:['organizar','ler'],minutosSobrepostos:15}],
    });
    const sem=ativo();
    expect(detectarConflitosPlano(sem,pedido(sem),agora)).toMatchObject({cobertura:{previstas:2,comIntervalo:0},conflitos:[]});
    expect(detectarConflitosPlano(p,{...pedido(p),dono:'outro'},agora)).toBeNull();
  });
  it('compara apenas semanas encerradas com cobertura mínima e considera zero observado',()=>{
    let p=registros(ativo(),[15,16,17,18,19],0);
    p=registros(p,[22,23,24,25,26],4);
    p=registros(p,[29],99);
    const c=compararIndicadorLocal(p,pedido(p),'paginas',agora);
    expect(c).toMatchObject({estado:'comparavel',cobertura:{atual:5,anterior:5,possiveis:7},atual:{media:4},anterior:{media:0},diferenca:4});
  });
  it('não calcula diferença com pouca cobertura ou dias fora do plano',()=>{
    const p=registros(ativo(),[15,22],4);
    expect(compararIndicadorLocal(p,pedido(p),'paginas',agora)).toMatchObject({estado:'cobertura-insuficiente',motivo:'poucos-registros'});
    const novo=criarPlanoDemonstracao('2026-11-29')!;
    const a=mudarEstadoPlanoLab(novo,{...pedido(novo),acao:'ativar',confirmado:true})!;
    expect(compararIndicadorLocal(a,pedido(a),'paginas',agora)).toMatchObject({estado:'cobertura-insuficiente',motivo:'plano-fora-das-janelas'});
  });
  it('rejeita duplicatas, valores fora da escala e plano pausado',()=>{
    const p=registros(ativo(),[15],1);
    const duplicado={...p,registros:[...p.registros,...p.registros]};
    expect(compararIndicadorLocal(duplicado,pedido(p),'paginas',agora)).toEqual({estado:'invalido'});
    const invalido={...p,registros:[{indicador:'paginas',periodo:'2026-11-15',valor:-1}]};
    expect(compararIndicadorLocal(invalido,pedido(p),'paginas',agora)).toEqual({estado:'invalido'});
    const pausa=mudarEstadoPlanoLab(p,{...pedido(p),acao:'pausar',confirmado:true})!;
    expect(compararIndicadorLocal(pausa,pedido(pausa),'paginas',agora)).toEqual({estado:'indisponivel'});
  });
});
