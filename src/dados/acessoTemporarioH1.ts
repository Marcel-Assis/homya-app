import { Platform } from 'react-native';

export type AcessoTemporarioH1 = 'livre'|'verificando'|'permitido'|'negado'|'indisponivel';
type Identidade = {access_token:string;user:{id:string}};
export function entradaTemporariaH1(flag:unknown,plataforma:string,origem:string):boolean {
  return flag==='true'&&plataforma==='web'&&origem==='https://homya.app';
}
export function manutencaoH1Ativa():boolean {
  return entradaTemporariaH1(process.env.EXPO_PUBLIC_H1_MANUTENCAO,Platform.OS,typeof window==='undefined'?'':window.location?.origin??'');
}
let tokenPermitido:string|null=null;
export function definirTokenH1(token:string|null){tokenPermitido=token;}
export function transporteH1Permitido(autorizacao:string|null):boolean {
  return !manutencaoH1Ativa()||(tokenPermitido!==null&&autorizacao==='Bearer '+tokenPermitido);
}
/** A origem autorizada confere a identidade com Supabase Auth, sem senha ou email no corpo. */
export async function verificarAcessoH1(sessao:Identidade,transporte:typeof fetch=fetch):Promise<'permitido'|'negado'|'indisponivel'> {
  if(!sessao.access_token||!sessao.user.id)return 'negado';
  const controle=new AbortController();
  const timer=setTimeout(()=>controle.abort(),8000);
  try{
    const r=await transporte('/__homya/h1/autorizar',{method:'POST',headers:{Authorization:'Bearer '+sessao.access_token,Accept:'application/json'},credentials:'same-origin',cache:'no-store',redirect:'error',signal:controle.signal});
    if(r.status===401||r.status===403)return 'negado';
    if(r.status!==200)return 'indisponivel';
    const j=await r.json();
    return j?.permitido===true&&j.uid===sessao.user.id?'permitido':'negado';
  }catch{return 'indisponivel';}
  finally{clearTimeout(timer);}
}
