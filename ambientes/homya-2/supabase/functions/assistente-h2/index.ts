// Candidata isolada H2. Não implantar sem validação e autorização.
// Deno: bundle deve resolver os imports compartilhados antes da publicação.
import { criarHandlerGatewayH2 } from "../../../../../src/dados/regras/assistente/handlerGatewayH2.ts";
import { MODELO_H2 } from "../../../../../src/dados/regras/assistente/gatewayH2.ts";
const url=Deno.env.get('SUPABASE_URL')??'',anon=Deno.env.get('SUPABASE_ANON_KEY')??'',service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')??'';
const chave=Deno.env.get('GEMINI_API_KEY')??'',origem=Deno.env.get('HOMYA_H2_IA_ORIGEM_WEB')??'https://lab.homya.app';
const habilitado=Deno.env.get('HOMYA_H2_IA_HABILITADA')==='sim'&&Deno.env.get('ASSISTENTE_PROVEDOR')==='gemini'&&Deno.env.get('ASSISTENTE_GEMINI_PAGO')==='sim'&&
 (Deno.env.get('ASSISTENTE_MODELO')??MODELO_H2)===MODELO_H2&&!!chave&&!!anon&&!!service&&
 (url==='https://tfqhesvkpmleiligoekr.supabase.co'||Deno.env.get('HOMYA_H2_IA_TESTE_LOCAL')==='sim'&&url==='http://kong:8000');
async function requisitar(alvo:string,init:RequestInit,prazo:number){
 const r=await fetch(alvo,{...init,redirect:'error',signal:AbortSignal.timeout(prazo)});
 if(!r.ok)throw Error('Indisponível');return await r.json() as unknown;
}
Deno.serve(criarHandlerGatewayH2({
 origemWeb:origem,habilitado,tetoGlobal:Deno.env.get('ASSISTENTE_TETO_GLOBAL_MICRO'),tetoPessoa:Deno.env.get('ASSISTENTE_TETO_PESSOA_MICRO'),
 async autenticar(token){
  // Auth verifica o JWT na origem do próprio H2. Só depois interpretar
  // as claims do mesmo token; banco verifica a sessão viva e flags atuais.
  const bruto=await requisitar(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:'Bearer '+token}},8000);
  if(!bruto||typeof bruto!=='object'||!('id' in bruto)||typeof bruto.id!=='string')return null;
  const partes=token.split('.');if(partes.length!==3)return null;
  const payload=partes[1].replaceAll('-','+').replaceAll('_','/');
  const c=JSON.parse(atob(payload.padEnd(Math.ceil(payload.length/4)*4,'=')));
  if(c.sub!==bruto.id||c.role!=='authenticated'||c.is_anonymous!==false||typeof c.session_id!=='string'||typeof c.exp!=='number'||c.exp<=Date.now()/1000)return null;
  return {u:bruto.id,s:c.session_id};
 },
 rpc:(nome,p)=>requisitar(url+'/rest/v1/rpc/h2_ia_'+nome,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify(p)},8000),
 gerar:corpo=>requisitar('https://generativelanguage.googleapis.com/v1beta/models/'+MODELO_H2+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':chave},body:JSON.stringify(corpo)},20000),
}));
