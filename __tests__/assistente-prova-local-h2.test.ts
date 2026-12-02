import { simularIntencoesH2 } from '../src/dados/regras/assistente/provaLocalH2';
import { planejarDia, type Dia } from '../src/dados/regras/assistente/planejador';
import { interpretarLocal } from '../supabase/functions/assistente/simulado';
import { validarPedido } from '../supabase/functions/assistente/contrato';

const periodo = {versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-03',fuso:'America/Sao_Paulo'};
const tarefa = {tipo:'tarefa',ref:'t1',titulo:'Ler',dia:'2026-12-01',hora:'10:00',revisao:1,estado:'aberta'};
const compromisso = {tipo:'compromisso',ref:'c1',titulo:'Reunião',dia:'2026-12-01',hora:'11:00',fim:'12:00',revisao:0};
const resposta = {versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[tarefa,compromisso]};
const refs = new Map([['r1','t1'],['r2','c1'],['r3','t1']]);
const simular = (intencoes: unknown[], r:unknown=resposta) => simularIntencoesH2({versao:1,intencoes},periodo,r,refs);
const criar = {tipo:'criar_tarefa',titulo:'  Ler   livro ',data:'2026-12-01'};
const adiar = {tipo:'adiar_item',ref:'r1',para:'2026-12-02'};

describe('Prova local H2: intenção para prévia não executável',()=>{
  test('simula criação simples e adiamento preservando a hora, sem UUID nem recorte',()=>{
    expect(simular([criar,adiar])).toEqual({estado:'simulado',previas:[
      {estado:'simulacao',tipo:'criar',titulo:'Ler livro',dia:'2026-12-01',hora:null},
      {estado:'simulacao',tipo:'reagendar',titulo:'Ler',de:'2026-12-01',para:'2026-12-02',hora:'10:00'},
    ]});
  });
  test('não perde atributos de recorrência, checklist, duração, alerta ou validade',()=>{
    for(const extra of [
      {recorrencia:{tipo:'dias',intervalo:2}}, {passos:['Passo']},
      {hora:'10:00',fim:'11:00'}, {hora:'10:00',avisoMin:5},
      {recorrencia:{tipo:'mensal',dia:1},ate:'2026-12-03'},
    ]) expect(simular([{...criar,...extra}])).toMatchObject({previas:[{estado:'lacuna',motivo:'atributos_nao_suportados'}]});
  });
  test('não cria data ausente ou fora do período',()=>{
    expect(simular([{tipo:'criar_tarefa',titulo:'Ler'}])).toMatchObject({previas:[{motivo:'data_necessaria'}]});
    expect(simular([{...criar,data:'2026-12-04'}])).toMatchObject({previas:[{motivo:'data_fora_do_recorte'}]});
  });
  test('não edita compromisso, tarefa fechada, referência não compartilhada ou recorte limitado',()=>{
    expect(simular([{...adiar,ref:'r2'}])).toMatchObject({previas:[{motivo:'tarefa_nao_editavel'}]});
    expect(simular([{...adiar,ref:'r4'}])).toMatchObject({previas:[{motivo:'referencia_nao_disponivel'}]});
    expect(simular([adiar],{...resposta,itens:[{...tarefa,estado:'concluida'}]})).toMatchObject({previas:[{motivo:'tarefa_nao_editavel'}]});
    expect(simular([adiar],{...resposta,estado:'limite'})).toMatchObject({previas:[{motivo:'recorte_incompleto'}]});
    expect(simular([adiar],null)).toMatchObject({previas:[{motivo:'recorte_incompleto'}]});
  });
  test('não aceita segunda edição do mesmo alvo por outro alias ou data não posterior',()=>{
    expect(simular([adiar,{...adiar,ref:'r3'}])).toMatchObject({previas:[{estado:'simulacao'},{motivo:'edicao_repetida'}]});
    expect(simular([{...adiar,para:'2026-12-01'}])).toMatchObject({previas:[{motivo:'data_fora_do_recorte'}]});
  });
  test('intenção inválida recusa o conjunto; orientação nunca vira escrita',()=>{
    expect(simular([criar,{...adiar,operacaoId:'inventado'}])).toEqual({estado:'invalido'});
    expect(simular([{tipo:'orientar',resumo:'Organize o dia',possibilidades:[],proximosPassos:['Rever agenda']}])).toMatchObject({previas:[{estado:'informativo'}]});
    expect(simular([{tipo:'adicionar_compra',itens:[{nome:'Sabão'}]}])).toMatchObject({previas:[{motivo:'capacidade_nao_suportada'}]});
  });
  test('fallback local reconhece pouco sono, mas H2 declara lacuna de paridade',()=>{
    const p=interpretarLocal('Dormi só 4 horas',periodo.inicio);
    expect(simularIntencoesH2(p,periodo,resposta,refs)).toMatchObject({previas:[{motivo:'planejamento_sem_paridade'}]});
  });
  test('planejador canônico calcula com fixture completa, sem mover compromisso protegido',()=>{
    const dia:Dia={data:periodo.inicio,agora:480,inicio:480,fim:1200,itens:[
      {id:'c1',origem:'compromisso',titulo:'Reunião',inicio:660,duracao:60,rigido:true,prioridade:1,feito:false},
      {id:'t1',origem:'tarefa',titulo:'Ler',inicio:600,duracao:30,rigido:false,prioridade:3,feito:false},
    ]};
    const p=validarPedido(interpretarLocal('Dormi só 4 horas',dia.data));
    if(!p.ok || p.pedido.intencoes[0].tipo!=='replanejar_dia') throw Error('Fixture inválida');
    const plano=planejarDia(dia,p.pedido.intencoes[0]);
    expect(plano.mudancas).toEqual(expect.arrayContaining([
      {acao:'manter',id:'c1',inicio:660},{acao:'adiar',id:'t1',motivo:'descanso'},
    ]));
    expect(plano.avisos.length).toBeGreaterThan(0);
  });
});
