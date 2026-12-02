import { validarPedidoPrimeiraFatia } from './primeiraFatia';
import { revisarSerieDetalhadaH2 } from './serieDetalhadaH2';
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
function objeto(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function chaves(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
type Revisao=Extract<ReturnType<typeof revisarSerieDetalhadaH2>,{estado:'revisar'}>['rascunho'];
type Dados=Revisao['dados'];
export type SerieVisivelH2=Dados&{ref:string;revisao:number};
type Resultado={estado:'indisponivel'|'limite'}|{estado:'completo';recorte:string|null;itens:SerieVisivelH2[]};
export function validarRecorteSeriesH2(periodo:unknown,entrada:unknown):Resultado{
  const falha={estado:'indisponivel'} as const;
  const q=validarPedidoPrimeiraFatia(periodo);
  if(!q.ok||q.pedido.tipo!=='consultar'||!objeto(entrada)||!chaves(entrada,['recorte','resposta'])||!objeto(entrada.resposta))return falha;
  const {recorte,resposta:r}=entrada;
  if(!chaves(r,['versao','inicio','fim','fuso','estado','itens'])||r.versao!==1||r.inicio!==q.pedido.inicio||
    r.fim!==q.pedido.fim||r.fuso!==q.pedido.fuso||!Array.isArray(r.itens)||r.itens.length>200)return falha;
  if(r.estado==='limite')return recorte===null&&r.itens.length===0?{estado:'limite'}:falha;
  if(r.estado!=='completo'||(r.itens.length===0?recorte!==null:!uuid(recorte)))return falha;
  const itens:SerieVisivelH2[]=[];
  for(const v of r.itens){
    if(!objeto(v)||!chaves(v,['ref','revisao','titulo','primeira','ate','hora','fuso','regra','duracaoMin','prioridade','avisoMin'])||
      v.ref!=='s'+(itens.length+1)||typeof v.revisao!=='number'||!Number.isSafeInteger(v.revisao)||v.revisao<0||
      v.fuso!==q.pedido.fuso||typeof v.primeira!=='string'||v.primeira>q.pedido.fim||
      (v.ate!==null&&(typeof v.ate!=='string'||v.ate<q.pedido.inicio)))return falha;
    const {ref,revisao,...dados}=v;
    const revisado=revisarSerieDetalhadaH2({...dados,versao:2,tipo:'criar_serie'},v.primeira);
    if(revisado.estado!=='revisar')return falha;
    itens.push({...revisado.rascunho.dados,ref,revisao});
  }
  return {estado:'completo',recorte:typeof recorte==='string'?recorte:null,itens};
}
