// Somente Windows e desenvolvimento pessoal não comercial. SDK oficial instalado em pasta separada.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { criarPonte, interpretarChatGPTLocal, validarContextoLocal } from './ponte-chatgpt.mjs';

if (process.platform !== 'win32' || !process.env.LOCALAPPDATA || !process.env.SystemRoot) {
  console.error('Este protótipo pessoal utiliza o armazenamento seguro do Windows.'); process.exit(2);
}
const sdk = resolve(process.env.HOMYA_SIWC_DEVKIT || '../sign-in-with-chatgpt-devkit', 'packages/local/dist/index.js');
let createChatGPT;
try { ({createChatGPT}=await import(pathToFileURL(sdk).href)); } catch {
  console.error('Compile primeiro o pacote @siwc/local do DevKit oficial, na pasta irmã do Homya.'); process.exit(2);
}
const powershell=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
// DPAPI CurrentUser: bytes sensíveis só em pipes, nunca em argumentos, arquivos em claro ou log.
async function dpapi(bytes, descriptografar) {
  const metodo=descriptografar?'Unprotect':'Protect';
  const comando="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $r=[Security.Cryptography.ProtectedData]::"+metodo+"($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($r))";
  return new Promise((ok,fail)=>{
    const p=spawn(powershell,['-NoLogo','-NoProfile','-NonInteractive','-Command',comando],{windowsHide:true,stdio:['pipe','pipe','ignore'],signal:AbortSignal.timeout(15_000)});
    let saida=''; p.stdout.setEncoding('utf8'); p.stdout.on('data',s=>{saida+=s;if(saida.length>4_000_000)p.kill();});
    p.on('error',()=>fail(new Error('Armazenamento Windows indisponível.')));
    p.stdin.on('error',()=>fail(new Error('Armazenamento Windows indisponível.')));
    p.on('close',c=>{if(c!==0||!saida.trim()||!/^[A-Za-z0-9+/=]+$/.test(saida.trim()))fail(new Error('Armazenamento Windows indisponível.'));else ok(Buffer.from(saida.trim(),'base64'));});
    p.stdin.end(Buffer.from(bytes).toString('base64'));
  });
}
try {
  const teste=randomBytes(16);
  if (!teste.equals(await dpapi(await dpapi(teste,false),true))) throw new Error('DPAPI');
} catch { console.error('Não foi possível verificar a proteção de credenciais do Windows.'); process.exit(2); }
const client=createChatGPT({
  appName:'Homya', appId:'homya-personal-local', redirectPort:0, sendHostId:true,
  storageDir:join(process.env.LOCALAPPDATA,'Homya','chatgpt-local'),
  credentialEncryption:{
    id:'windows-dpapi-current-user', isAvailable:()=>true,
    encrypt:t=>dpapi(Buffer.from(t,'utf8'),false),
    decrypt:async b=>(await dpapi(b,true)).toString('utf8'),
  },
});
const rl=createInterface({input:process.stdin,output:process.stdout});
try {
  if (process.argv.includes('--desconectar')) { await client.disconnect(); console.log('Conexão removida.'); process.exitCode=0; }
  else {
    let sessao=await client.getSession();
    if (!sessao.sharing) {
      const resposta=await rl.question('Conectar sua assinatura ChatGPT ao Homya pessoal local? Digite sim: ');
      if (resposta.trim().toLowerCase()!=='sim') throw new Error('cancelado');
      sessao=await client.signIn();
    }
    if (!sessao.sharing) throw new Error('uso do plano não autorizado');
    const modelos=await client.listModels();
    if (!modelos.length) throw new Error('nenhum modelo disponível');
    modelos.forEach((m,i)=>console.log((i+1)+'. '+m.displayName));
    const indice=Number(await rl.question('Número do modelo para esta sessão: '))-1;
    if (!Number.isInteger(indice)||!modelos[indice]) throw new Error('modelo inválido');
    const modelo=modelos[indice].slug;
    if (process.argv.includes('--teste')) {
      const sim=await rl.question('Executar uma solicitação fictícia usando sua franquia ChatGPT? Digite sim: ');
      if(sim.trim().toLowerCase()!=='sim')throw new Error('cancelado');
      const contexto=validarContextoLocal({texto:'Crie uma tarefa de arrumar a sala amanhã.',hoje:'2026-12-02',agora:'08:00',itens:[],memoria:[]});
      const p=await interpretarChatGPTLocal(client,modelo,contexto,AbortSignal.timeout(120_000));
      if (!p?.intencoes.some(i=>i.tipo==='criar_tarefa')) throw new Error('contrato');
      console.log('Conexão, modelo e resposta tipada confirmados. Nenhuma gravação realizada.');
    } else {
      const codigo=randomBytes(32).toString('hex');
      const server=criarPonte({codigo,interpretar:(contexto,signal)=>interpretarChatGPTLocal(client,modelo,contexto,signal)});
      await new Promise((ok,fail)=>{server.once('error',fail);server.listen(8765,'127.0.0.1',ok);});
      console.log('Ponte pessoal local pronta. Modelo: '+modelos[indice].displayName);
      console.log('Cole este código SOMENTE na tela local do Homya (não no chat): '+codigo);
      console.log('Encerre esta janela para parar a ponte. Uso: https://chatgpt.com/settings/usage');
      process.once('SIGINT',()=>{server.close();process.exit(0);});
    }
  }
} catch {
  console.error('Operação não concluída. Confira a conexão e permissões em https://chatgpt.com/settings/usage. Nenhum fallback pago automático.');
  process.exitCode=1;
} finally {rl.close();}
