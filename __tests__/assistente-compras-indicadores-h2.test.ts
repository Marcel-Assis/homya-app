import { alterarComprasH2,comprasVaziasH2,compararOfertasH2,resumirComprasH2,urlOfertaH2 } from '../src/dados/regras/assistente/comprasH2';
import { indicadoresVaziosH2,registrarFeedbackH2,resumirFeedbackH2,validarIndicadoresH2 } from '../src/dados/regras/assistente/indicadoresH2';
const dia='2026-12-02',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',ofertaId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const dados={titulo:'Arroz',especificacao:'Integral',categoria:'alimentacao',quantidade:1500,unidade:'g',prioridade:'normal',orcamentoCentavos:2000};
const oferta={id:ofertaId,loja:'Loja de exemplo',url:'https://example.invalid/produto',observada:dia,unidades:1000,precoCentavos:800,freteCentavos:300};
function lista(){return alterarComprasH2(comprasVaziasH2(),{acao:'criar',id,dados},dia);}
describe('Compras H2 local',()=>{
 test('considera pacotes inteiros e frete total, não preço fracionado',()=>{
  const c=alterarComprasH2(lista(),{acao:'oferta',id,oferta},dia);
  expect(compararOfertasH2(c.itens[0],dia)).toMatchObject([{pacotes:2,subtotalCentavos:1600,totalCentavos:1900,dentroOrcamento:true,atual:true}]);
  expect(compararOfertasH2(c.itens[0],'2026-12-10')).toMatchObject([{atual:false,idadeDias:8}]);
 });
 test('frete desconhecido não vira zero nem orçamento confirmado',()=>{
  const c=alterarComprasH2(lista(),{acao:'oferta',id,oferta:{...oferta,freteCentavos:null}},dia);
  expect(compararOfertasH2(c.itens[0],dia)).toMatchObject([{subtotalCentavos:1600,totalCentavos:null,dentroOrcamento:null}]);
 });
 test('invalida ofertas ao mudar especificação e não aceita data futura',()=>{
  const c=alterarComprasH2(lista(),{acao:'oferta',id,oferta},dia);
  expect(alterarComprasH2(c,{acao:'editar',id,dados:{...dados,quantidade:2000}},dia).itens[0].ofertas).toEqual([]);
  expect(()=>alterarComprasH2(lista(),{acao:'oferta',id,oferta:{...oferta,observada:'2026-12-03'}},dia)).toThrow();
  expect(()=>alterarComprasH2(lista(),{acao:'editar',id,dados:{...dados,quantidade:0}},dia)).toThrow();
 });
 test('não inventa gasto; reabrir remove registro atual',()=>{
  const c=alterarComprasH2(lista(),{acao:'comprar',id,totalCentavos:null},dia);
  expect(resumirComprasH2(c)).toMatchObject({compradas:1,comprasSemValor:1,gastoRegistradoCentavos:0});
  const n=alterarComprasH2(c,{acao:'reabrir',id},dia);
  expect(n.itens[0]).toMatchObject({estado:'aberta',compra:null});
  expect(alterarComprasH2(n,{acao:'apagar_tudo'},dia).itens).toEqual([]);
 });
 test('links são HTTPS sem credencial; campos extras rejeitados',()=>{
  for(const url of ['javascript:alert(1)','http://example.invalid','https://user:pass@example.invalid','https://example.invalid/#x'])expect(urlOfertaH2(url)).toBe(false);
  expect(urlOfertaH2(oferta.url)).toBe(true);
  expect(()=>alterarComprasH2(lista(),{acao:'oferta',id,oferta:{...oferta,verificada:true}},dia)).toThrow();
 });
});
describe('Feedback local H2',()=>{
 test('somente respostas voluntárias, deduplicadas e até três por dia',()=>{
  const f={id,dia,dominio:'agenda',resultado:'resolveu',motivo:null};
  const c=registrarFeedbackH2(indicadoresVaziosH2(),f,dia);
  expect(registrarFeedbackH2(c,f,dia)).toEqual(c);
  const c2=registrarFeedbackH2(c,{...f,id:ofertaId,resultado:'em_parte'},dia);
  const c3=registrarFeedbackH2(c2,{...f,id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',resultado:'nao'},dia);
  expect(registrarFeedbackH2(c3,{...f,id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd'},dia)).toEqual(c3);
  expect(resumirFeedbackH2(c3)).toEqual({total:3,resolveu:1,emParte:1,nao:1});
  expect(()=>registrarFeedbackH2(c,{...f,texto:'segredo'},dia)).toThrow();
  expect(()=>validarIndicadoresH2({...c,feedbacks:[f,f]})).toThrow();
 });
});
