import { revisarCompromissoH2 } from '../src/dados/regras/assistente/compromissosH2';

const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-03',fuso:'America/Sao_Paulo'};
const c={tipo:'compromisso',ref:'c1',revisao:1,titulo:'Reunião',dia:'2026-12-02',hora:'10:00',fim:'11:00'};
const t={tipo:'tarefa',ref:'t1',revisao:0,titulo:'Estudar',dia:c.dia,hora:'09:30',estado:'aberta'};
const resposta={versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[c,t]};
const criar={tipo:'criar',titulo:'  Consulta  ',dia:c.dia,hora:'10:30',fim:'11:30'};
const revisar=(e:unknown=criar,r:unknown=resposta,p:unknown=periodo)=>revisarCompromissoH2(e,p,r);

describe('Revisão candidata de compromisso manual H2',()=>{
  test('mostra conflito real e tarefa de duração desconhecida sem mover itens',()=>{
    expect(revisar()).toEqual({estado:'revisar',dados:{titulo:'Consulta',dia:c.dia,hora:'10:30',fim:'11:30'},
      conflitos:[c],semDuracao:[],tarefasSemDuracao:[t]});
  });
  test('intervalos contíguos não são conflitos, mas não comprovam tempo de deslocamento',()=>{
    expect(revisar({...criar,hora:'11:00',fim:'12:00'})).toMatchObject({estado:'revisar',conflitos:[],tarefasSemDuracao:[t]});
    expect(revisar({...criar,hora:'09:00',fim:'10:00'})).toMatchObject({conflitos:[]});
  });
  test('fim ausente não recebe duração inventada; horário desconhecido é explícito',()=>{
    const semFim={...c,fim:null};
    const semHora={...c,ref:'c2',hora:null,fim:null};
    expect(revisar(criar,{...resposta,itens:[semFim,semHora]})).toMatchObject({conflitos:[],semDuracao:[semFim,semHora]});
  });
  test('não compara outros dias ou tarefas fechadas',()=>{
    expect(revisar(criar,{...resposta,itens:[{...c,dia:'2026-12-01'},{...t,estado:'concluida'}]})).toMatchObject({conflitos:[],tarefasSemDuracao:[]});
  });
  test('editar exige ref de compromisso e revisão atual; não colide consigo mesmo',()=>{
    const editar={...criar,tipo:'editar',ref:'c1',revisao:1};
    expect(revisar(editar)).toMatchObject({estado:'revisar',conflitos:[]});
    expect(revisar({...editar,revisao:0})).toEqual({estado:'alvo_obsoleto'});
    expect(revisar({...editar,ref:'t1',revisao:0})).toEqual({estado:'alvo_obsoleto'});
  });
  test('recusa campos extras, data fora da janela e horários inválidos',()=>{
    for (const extra of [{fim:null},{fim:'10:30'},{fim:'09:00'},{hora:'24:00'},
      {dia:'2026-12-04'},{dia:'2026-02-30'},{titulo:' '},{titular:'outro'},{aprovado:true}]) {
      expect(revisar({...criar,...extra})).toEqual({estado:'invalido'});
    }
  });
  test('recorte parcial, corrompido ou indisponível não comprova disponibilidade',()=>{
    for (const r of [null,{...resposta,estado:'limite'},{...resposta,fuso:'UTC'},{...resposta,itens:[c,c]}]) {
      expect(revisar(criar,r)).toEqual({estado:'recorte_incompleto'});
    }
  });
  test('agenda vazia é uma revisão, nunca confirmação de escrita',()=>{
    expect(revisar(criar,{...resposta,itens:[]})).toEqual({estado:'revisar',dados:{titulo:'Consulta',dia:c.dia,hora:'10:30',fim:'11:30'},conflitos:[],semDuracao:[],tarefasSemDuracao:[]});
  });
});
