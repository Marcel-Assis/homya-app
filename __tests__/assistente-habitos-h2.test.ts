import { revisarHabitoH2,resumirHabitoH2 } from '../src/dados/regras/assistente/habitosH2';
const primeira='2026-12-01',fuso='UTC';
const entrada={versao:1,primeira,fuso,habito:{tipo:'frequencia',titulo:'  Caminhar  ',meta:3,periodo:'week'}};
const periodo={versao:1,tipo:'consultar',inicio:primeira,fim:'2026-12-07',fuso};
const resposta={estado:'completo',itens:[{dia:primeira,revisao:1,valor:1},{dia:'2026-12-02',revisao:2,valor:null},{dia:'2026-12-03',revisao:1,valor:0}]};
describe('Hábitos H2 candidatos',()=>{
  test('normaliza dados, não infere agenda',()=>{
    expect(revisarHabitoH2(entrada)).toMatchObject({estado:'revisar',dados:{titulo:'Caminhar',meta:3,periodo:'week',unidade:null}});
    expect(revisarHabitoH2({...entrada,habito:{tipo:'corrida',titulo:'Correr',meta:2,unidade:'dias',dias:[1,2]}})).toEqual({estado:'nao_suportado'});
    expect(revisarHabitoH2({...entrada,aprovado:true})).toEqual({estado:'invalido'});
  });
  test('ausência e zero são distintos; não duplica revisões',()=>{
    expect(resumirHabitoH2(entrada,periodo,resposta)).toMatchObject({estado:'resumido',valor:1,diasRegistrados:2});
    expect(resumirHabitoH2(entrada,periodo,{...resposta,itens:[resposta.itens[0],resposta.itens[0]]})).toEqual({estado:'invalido'});
    expect(resumirHabitoH2(entrada,periodo,{...resposta,estado:'limite'})).toEqual({estado:'invalido'});
  });
  test('medição mais recente não é soma',()=>{
    const m={...entrada,habito:{tipo:'medida',titulo:'Medida',meta:70,unidade:'kg',inicial:80}};
    expect(resumirHabitoH2(m,periodo,{estado:'completo',itens:[{dia:primeira,revisao:1,valor:79.5},{dia:'2026-12-02',revisao:1,valor:78.5}]})).toMatchObject({tipo:'medida',valor:78.5,dia:'2026-12-02'});
  });
  test('contador acumulado exige histórico desde início',()=>{
    const c={...entrada,habito:{tipo:'contador',titulo:'Contador',meta:10,unidade:'vezes',inicial:2}};
    expect(resumirHabitoH2(c,periodo,resposta)).toMatchObject({valor:3});
    expect(resumirHabitoH2(c,{...periodo,inicio:'2026-12-02'},resposta)).toEqual({estado:'incompleto'});
  });
});
