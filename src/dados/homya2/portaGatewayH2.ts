import { validarConfiguracaoH2,type ConfiguracaoTransporteH2 } from './portaPrimeiraFatia';
import { validarPedidoGatewayH2,validarRespostaGatewayH2,validarConsumoGatewayH2 } from '../regras/assistente/gatewayH2';
export function criarPortaGatewayH2(config:ConfiguracaoTransporteH2){
 validarConfiguracaoH2(config);
 const {identidade,obterSessao,origem,chavePublicavel}=config;
 const transporte=config.transporte??fetch;
 async function chamar(corpo:object){
  const s=await obterSessao();
  if(!s||s.titularId!==identidade.titularId||s.sessaoId!==identidade.sessaoId)throw Error('Sessão indisponível');
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),45000);
  try{
   const r=await transporte(origem+'/functions/v1/assistente-h2',{method:'POST',headers:{apikey:chavePublicavel,Authorization:'Bearer '+s.accessToken,'Content-Type':'application/json'},body:JSON.stringify(corpo),signal:ctl.signal,redirect:'error',cache:'no-store'});
   const v:unknown=await r.json(),atual=await obterSessao();
   if(!atual||atual.titularId!==identidade.titularId||atual.sessaoId!==identidade.sessaoId)throw Error('Sessão mudou');
   if(!v||typeof v!=='object'||!('estado' in v))throw Error('Resposta inválida');
   return v;
  }finally{clearTimeout(t);}
 }
 return {
  async propor(v:unknown){
   const p=validarPedidoGatewayH2(v);if(!p)return {estado:'invalido'} as const;
   try{
    const r=await chamar(p);
    if(r.estado==='proposta'&&'resposta' in r){const resposta=validarRespostaGatewayH2(p,r.resposta);if(resposta)return {estado:'proposta',resposta} as const;}
    if(r.estado==='limite'||r.estado==='duplicada'||r.estado==='desativado')return {estado:r.estado} as const;
   }catch{/* Sem retry, sem fallback pago */}
   return {estado:'indisponivel'} as const;
  },
  async consumo(){
   try{const r=await chamar({acao:'consumo'});return r.estado==='consumo'&&'consumo' in r?validarConsumoGatewayH2(r.consumo):null;}
   catch{return null;}
  }
 };
}
