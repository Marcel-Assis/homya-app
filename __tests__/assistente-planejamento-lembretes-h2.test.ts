import { prepararMovimentoPlanejadoH2,validarRecortePlanejamentoH2 } from '../src/dados/regras/assistente/recortePlanejamentoH2';
import { lembretesLocaisH2 } from '../src/dados/regras/assistente/lembretesLocaisH2';
import type { ItemOrganizacaoH2 } from '../src/dados/regras/assistente/organizacaoH2';
const dia='2026-12-02',op='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',rec='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const t={ref:'v2',titulo:'Mesmo título',dia,hora:'09:00',revisao:1,tipo:'tarefa',estado:'aberta',duracaoMin:30,prioridade:'normal',avisoMin:15,prazo:null,passosTotal:0,passosFeitos:0} as const;
const c={ref:'v1',titulo:'Mesmo título',dia,hora:'08:00',revisao:0,tipo:'compromisso',fim:'08:30'} as const;
const itens:ItemOrganizacaoH2[]=[c,t];
const j={dia,fuso:'UTC',inicio:'08:00',fim:'18:00',agora:'08:00',energia:'normal' as const,sonoHoras:null,flexiveis:['v2'],imprevisto:{inicio:'09:00',duracaoMin:60}};
const p={versao:1,tipo:'consultar',inicio:dia,fim:dia,fuso:'UTC'};
const r={versao:1,inicio:dia,fim:dia,fuso:'UTC',estado:'completo',itens};
describe('Planejamento executável candidato',()=>{
 test('somente tarefa selecionada, ref derivada da mesma projeção',()=>{
  expect(validarRecortePlanejamentoH2(p,{recorte:rec,resposta:r})).toMatchObject({estado:'completo',recorte:rec});
  expect(validarRecortePlanejamentoH2(p,{recorte:null,resposta:r})).toEqual({estado:'indisponivel'});
  expect(prepararMovimentoPlanejadoH2(j,itens,'v2',op)).toMatchObject({estado:'revisar',pedido:{ref:'t2',revisao:1,tipo:'reagendar',dia,hora:'10:10'}});
  expect(prepararMovimentoPlanejadoH2(j,itens,'v1',op)).toEqual({estado:'invalido'});
  expect(prepararMovimentoPlanejadoH2({...j,flexiveis:[]},itens,'v2',op)).toEqual({estado:'invalido'});
 });
 test('não executa isoladamente movimento dependente de outra alteração',()=>{
  const a={...t,ref:'v2',hora:'09:00',duracaoMin:30,prioridade:'alta' as const};
  const b={...t,ref:'v3',hora:'10:00',duracaoMin:30,prioridade:'baixa' as const};
  const janela={...j,energia:'baixa' as const,flexiveis:['v2','v3'],imprevisto:{inicio:'09:00',duracaoMin:60}};
  expect(prepararMovimentoPlanejadoH2(janela,[a,b],'v2',op)).toEqual({estado:'invalido'});
 });
});
describe('Lembretes locais H2',()=>{
 test('antecedência, horário, atraso e ausência explícita',()=>{
  expect(lembretesLocaisH2(itens,{dia,hora:'08:44'})).toEqual({estado:'completo',lembretes:[]});
  expect(lembretesLocaisH2(itens,{dia,hora:'08:45'})).toMatchObject({lembretes:[{ref:'v2',estado:'antecedencia',minutosAte:15}]});
  expect(lembretesLocaisH2(itens,{dia,hora:'09:00'})).toMatchObject({lembretes:[{estado:'horario'}]});
  expect(lembretesLocaisH2(itens,{dia,hora:'09:01'})).toMatchObject({lembretes:[{estado:'atrasado'}]});
  expect(lembretesLocaisH2([{...t,estado:'concluida'},{...t,avisoMin:null},{...t,hora:null}],{dia,hora:'09:00'})).toEqual({estado:'completo',lembretes:[]});
 });
 test('antecedência atravessa meia-noite civil',()=>{
  expect(lembretesLocaisH2([{...t,dia:'2026-12-03',hora:'00:05',avisoMin:15}],{dia,hora:'23:55'})).toMatchObject({lembretes:[{minutosAte:10}]});
 });
});
