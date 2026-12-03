import { validarPedidoGatewayH2,validarRespostaGatewayH2,validarConsumoGatewayH2,corpoGatewayH2,normalizarGatewayH2,tetoH2 } from './gatewayH2';
type Identidade={u:string;s:string};
type Dependencias={origemWeb:string;habilitado:boolean;tetoGlobal?:string;tetoPessoa?:string;
 autenticar:(token:string)=>Promise<Identidade|null>;rpc:(nome:'reservar'|'reconciliar'|'consumo',p:object)=>Promise<unknown>;
 gerar:(corpo:ReturnType<typeof corpoGatewayH2>)=>Promise<unknown>};
const obj=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
async function corpoLimitado(req:Request){
 const reader=req.body?.getReader();if(!reader)throw Error('Corpo ausente');
 const decoder=new TextDecoder('utf-8',{fatal:true});let n=0,txt='';
 try{for(;;){const r=await reader.read();if(r.done){break;} n+=r.value.byteLength;if(n>8192){throw Error('Limite');} txt+=decoder.decode(r.value,{stream:true});}txt+=decoder.decode();return JSON.parse(txt) as unknown;}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
/** Nenhum acesso aos módulos pessoais, nenhuma execução ou log de conteúdo.
 * Reservar antes de chamar, uma chamada por nonce, sem retry automático.
 * A falha na reconciliação mantém a reserva integral, não inventa recibo.
 */
export function criarHandlerGatewayH2(d:Dependencias){
 const global=tetoH2(d.tetoGlobal),pessoa=Math.min(global,tetoH2(d.tetoPessoa));
 return async(req:Request)=>{
  const origem=req.headers.get('Origin'),cors:Record<string,string>=origem===d.origemWeb?{'Access-Control-Allow-Origin':d.origemWeb,'Vary':'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}:{};
  const json=(v:object,status=200)=>new Response(JSON.stringify(v),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
  if(origem!==d.origemWeb)return json({estado:'indisponivel'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return json({estado:'indisponivel'},405);
  if(!d.habilitado)return json({estado:'desativado'},503);
  const auth=req.headers.get('Authorization')??'';
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth)||auth.length>8192)return json({estado:'indisponivel'},401);
  try{
   const id=await d.autenticar(auth.slice(7));
   if(!id||!uuid(id.u)||!uuid(id.s))return json({estado:'indisponivel'},401);
   let bruto:unknown;try{bruto=await corpoLimitado(req);}catch{return json({estado:'invalido'},400);}
   const limites={...id,teto_global:global,teto_pessoa:pessoa};
   if(obj(bruto)&&Object.keys(bruto).length===1&&bruto.acao==='consumo'){
    const r=validarConsumoGatewayH2(await d.rpc('consumo',limites));
    return r?json({estado:'consumo',consumo:r}):json({estado:'indisponivel'},503);
   }
   const p=validarPedidoGatewayH2(bruto);if(!p)return json({estado:'invalido'},400);
   const reserva=await d.rpc('reservar',{...limites,consulta_id:p.consulta});
   if(!obj(reserva))return json({estado:'indisponivel'},503);
   if(reserva.estado==='limite'||reserva.estado==='duplicada')return json({estado:reserva.estado});
   if(reserva.estado!=='reservada'||!uuid(reserva.reserva))return json({estado:'indisponivel'},503);
   let entrada=0,saida=0,recibo=false,resultado:'ok'|'falha'|'invalida'='falha',resposta:ReturnType<typeof validarRespostaGatewayH2>=null;
   try{
    const n=normalizarGatewayH2(await d.gerar(corpoGatewayH2(p)));
    entrada=n.entrada;saida=n.saida;recibo=n.recibo;
    resposta=recibo?validarRespostaGatewayH2(p,n.resposta):null;resultado=resposta?'ok':'invalida';
   }catch{/* nenhuma mensagem externa propagada */}
   try{
    if(await d.rpc('reconciliar',{rid:reserva.reserva,u:id.u,tin:entrada,tout:saida,resultado_ia:resultado,recibo})!==true)
     return json({estado:'indisponivel'},503);
   }catch{return json({estado:'indisponivel'},503);}
   return resposta?json({estado:'proposta',resposta}):json({estado:resultado==='invalida'?'resposta_invalida':'indisponivel'},503);
  }catch{return json({estado:'indisponivel'},503);}
 };
}
