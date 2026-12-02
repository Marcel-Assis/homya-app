import { analisarAgendaConversacionalH2,prepararContextoConversacionalH2,revisarRespostaConversacionalH2,instrucoesConversacionaisH2 } from '../src/dados/regras/assistente/contextoConversacionalH2';
import type { ItemOrganizacaoH2 } from '../src/dados/regras/assistente/organizacaoH2';
import type { OcorrenciaVisivelH2 } from '../src/dados/regras/assistente/recorteOcorrenciasH2';
const p={inicio:'2026-12-02',fim:'2026-12-04',fuso:'UTC'},consulta='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const o:OcorrenciaVisivelH2={ref:'o1',titulo:'Título privado',hora:'09:00',dia:p.inicio,origem:p.inicio,estado:'prevista',revisao:0,desfazivel:false};
describe('Contexto conversacional H2 candidato',()=>{
  test('seleção mínima, títulos opcionais, alias sem revisão',()=>{
    const r=prepararContextoConversacionalH2(p,[o],['o1'],false,consulta);
    if(r.estado!=='preparado')throw Error('Contexto');
    const s=instrucoesConversacionaisH2(r.contexto);
    expect(s).not.toContain(o.titulo);expect(s).not.toContain('"o1"');expect(s).not.toContain('"revisao"');
    expect(r.contexto.opcoes[0]).toEqual({ref:'p1',dia:p.inicio,hora:'09:00',estado:'prevista'});
    expect(prepararContextoConversacionalH2(p,[o],['o1','o1'],false,consulta)).toEqual({estado:'invalido'});
    expect(prepararContextoConversacionalH2(p,[o],['o9'],false,consulta)).toEqual({estado:'invalido'});
    expect(prepararContextoConversacionalH2(p,[o],['o1'],true,consulta)).toMatchObject({contexto:{opcoes:[{titulo:o.titulo}]}});
  });
  test('resposta externa só propõe alvo autorizado, sem mutação ou aprovação',()=>{
    const r=prepararContextoConversacionalH2(p,[o],['o1'],false,consulta);
    if(r.estado!=='preparado')throw Error('Contexto');
    const v={versao:1,consulta,acao:'reagendar',ref:'p1',destino:p.fim};
    expect(revisarRespostaConversacionalH2(r,v)).toMatchObject({estado:'revisar',titulo:o.titulo,comando:{ref:'o1',revisao:0,destino:p.fim}});
    for(const extra of [{aprovado:true},{ref:'o1'},{ref:'p2'},{consulta:'outra'},{destino:p.inicio},{destino:'2026-12-05'},{acao:'concluir'},{destino:'2026-02-30'}])expect(revisarRespostaConversacionalH2(r,{...v,...extra})).toEqual({estado:'invalido'});
    expect(revisarRespostaConversacionalH2(r,{versao:1,consulta,acao:'sem_proposta'})).toEqual({estado:'sem_proposta'});
  });
  test('carga conhecida, conflito e prazo sem supor disponibilidade',()=>{
    const b={dia:p.inicio,revisao:0,titulo:'Exemplo',hora:'09:00'};
    const itens:ItemOrganizacaoH2[]=[
      {...b,ref:'v1',tipo:'compromisso',fim:'10:00'},
      {...b,ref:'v2',tipo:'tarefa',estado:'aberta',duracaoMin:30,prioridade:null,avisoMin:null,prazo:'2026-12-01',passosTotal:0,passosFeitos:0},
      {...b,ref:'v3',tipo:'ocorrencia',hora:null,estado:'prevista',origem:p.inicio,duracaoMin:null,prioridade:null,avisoMin:null},
      {...b,ref:'v4',tipo:'tarefa',estado:'concluida',duracaoMin:50,prioridade:null,avisoMin:null,prazo:null,passosTotal:0,passosFeitos:0}
    ];
    expect(analisarAgendaConversacionalH2(p,itens,p.inicio)).toEqual({estado:'analisado',dias:[{dia:p.inicio,minutosConhecidos:90,semEstimativa:1,semHorario:1,pendentes:2,compromissos:1,atrasadas:1,conflitosConhecidos:1}]});
  });
});
