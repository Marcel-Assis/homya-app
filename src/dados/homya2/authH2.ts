import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../../ambientes/homya-2/tipos/database.types';
import { criarConsultaRecibosH2 } from '../regras/assistente/recibosH2';
import { criarCasosPrimeiraFatia } from '../regras/assistente/casosPrimeiraFatia';
import { criarPortaRpcPrimeiraFatia, criarPortaRpcRecibosH2, validarConfiguracaoH2, type ConfiguracaoH2, type SessaoH2 } from './portaPrimeiraFatia';
import { criarDiarioWebH2 } from './diarioH2';
import { criarWorkspaceOrganizacaoH2 } from './workspaceOrganizacaoH2';
import { criarWorkspacePrimeiraFatia } from './workspacePrimeiraFatia';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Claims só são aceitas depois de getClaims(jwt) do SDK. Não usar para conceder
 * autorização local: o servidor ainda valida sessão e flag na base. */
export function identificarSessaoH2(claims:unknown,usuarioId:string,accessToken:string):SessaoH2|null {
  if(!claims||typeof claims!=='object')return null;
  const c=claims as Record<string,unknown>;
  if(c.role!=='authenticated'||c.is_anonymous!==false||c.sub!==usuarioId||
      !UUID.test(usuarioId)||typeof c.session_id!=='string'||!UUID.test(c.session_id)||
      typeof c.exp!=='number'||!Number.isFinite(c.exp)||c.exp<=Date.now()/1000||!accessToken)return null;
  return {accessToken,titularId:usuarioId,sessaoId:c.session_id};
}

/**
 * Cliente candidato do Lab web. Instanciar apenas em hospedeiro privado após
 * aprovação de ativação. Não importa o cliente H1, não detecta links/callbacks,
 * não persiste tokens e não oferece cadastro. Recarregar exige novo login;
 * o diário cifrado permanece separado por titular. Sem publicação de rota.
 */
export function criarAuthH2(config:ConfiguracaoH2, opcoes?:Readonly<{recibosHabilitados:boolean;organizacaoHabilitada?:boolean;iaHabilitada?:boolean}>) {
  const recibosHabilitados=opcoes?.recibosHabilitados===true;
  validarConfiguracaoH2(config);
  const destino=config.origem;
  const restrito:typeof fetch=(entrada,opcoes)=>{
    const alvo=typeof entrada==='string'?entrada:entrada instanceof URL?entrada.href:entrada.url;
    if(new URL(alvo).origin!==destino)throw Error('Destino H2 inválido');
    return fetch(entrada,{...opcoes,redirect:'error',cache:'no-store'});
  };
  const cliente=createClient<Database>(destino,config.chavePublicavel,{
    auth:{storageKey:'homya-2-auth-memoria-'+config.ambiente,persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{fetch:restrito},
  });
  let encerrado=false;
  let entrando=false;
  let ativo=false;
  let organizacao:ReturnType<typeof criarWorkspaceOrganizacaoH2>|null=null;
  let workspace:ReturnType<typeof criarWorkspacePrimeiraFatia>|null=null;
  async function obterSessao():Promise<SessaoH2|null> {
    if(encerrado||!ativo)return null;
    try {
      const {data,error}=await cliente.auth.getSession();
      const s=data.session;
      if(error||!s||encerrado||!ativo)return null;
      const {data:verificado,error:falha}=await cliente.auth.getClaims(s.access_token);
      if(falha||!verificado||encerrado||!ativo)return null;
      return identificarSessaoH2(verificado.claims,s.user.id,s.access_token);
    }catch {return null;}
  }
  async function entrar(email:string,senha:string):Promise<boolean> {
    if(encerrado||entrando||ativo)return false;
    entrando=true;
    try {
      const {error}=await cliente.auth.signInWithPassword({email, password:senha});
      if(error||encerrado)return false;
      ativo=true;
      if(await obterSessao())return true;
      ativo=false;
      await cliente.auth.signOut({scope:'local'});
      return false;
    }catch {ativo=false;return false;}
    finally {entrando=false;}
  }
  async function criarWorkspace() {
    const sessao=await obterSessao();
    if(!sessao||encerrado)return null;
    if(workspace)return workspace;
    const diario=criarDiarioWebH2(config.ambiente,sessao.titularId);
    const contexto={...config,identidade:{titularId:sessao.titularId,sessaoId:sessao.sessaoId},obterSessao};
    const porta=criarPortaRpcPrimeiraFatia(contexto);
    // Somente composição confiável e aprovação específica após RPC validada.
    // Nenhum hospedeiro atual habilita recibos; autorização permanece no servidor.
    const recibos=recibosHabilitados?criarConsultaRecibosH2(criarPortaRpcRecibosH2(contexto)):undefined;
    workspace=criarWorkspacePrimeiraFatia(criarCasosPrimeiraFatia(porta),()=>crypto.randomUUID(),diario,recibos);
    return workspace;
  }
  async function criarOrganizacao(){
    if(opcoes?.organizacaoHabilitada!==true)return null;
    const sessao=await obterSessao();
    if(!sessao||encerrado)return null;
    if(!organizacao)organizacao=criarWorkspaceOrganizacaoH2({...config,identidade:{titularId:sessao.titularId,sessaoId:sessao.sessaoId},obterSessao,transporte:restrito},()=>crypto.randomUUID(),opcoes?.iaHabilitada===true);
    return organizacao;
  }
  async function sair():Promise<boolean> {
    // Não permitir logout concorrente com login: o hospedeiro deve aguardar login.
    if(entrando)return false;
    encerrado=true;
    ativo=false;
    workspace?.encerrar();workspace=null;organizacao?.encerrar();organizacao=null;
    try {
      const {error}=await cliente.auth.signOut({scope:'local'});
      return !error;
    }catch {return false;}
  }
  return {entrar,criarWorkspace,criarOrganizacao,sair};
}
