import { validarOrganizacaoH2,resumirCargaOrganizacaoH2 } from '../src/dados/regras/assistente/organizacaoH2';
const q={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-02',fuso:'UTC'};
const b={titulo:'Exemplo',dia:q.inicio,hora:null,revisao:0};
const a={...b,ref:'v1',tipo:'tarefa',estado:'aberta',duracaoMin:30,prioridade:'alta',avisoMin:null,prazo:null,passosTotal:2,passosFeitos:1};
const c={...b,ref:'v2',tipo:'compromisso',hora:'09:00',fim:'10:00'};
const o={...b,ref:'v3',tipo:'ocorrencia',origem:q.inicio,estado:'prevista',duracaoMin:null,prioridade:null,avisoMin:null};
const resposta={versao:1,inicio:q.inicio,fim:q.fim,fuso:q.fuso,estado:'completo',itens:[a,c,o]};
describe('Organização H2 somente leitura',()=>{
  test('unifica e distingue ausência de duração',()=>{
    expect(validarOrganizacaoH2(q,resposta)).toMatchObject({estado:'completo'});
    expect(resumirCargaOrganizacaoH2(q,resposta)).toEqual({estado:'resumido',dias:[{dia:q.inicio,minutosConhecidos:90,semEstimativa:1,pendentes:2,compromissos:1}]});
  });
  test('recusa refs duplicadas, autoridade, passos incoerentes e projeções parciais',()=>{
    for(const i of [{...a,ref:'t1'},{...a,passosFeitos:3},{...a,id:'real'},{...a,ref:'v2'},{...a,dia:'2026-12-03'}]){
      expect(validarOrganizacaoH2(q,{...resposta,itens:[i,c,o]})).toEqual({estado:'indisponivel'});
    }
    expect(validarOrganizacaoH2(q,{...resposta,estado:'limite'})).toEqual({estado:'indisponivel'});
    expect(validarOrganizacaoH2(q,{...resposta,estado:'limite',itens:[]})).toEqual({estado:'limite'});
  });
});
