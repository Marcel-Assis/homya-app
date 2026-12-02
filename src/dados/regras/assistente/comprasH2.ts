import { validarPedidoPrimeiraFatia } from './primeiraFatia';
export const categoriasComprasH2=['alimentacao','higiene','casa','vestuario','tecnologia','outros'] as const;
type Categoria=typeof categoriasComprasH2[number];
type Prioridade='baixa'|'normal'|'alta';
export type OfertaH2=Readonly<{id:string;loja:string;url:string;observada:string;unidades:number;precoCentavos:number;freteCentavos:number|null}>;
export type NecessidadeH2=Readonly<{id:string;titulo:string;especificacao:string;categoria:Categoria;quantidade:number;unidade:string;prioridade:Prioridade;orcamentoCentavos:number|null;criada:string;estado:'aberta'|'comprada'|'adiada';ofertas:readonly OfertaH2[];compra:Readonly<{dia:string;totalCentavos:number|null}>|null}>;
export type CadernoComprasH2=Readonly<{versao:1;revisao:number;itens:readonly NecessidadeH2[]}>;
export const uuidLocalH2=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function objetoLocalH2(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
export function chavesLocalH2(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
export function diaLocalH2(v:unknown):v is string{return typeof v==='string'&&v>='1001-01-01'&&v<='9998-12-31'&&validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;}
const texto=(v:unknown,min:number,max:number):v is string=>typeof v==='string'&&v===v.trim()&&v.length>=min&&v.length<=max;
const inteiro=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const dinheiro=(v:unknown):v is number=>inteiro(v,0,100000000);
const opcional=(v:unknown):v is number|null=>v===null||dinheiro(v);
export function urlOfertaH2(v:unknown):v is string{
 if(typeof v!=='string'||v.length>1500||v.trim()!==v)return false;
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&!u.hash&&!u.port;}catch{return false;}
}
function oferta(v:unknown):OfertaH2{
 if(!objetoLocalH2(v)||!chavesLocalH2(v,['id','loja','url','observada','unidades','precoCentavos','freteCentavos'])||!uuidLocalH2(v.id)||!texto(v.loja,1,100)||!urlOfertaH2(v.url)||!diaLocalH2(v.observada)||!inteiro(v.unidades,1,10000)||!dinheiro(v.precoCentavos)||!opcional(v.freteCentavos))throw Error('Oferta inválida');
 return Object.freeze({id:v.id,loja:v.loja,url:v.url,observada:v.observada,unidades:v.unidades,precoCentavos:v.precoCentavos,freteCentavos:v.freteCentavos});
}
function necessidade(v:unknown):NecessidadeH2{
 if(!objetoLocalH2(v)||!chavesLocalH2(v,['id','titulo','especificacao','categoria','quantidade','unidade','prioridade','orcamentoCentavos','criada','estado','ofertas','compra'])||
 !uuidLocalH2(v.id)||!texto(v.titulo,1,120)||!texto(v.especificacao,0,500)||typeof v.categoria!=='string'||!categoriasComprasH2.includes(v.categoria as Categoria)||!inteiro(v.quantidade,1,10000)||!texto(v.unidade,1,30)||
 (v.prioridade!=='baixa'&&v.prioridade!=='normal'&&v.prioridade!=='alta')||!opcional(v.orcamentoCentavos)||!diaLocalH2(v.criada)||(v.estado!=='aberta'&&v.estado!=='comprada'&&v.estado!=='adiada')||!Array.isArray(v.ofertas)||v.ofertas.length>20)throw Error('Necessidade inválida');
 const ofertas=v.ofertas.map(oferta);
 if(new Set(ofertas.map(o=>o.id)).size!==ofertas.length)throw Error('Oferta duplicada');
 let compra:NecessidadeH2['compra']=null;
 if(v.estado==='comprada'){
  if(!objetoLocalH2(v.compra)||!chavesLocalH2(v.compra,['dia','totalCentavos'])||!diaLocalH2(v.compra.dia)||v.compra.dia<v.criada||!opcional(v.compra.totalCentavos))throw Error('Compra inválida');
  compra=Object.freeze({dia:v.compra.dia,totalCentavos:v.compra.totalCentavos});
 }else if(v.compra!==null)throw Error('Compra inválida');
 return Object.freeze({id:v.id,titulo:v.titulo,especificacao:v.especificacao,categoria:v.categoria as Categoria,quantidade:v.quantidade,unidade:v.unidade,prioridade:v.prioridade,orcamentoCentavos:v.orcamentoCentavos,criada:v.criada,estado:v.estado,ofertas:Object.freeze(ofertas),compra});
}
export function validarComprasH2(v:unknown):CadernoComprasH2{
 if(!objetoLocalH2(v)||!chavesLocalH2(v,['versao','revisao','itens'])||v.versao!==1||!inteiro(v.revisao,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(v.itens)||v.itens.length>200)throw Error('Compras inválidas');
 const itens=v.itens.map(necessidade);
 if(new Set(itens.map(i=>i.id)).size!==itens.length)throw Error('Necessidade duplicada');
 return Object.freeze({versao:1,revisao:v.revisao,itens:Object.freeze(itens)});
}
export const comprasVaziasH2=()=>validarComprasH2({versao:1,revisao:0,itens:[]});
const campos=['titulo','especificacao','categoria','quantidade','unidade','prioridade','orcamentoCentavos'];
export function alterarComprasH2(caderno:unknown,cmd:unknown,hoje:string):CadernoComprasH2{
 const c=validarComprasH2(caderno);
 if(!diaLocalH2(hoje)||c.revisao>=Number.MAX_SAFE_INTEGER||!objetoLocalH2(cmd)||typeof cmd.acao!=='string')throw Error('Comando inválido');
 const finalizar=(itens:readonly NecessidadeH2[])=>validarComprasH2({versao:1,revisao:c.revisao+1,itens});
 if(cmd.acao==='apagar_tudo'&&chavesLocalH2(cmd,['acao']))return finalizar([]);
 if(!uuidLocalH2(cmd.id))throw Error('Comando inválido');
 const i=c.itens.find(x=>x.id===cmd.id);
 if(cmd.acao==='criar'&&chavesLocalH2(cmd,['acao','id','dados'])&&objetoLocalH2(cmd.dados)&&chavesLocalH2(cmd.dados,campos)&&!i){
  return finalizar([...c.itens,necessidade({...cmd.dados,id:cmd.id,criada:hoje,estado:'aberta',ofertas:[],compra:null})]);
 }
 if(!i)throw Error('Necessidade indisponível');
 if(cmd.acao==='apagar'&&chavesLocalH2(cmd,['acao','id']))return finalizar(c.itens.filter(x=>x.id!==i.id));
 let n:NecessidadeH2;
 if(cmd.acao==='editar'&&chavesLocalH2(cmd,['acao','id','dados'])&&objetoLocalH2(cmd.dados)&&chavesLocalH2(cmd.dados,campos)&&i.estado!=='comprada'){
  // Mudança de especificação/unidade/quantidade invalida comparação anterior.
  const mudou=['titulo','especificacao','unidade','quantidade'].some(k=>cmd.dados && (cmd.dados as Record<string,unknown>)[k]!==i[k as keyof NecessidadeH2]);
  n=necessidade({...i,...cmd.dados,ofertas:mudou?[]:i.ofertas});
 }else if(cmd.acao==='oferta'&&chavesLocalH2(cmd,['acao','id','oferta'])&&i.estado==='aberta'){
  const o=oferta(cmd.oferta);if(o.observada>hoje||i.ofertas.some(x=>x.id===o.id))throw Error('Oferta inválida');
  n=necessidade({...i,ofertas:[...i.ofertas,o]});
 }else if(cmd.acao==='retirar_oferta'&&chavesLocalH2(cmd,['acao','id','ofertaId'])&&i.ofertas.some(o=>o.id===cmd.ofertaId)){
  n=necessidade({...i,ofertas:i.ofertas.filter(o=>o.id!==cmd.ofertaId)});
 }else if(cmd.acao==='comprar'&&chavesLocalH2(cmd,['acao','id','totalCentavos'])&&i.estado==='aberta'){
  n=necessidade({...i,estado:'comprada',compra:{dia:hoje,totalCentavos:cmd.totalCentavos}});
 }else if(cmd.acao==='adiar'&&chavesLocalH2(cmd,['acao','id'])&&i.estado==='aberta')n=necessidade({...i,estado:'adiada'});
 else if(cmd.acao==='reabrir'&&chavesLocalH2(cmd,['acao','id'])&&i.estado!=='aberta')n=necessidade({...i,estado:'aberta',compra:null});
 else throw Error('Comando inválido');
 return finalizar(c.itens.map(x=>x.id===i.id?n:x));
}
/** Oferta informada pelo usuário, não verificada. Frete é total do pedido,
 * não por pacote; preço sem frete é subtotal, não custo final. */
export function compararOfertasH2(i:NecessidadeH2,hoje:string){
 if(!diaLocalH2(hoje))throw Error('Data inválida');
 return i.ofertas.map(o=>{
  const pacotes=Math.ceil(i.quantidade/o.unidades),subtotal=pacotes*o.precoCentavos;
  const total=o.freteCentavos===null?null:subtotal+o.freteCentavos;
  const idade=(Date.parse(hoje+'T00:00:00Z')-Date.parse(o.observada+'T00:00:00Z'))/86400000;
  return {oferta:o,pacotes,subtotalCentavos:subtotal,totalCentavos:total,idadeDias:idade,atual:idade>=0&&idade<=7,
    dentroOrcamento:i.orcamentoCentavos===null||total===null?null:total<=i.orcamentoCentavos};
 }).sort((a,b)=>Number(b.atual)-Number(a.atual)||(a.totalCentavos??Infinity)-(b.totalCentavos??Infinity)||a.subtotalCentavos-b.subtotalCentavos);
}
export function resumirComprasH2(c:CadernoComprasH2){
 const abertas=c.itens.filter(i=>i.estado==='aberta'),compradas=c.itens.filter(i=>i.estado==='comprada');
 return {abertas:abertas.length,adiadas:c.itens.filter(i=>i.estado==='adiada').length,compradas:compradas.length,
   orcamentoConhecidoCentavos:abertas.reduce((s,i)=>s+(i.orcamentoCentavos??0),0),semOrcamento:abertas.filter(i=>i.orcamentoCentavos===null).length,
   gastoRegistradoCentavos:compradas.reduce((s,i)=>s+(i.compra?.totalCentavos??0),0),comprasSemValor:compradas.filter(i=>i.compra?.totalCentavos===null).length};
}
