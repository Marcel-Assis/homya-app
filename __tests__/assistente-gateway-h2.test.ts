import { tetoH2,validarPedidoGatewayH2,validarRespostaGatewayH2,normalizarGatewayH2,validarConsumoGatewayH2,corpoGatewayH2 } from '../src/dados/regras/assistente/gatewayH2';
const consulta='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const pedido={acao:'propor',consulta,inicio:'2026-12-02',fim:'2026-12-04',pedido:'Preciso adiar',opcoes:[{ref:'p1',dia:'2026-12-02',hora:null,estado:'prevista'}]};
const resposta={versao:1,consulta,acao:'reagendar',ref:'p1',destino:'2026-12-03'};
describe('Gateway H2 candidato',()=>{
 test('teto só reduz e configuração inválida fecha',()=>{
  expect(tetoH2(undefined)).toBe(5000000);expect(tetoH2('6000000')).toBe(5000000);
  expect(tetoH2('123000')).toBe(123000);expect(tetoH2('1.5')).toBe(0);
 });
 test('contrato fechado, datas civis e alias',()=>{
  const p=validarPedidoGatewayH2(pedido);if(!p)throw Error('Pedido');
  expect(validarRespostaGatewayH2(p,resposta)).toEqual(resposta);
  expect(validarRespostaGatewayH2(p,{...resposta,aprovado:true})).toBeNull();
  expect(validarRespostaGatewayH2(p,{...resposta,ref:'o1'})).toBeNull();
  expect(validarRespostaGatewayH2(p,{...resposta,destino:'2026-12-02'})).toBeNull();
  expect(validarRespostaGatewayH2(p,{...resposta,destino:'2026-12-05'})).toBeNull();
  expect(validarPedidoGatewayH2({...pedido,memoria:[]})).toBeNull();
  expect(validarPedidoGatewayH2({...pedido,inicio:'2026-02-30'})).toBeNull();
  expect(validarPedidoGatewayH2({...pedido,opcoes:[{...pedido.opcoes[0],revisao:0}]})).toBeNull();
  expect(JSON.stringify(corpoGatewayH2(p))).not.toContain('grounding');
 });
 test('contabiliza tokens de pensamento e recusa saída interrompida',()=>{
  const r={usageMetadata:{promptTokenCount:100,candidatesTokenCount:20,thoughtsTokenCount:30,totalTokenCount:150},candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'interno'},{text:JSON.stringify(resposta)}]}}]};
  expect(normalizarGatewayH2(r)).toEqual({resposta,entrada:100,saida:50,recibo:true});
  expect(normalizarGatewayH2({...r,usageMetadata:{}}).recibo).toBe(false);
  expect(normalizarGatewayH2({...r,candidates:[{...r.candidates[0],finishReason:'MAX_TOKENS'}]}).resposta).toBeNull();
 });
 test('consumo não aceita saldo inventado, nem dados extras',()=>{
  const c={mes:'2026-12',usadoMicro:120000,tetoMicro:5000000,saldoMicro:4880000,pendentes:1,chamadas:2};
  expect(validarConsumoGatewayH2(c)).toEqual(c);
  expect(validarConsumoGatewayH2({...c,saldoMicro:5000000})).toBeNull();
  expect(validarConsumoGatewayH2({...c,segredo:'x'})).toBeNull();
 });
});
