import { revisarDetalhesTarefaH2 } from '../src/dados/regras/assistente/detalhesTarefaH2';
const entrada={titulo:'  Estudar  ',duracaoMin:45,prioridade:'alta',prazo:'2026-12-02',avisoMin:15};
describe('Detalhes candidatos de tarefa H2',()=>{
  test('normaliza título sem inferir atributos',()=>{
    expect(revisarDetalhesTarefaH2(entrada)).toEqual({estado:'revisar',dados:{...entrada,titulo:'Estudar'}});
    expect(revisarDetalhesTarefaH2({titulo:'Sem estimativa',duracaoMin:null,prioridade:null,prazo:null,avisoMin:null})).toMatchObject({estado:'revisar'});
  });
  test('rejeita duração zero, prioridade inventada, data impossível, aviso excessivo e autoridade externa',()=>{
    for(const alteracao of [{duracaoMin:0},{duracaoMin:1.5},{prioridade:'urgente'},{prazo:'2026-02-30'},{avisoMin:10081},{aprovado:true},{titulo:' '}]) {
      expect(revisarDetalhesTarefaH2({...entrada,...alteracao})).toEqual({estado:'invalido'});
    }
    expect(revisarDetalhesTarefaH2({titulo:'Sem campos'})).toEqual({estado:'invalido'});
  });
});
