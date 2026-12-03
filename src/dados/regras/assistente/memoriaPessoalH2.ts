import { validarPedidoPrimeiraFatia } from './primeiraFatia';
export type TipoMemoriaH2='fato'|'preferencia'|'inferencia';
export type MemoriaH2=Readonly<{id:string;tipo:TipoMemoriaH2;texto:string;origem:'usuario'|'sugestao_confirmada';criada:string;atualizada:string;expira:string|null;usoLocal:boolean}>;
export type CadernoMemoriaH2=Readonly<{versao:1;revisao:number;itens:readonly MemoriaH2[]}>;
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
function obj(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function keys(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
function dia(v:unknown):v is string{return typeof v==='string'&&v>='1001-01-01'&&v<='9998-12-31'&&validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;}
const textoValido=(v:unknown):v is string=>typeof v==='string'&&v.trim()===v&&v.length>=1&&v.length<=500;
function item(v:unknown):MemoriaH2{
  if(!obj(v)||!keys(v,['id','tipo','texto','origem','criada','atualizada','expira','usoLocal'])||!uuid(v.id)||!textoValido(v.texto)||
    (v.tipo!=='fato'&&v.tipo!=='preferencia'&&v.tipo!=='inferencia')||(v.origem!=='usuario'&&v.origem!=='sugestao_confirmada')||
    !dia(v.criada)||!dia(v.atualizada)||v.atualizada<v.criada||(v.expira!==null&&(!dia(v.expira)||v.expira<=v.atualizada))||
    typeof v.usoLocal!=='boolean'||(v.tipo==='inferencia'&&v.usoLocal))throw Error('Memória inválida');
  return Object.freeze({id:v.id,tipo:v.tipo,texto:v.texto,origem:v.origem,criada:v.criada,atualizada:v.atualizada,expira:v.expira,usoLocal:v.usoLocal});
}
export function validarCadernoMemoriaH2(v:unknown):CadernoMemoriaH2{
  if(!obj(v)||!keys(v,['versao','revisao','itens'])||v.versao!==1||typeof v.revisao!=='number'||!Number.isSafeInteger(v.revisao)||v.revisao<0||!Array.isArray(v.itens)||v.itens.length>100)throw Error('Memória inválida');
  const itens=v.itens.map(item);
  if(new Set(itens.map(i=>i.id)).size!==itens.length)throw Error('Memória inválida');
  return Object.freeze({versao:1,revisao:v.revisao,itens:Object.freeze(itens)});
}
export const cadernoVazioH2=():CadernoMemoriaH2=>validarCadernoMemoriaH2({versao:1,revisao:0,itens:[]});
/** Operação local, originada somente por gesto da interface confiável.
 * Inferência não vira fato por importação; promoção exige ação distinta.
 * Sem autorização de exportação ou persistência de conversa. */
export function alterarMemoriaH2(caderno:unknown,comando:unknown,hoje:string):CadernoMemoriaH2{
  const c=validarCadernoMemoriaH2(caderno);
  if(!dia(hoje)||c.revisao>=Number.MAX_SAFE_INTEGER||!obj(comando)||typeof comando.acao!=='string')throw Error('Memória inválida');
  const vivos=c.itens.filter(i=>i.expira===null||i.expira>hoje);
  if(comando.acao==='limpar_expiradas'&&keys(comando,['acao'])){
    return vivos.length===c.itens.length?c:validarCadernoMemoriaH2({...c,revisao:c.revisao+1,itens:vivos});
  }
  if(comando.acao==='apagar_tudo'&&keys(comando,['acao']))return validarCadernoMemoriaH2({...c,revisao:c.revisao+1,itens:[]});
  if(!uuid(comando.id))throw Error('Memória inválida');
  const anterior=vivos.find(i=>i.id===comando.id);
  let novo:MemoriaH2|null=null;
  if(comando.acao==='criar'){
    if(!keys(comando,['acao','id','tipo','texto','expira'])||anterior||vivos.length>=100)throw Error('Memória inválida');
    novo=item({id:comando.id,tipo:comando.tipo,texto:comando.texto,origem:'usuario',criada:hoje,atualizada:hoje,expira:comando.expira,usoLocal:false});
  }else{
    if(!anterior||hoje<anterior.atualizada)throw Error('Memória indisponível');
    if(comando.acao==='apagar'&&keys(comando,['acao','id'])){return validarCadernoMemoriaH2({...c,revisao:c.revisao+1,itens:vivos.filter(i=>i.id!==comando.id)});}
    else if(comando.acao==='editar'&&keys(comando,['acao','id','texto','expira']))novo=item({...anterior,texto:comando.texto,expira:comando.expira,atualizada:hoje,usoLocal:false});
    else if(comando.acao==='permitir_local'&&keys(comando,['acao','id','permitido'])&&typeof comando.permitido==='boolean')novo=item({...anterior,usoLocal:comando.permitido,atualizada:hoje});
    else if(comando.acao==='confirmar_inferencia'&&keys(comando,['acao','id'])&&anterior.tipo==='inferencia')novo=item({...anterior,tipo:'fato',origem:'sugestao_confirmada',atualizada:hoje,usoLocal:false});
    else throw Error('Memória inválida');
  }
  return validarCadernoMemoriaH2({...c,revisao:c.revisao+1,itens:[...vivos.filter(i=>i.id!==comando.id),...(novo?[novo]:[])]});
}
/** Projeção apenas local, nunca repassada ao fornecedor. */
export function memoriasPermitidasLocaisH2(caderno:unknown,hoje:string){
  if(!dia(hoje))throw Error('Data inválida');
  return validarCadernoMemoriaH2(caderno).itens.filter(i=>i.usoLocal&&i.tipo!=='inferencia'&&(i.expira===null||i.expira>hoje));
}
