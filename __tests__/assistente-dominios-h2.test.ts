import { validarComandoDominioH2,validarRecorteDominioH2,revisarComandoDominioH2 } from '../src/dados/regras/assistente/dominiosH2';
import { criarControleDominioH2 } from '../src/dados/regras/assistente/controleDominioH2';
import type { ResultadoMutacaoPrimeiraFatia } from '../src/dados/regras/assistente/primeiraFatia';
const op='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',rec='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',dia='2026-12-02';
const periodo={versao:1,tipo:'consultar',inicio:dia,fim:dia,fuso:'UTC'};
const tarefa={ref:'e1',tipo:'tarefa',pai:null,revisao:0,dados:{titulo:'Ler',dia,hora:null,estado:'aberta',duracaoMin:null,prioridade:null,prazo:null,avisoMin:null}};
const passo={ref:'e2',tipo:'passo',pai:'e1',revisao:0,dados:{titulo:'Página',posicao:1,concluido:false}};
const entrada={recorte:rec,resposta:{versao:1,dominio:'tarefas',inicio:dia,fim:dia,fuso:'UTC',estado:'completo',itens:[tarefa,passo]}};
const comando={dominio:'tarefas',acao:'marcar_passo',recorte:rec,ref:'e1',revisao:0,dados:{filho:'e2',marcado:true}};
describe('Domínios H2 candidatos',()=>{
 test('invariantes antes de reservar o diário',()=>{
   const base={dominio:'tarefas',acao:'detalhes',recorte:rec,ref:'e1',revisao:0,dados:{titulo:'Ler',duracaoMin:30,prioridade:'normal',prazo:null,avisoMin:10}};
   expect(validarComandoDominioH2(base)).toEqual(base);
   expect(()=>validarComandoDominioH2({...base,dados:{...base.dados,duracaoMin:0}})).toThrow();
   expect(()=>validarComandoDominioH2({...base,dados:{...base.dados,prioridade:'urgente'}})).toThrow();
   expect(()=>validarComandoDominioH2({...base,dados:{...base.dados,titulo:'  '}})).toThrow();
   expect(()=>validarComandoDominioH2({dominio:'habitos',acao:'criar',recorte:null,ref:null,revisao:null,dados:{titulo:'Correr',tipo:'corrida',meta:9,unidade:'dias',periodo:'week',inicial:null,primeira:dia,fuso:'UTC'}})).toThrow();
 });
 test('valida referência e vínculo, recusa campos extras',()=>{
   const r=validarRecorteDominioH2('tarefas',periodo,entrada);
   expect(r.estado).toBe('completo');
   expect(revisarComandoDominioH2(comando,r)).toEqual(comando);
   expect(()=>validarComandoDominioH2({...comando,aprovado:true})).toThrow();
   expect(()=>revisarComandoDominioH2({...comando,dados:{filho:'e1',marcado:true}},r)).toThrow();
   expect(validarRecorteDominioH2('tarefas',periodo,{...entrada,resposta:{...entrada.resposta,itens:[tarefa,{...passo,pai:'e3'}]}})).toEqual({estado:'indisponivel'});
 });
 test('reserva antes de rede e recupera recibo sem repetir escrita',async()=>{
   let salvo:unknown=null;
   const diario={ler:jest.fn(async()=>salvo),reservar:jest.fn(async(v:unknown)=>{if(salvo!==null){return false;} salvo=v;return true;}),finalizar:jest.fn(async(_id:string)=>{salvo=null;return true;})};
   const porta={confirmar:jest.fn(async(_v:unknown):Promise<ResultadoMutacaoPrimeiraFatia>=>{throw Error('rede');}),consultarRecibo:jest.fn(async(_id:string):Promise<unknown>=>({versao:1,operacaoId:op,estado:'confirmado',revisao:1}))};
   const c=criarControleDominioH2('tarefas',porta,diario,()=>op);
   const r=c.revisar(comando,validarRecorteDominioH2('tarefas',periodo,entrada));
   if(r.estado!=='revisar')throw Error('Revisão');
   expect(await c.confirmar(r.geracao)).toMatchObject({estado:'indeterminado'});
   expect(diario.reservar.mock.invocationCallOrder[0]).toBeLessThan(porta.confirmar.mock.invocationCallOrder[0]);
   c.encerrar();
   expect(await criarControleDominioH2('tarefas',porta,diario,()=>op).repetir()).toMatchObject({estado:'confirmado'});
   expect(porta.confirmar).toHaveBeenCalledTimes(1);
 });
});
