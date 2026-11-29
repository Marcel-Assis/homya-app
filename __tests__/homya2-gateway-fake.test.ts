import { simularGatewayIA } from '../src/homya2/inteligencia/gatewayFake';
import { iniciarLivroIA } from '../src/homya2/inteligencia/orcamento';
import { criarPlanoDemonstracao } from '../src/homya2/lab/planoDemonstracao';
import { mudarEstadoPlanoLab } from '../src/homya2/plugins/planoPessoal';
const conta='lab-demonstracao',dia='2026-11-29';
const pedido={id:'req1',conta,revisao:1,finalidade:'assistencia' as const,agora:new Date(dia+'T15:00:00Z'),consentimento:true};
const config={permitido:true,maximo:3,limites:{contaDia:10,contaMes:30,globalDia:30,globalMes:100,proativoDia:3,simultaneasConta:1}};
const plano=()=>mudarEstadoPlanoLab(criarPlanoDemonstracao(dia)!,{dono:conta,revisao:0,acao:'ativar',confirmado:true})!;
describe('gateway de IA simulado',()=>{
  it('minimiza contexto, reserva antes de responder e não altera plano',()=>{
    const p=plano(),antes=JSON.stringify(p),simular=jest.fn(()=>({custo:1,proposta:'revisar-registros'}));
    const r=simularGatewayIA(iniciarLivroIA(),config,pedido,p,simular);
    expect(r.estado).toBe('proposta');
    expect(simular).toHaveBeenCalledWith({versao:1,previstas:2,observadas:0,concluidas:0});
    expect(r.livro.reservas[0].real).toBe(1);
    expect(JSON.stringify(p)).toBe(antes);
    expect(simularGatewayIA(r.livro,config,pedido,p,simular).estado).toBe('duplicado');
    expect(simular).toHaveBeenCalledTimes(1);
  });
  it('não consulta sem consentimento, escopo, revisão ou orçamento',()=>{
    const s=jest.fn(),p=plano(),l=iniciarLivroIA();
    expect(simularGatewayIA(l,config,{...pedido,consentimento:false},p,s).estado).toBe('negado');
    expect(simularGatewayIA(l,config,{...pedido,conta:'lab-outro'},p,s).estado).toBe('negado');
    expect(simularGatewayIA(l,config,{...pedido,revisao:0},p,s).estado).toBe('indisponivel');
    expect(simularGatewayIA(l,{...config,maximo:11},pedido,p,s).estado).toBe('limite');
    expect(s).not.toHaveBeenCalled();
  });
  it('mantém reserva em falha desconhecida e bloqueia excesso de custo',()=>{
    const p=plano();
    const r=simularGatewayIA(iniciarLivroIA(),config,pedido,p,()=>{throw Error('falha');});
    expect(r.estado).toBe('pendente');
    expect(r.livro.reservas[0].real).toBeNull();
    expect(simularGatewayIA(r.livro,config,{...pedido,id:'req2'},p).estado).toBe('limite');
    const e=simularGatewayIA(iniciarLivroIA(),config,pedido,p,()=>({custo:4,proposta:'sem-sugestao'}));
    expect(e.estado).toBe('bloqueado');expect(e.livro.bloqueado).toBe(true);
  });
  it('reconcilia gasto observado mesmo quando resposta não segue esquema',()=>{
    const r=simularGatewayIA(iniciarLivroIA(),config,pedido,plano(),()=>({custo:2,proposta:'executar-codigo',extra:'x'}));
    expect(r.estado).toBe('indisponivel');expect(r.livro.reservas[0].real).toBe(2);
  });
});
