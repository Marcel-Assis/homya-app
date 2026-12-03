import { validarPedidoPrimeiraFatia } from './primeiraFatia';
import { revisarOcorrenciaH2 } from './revisaoOcorrenciaH2';
type Item=Extract<ReturnType<typeof revisarOcorrenciaH2>,{estado:'revisar'}>['anterior'];
export type OcorrenciaVisivelH2=Readonly<Item&{titulo:string;hora:string|null}>;
export type RecorteOcorrenciasH2={estado:'indisponivel'|'limite'}|{estado:'completo';recorte:string|null;resposta:unknown;itens:readonly OcorrenciaVisivelH2[]};
function obj(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function keys(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
export function validarRecorteOcorrenciasH2(periodo:unknown,v:unknown):RecorteOcorrenciasH2{
  const falha={estado:'indisponivel'} as const;
  const q=validarPedidoPrimeiraFatia(periodo);
  if(!q.ok||q.pedido.tipo!=='consultar'||!obj(v)||!keys(v,['recorte','resposta','apresentacao'])||!obj(v.resposta)||!Array.isArray(v.apresentacao))return falha;
  const r=v.resposta;
  if(!keys(r,['versao','inicio','fim','fuso','estado','itens'])||r.versao!==1||r.inicio!==q.pedido.inicio||r.fim!==q.pedido.fim||r.fuso!==q.pedido.fuso||
    !Array.isArray(r.itens)||r.itens.length>200||v.apresentacao.length!==r.itens.length)return falha;
  if(r.estado==='limite')return v.recorte===null&&r.itens.length===0?{estado:'limite'}:falha;
  if(r.estado!=='completo'||(r.itens.length===0?v.recorte!==null:typeof v.recorte!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v.recorte)))return falha;
  const itens:OcorrenciaVisivelH2[]=[], dados:Item[]=[];
  for(let n=0;n<r.itens.length;n++){
    const i:unknown=r.itens[n],a:unknown=v.apresentacao[n];
    if(!obj(i)||!keys(i,['ref','origem','dia','estado','revisao','desfazivel'])||i.ref!=='o'+(n+1)||
      typeof i.origem!=='string'||typeof i.dia!=='string'||i.dia<q.pedido.inicio||i.dia>q.pedido.fim||
      typeof i.revisao!=='number'||!Number.isSafeInteger(i.revisao)||i.revisao<0||typeof i.desfazivel!=='boolean'||
      (i.estado!=='prevista'&&i.estado!=='reagendada'&&i.estado!=='concluida'&&i.estado!=='pulada')||
      (i.estado==='prevista'&&i.origem!==i.dia)||(i.estado==='reagendada'&&i.origem===i.dia)||
      (i.revisao===0&&(i.estado!=='prevista'||i.desfazivel)))return falha;
    if(!obj(a)||!keys(a,['ref','titulo','hora'])||a.ref!==i.ref)return falha;
    const o=validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:i.origem,fim:i.origem,fuso:q.pedido.fuso});
    const p=validarPedidoPrimeiraFatia({versao:1,tipo:'criar',operacaoId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',titulo:a.titulo,dia:i.dia,hora:a.hora});
    if(!o.ok||!p.ok||p.pedido.tipo!=='criar')return falha;
    const item:Item={ref:i.ref,origem:i.origem,dia:i.dia,estado:i.estado,revisao:i.revisao,desfazivel:i.desfazivel};
    dados.push(Object.freeze(item));itens.push(Object.freeze({...item,titulo:p.pedido.titulo,hora:p.pedido.hora}));
  }
  return {estado:'completo',recorte:typeof v.recorte==='string'?v.recorte:null,resposta:Object.freeze({...r,itens:Object.freeze(dados)}),itens:Object.freeze(itens)};
}
