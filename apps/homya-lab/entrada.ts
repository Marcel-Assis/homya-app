// Entrada web H2 independente: nenhum import de Expo Router, H1, PWA ou telemetria.
import { criarPainelOrganizacaoH2 } from './organizacao';
import type { criarWorkspaceOrganizacaoH2 } from '../../src/dados/homya2/workspaceOrganizacaoH2';
import { criarAuthH2 } from '../../src/dados/homya2/authH2';
import { resolverEntradaLabH2 } from '../../src/dados/homya2/entradaLabH2';
import type { criarWorkspacePrimeiraFatia } from '../../src/dados/homya2/workspacePrimeiraFatia';
import type { ItemPrimeiraFatia } from '../../src/dados/regras/assistente/primeiraFatia';

type Workspace=ReturnType<typeof criarWorkspacePrimeiraFatia>;
type Tarefa=Extract<ItemPrimeiraFatia,{tipo:'tarefa'}>;
type Auth=ReturnType<typeof criarAuthH2>;
const root=document.querySelector<HTMLElement>('#lab');
if(!root)throw Error('Entrada indisponível');
const painel=root;
const config=resolverEntradaLabH2({plataforma:'web',origemPagina:location.origin,
  ativacao:process.env.EXPO_PUBLIC_HOMYA_H2_HABILITADO,chavePublicavel:process.env.EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL,agora:new Date()});
let auth:Auth|null=null;
let w:Workspace|null=null;
let organizacao:ReturnType<typeof criarWorkspaceOrganizacaoH2>|null=null;
let painelOrganizacao:ReturnType<typeof criarPainelOrganizacaoH2>|null=null;
const organizacaoAtiva=process.env.EXPO_PUBLIC_HOMYA_H2_ORGANIZACAO==='true';
let ocupado=false;
let geracao=0;
let mensagem='';
let rascunho={titulo:'',dia:config?.inicio??'',hora:''};

function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string):HTMLElementTagNameMap[K]{
  const n=document.createElement(tag);
  if(txt!==undefined)n.textContent=txt;
  return n;
}
function botao(titulo:string,acao:()=>void,disabled=false,secundario=false){
  const b=el('button',titulo);b.type='button';b.disabled=disabled;
  if(secundario)b.className='secundario';
  b.addEventListener('click',acao);return b;
}
function campo(rotulo:string,tipo:string,valor='',max?:number){
  const l=el('label',rotulo),i=el('input');
  i.type=tipo;i.value=valor;i.required=tipo!=='time';i.disabled=ocupado;
  if(max)i.maxLength=max;
  l.append(i);return {l,i};
}
const textos={
  nenhuma:'',confirmado:'Alteração confirmada.',conflito:'Os dados mudaram. Atualize a agenda.',
  recusado:'Alteração recusada. Confira os dados.',indeterminado:'Resultado incerto. Recupere a operação antes de continuar.',
  pendente:'Operação pendente.',invalido:'Confira os dados informados.',diario_indisponivel:'Diário seguro indisponível. Novas alterações bloqueadas.',
};
function status(txt:string){
  const p=el('p',txt);p.setAttribute('role','status');p.className='status';return p;
}
function acessoLegado(){
  // Não tentar apagar caches/registrations automaticamente. Uma origem que
  // já tinha H1 pode continuar controlada pelo SW anterior até limpeza manual.
  return Boolean(navigator.serviceWorker?.controller);
}
async function executar(acao:()=>Promise<unknown>){
  if(ocupado||!w||acessoLegado())return;
  const sessao=geracao;
  ocupado=true;mensagem='';render();
  try{await acao();}catch{if(sessao===geracao)mensagem='Não foi possível confirmar a solicitação.';}
  finally{if(sessao===geracao){ocupado=false;render();}}
}
async function sair(){
  const cliente=auth;
  ++geracao;auth=null;w?.encerrar();w=null;organizacao?.encerrar();organizacao=null;painelOrganizacao=null;ocupado=true;mensagem='';rascunho={titulo:'',dia:config?.inicio??'',hora:''};render();
  try{if(cliente&&!await cliente.sair())mensagem='Sessão local encerrada. Revogação remota não confirmada.';}
  catch{mensagem='Sessão local encerrada. Revogação remota não confirmada.';}
  finally{ocupado=false;render();}
}
function login(){
  const f=el('form');f.className='painel';
  const email=campo('E-mail','email'),senha=campo('Senha','password');
  email.i.autocomplete='username';senha.i.autocomplete='current-password';
  const b=el('button',ocupado?'Entrando…':'Entrar no Lab');b.type='submit';b.disabled=ocupado;
  f.append(el('h2','Acesso pessoal'),email.l,senha.l,b);
  f.addEventListener('submit',async e=>{
    e.preventDefault();
    if(ocupado||!config||acessoLegado()||!email.i.value.trim()||!senha.i.value)return;
    const usuario=email.i.value.trim(),segredo=senha.i.value;senha.i.value='';
    const g=++geracao;
    ocupado=true;mensagem='';render();
    let cliente:Auth|null=null;
    try{
      cliente=criarAuthH2(config.config,{recibosHabilitados:false,organizacaoHabilitada:organizacaoAtiva,iaHabilitada:organizacaoAtiva&&process.env.EXPO_PUBLIC_HOMYA_H2_IA==='true'});
      auth=cliente;
      if(!await cliente.entrar(usuario,segredo)){if(g!==geracao)return;mensagem='Não foi possível entrar. Confira suas credenciais.';return;}
      if(g!==geracao||acessoLegado())return;
      const workspace=await cliente.criarWorkspace();
      if(!workspace){mensagem='Não foi possível preparar o acesso seguro.';return;}
      if(g!==geracao)return;
      if(organizacaoAtiva){
        const nova=await cliente.criarOrganizacao();
        if(g!==geracao||!nova){mensagem='Não foi possível preparar a organização segura.';return;}
        organizacao=nova;
        painelOrganizacao=criarPainelOrganizacaoH2(nova,{inicio:config.inicio,fim:config.fim,fuso:config.fuso},()=>g===geracao&&!acessoLegado());
        await nova.consultar('agenda',{versao:1,tipo:'consultar',inicio:config.inicio,fim:config.fim,fuso:config.fuso});
      }
      if(g!==geracao)return;
      w=workspace;
      await workspace.consultar({versao:1,tipo:'consultar',inicio:config.inicio,fim:config.fim,fuso:config.fuso});
    }catch{mensagem='Homya Lab indisponível. Tente novamente.';}
    finally{
      if(cliente&&(!w||g!==geracao)){if(auth===cliente){auth=null;organizacao?.encerrar();organizacao=null;painelOrganizacao=null;}await cliente.sair();}
      if(g===geracao){ocupado=false;render();}
    }
  });
  return f;
}
function agenda(workspace:Workspace){
  const s=workspace.snapshot(),box=el('section');box.className='painel';
  const titulo=el('h2','Agenda pessoal');box.append(titulo,el('p',config?.inicio+' a '+config?.fim));
  const bloquear=ocupado||s.ocupado||s.precisaRepetir||s.operacao==='diario_indisponivel';
  const atualiza=()=>void executar(()=>workspace.consultar({versao:1,tipo:'consultar',inicio:config!.inicio,fim:config!.fim,fuso:config!.fuso}));
  box.append(botao('Atualizar agenda',atualiza,ocupado,true));
  if(textos[s.operacao])box.append(status(textos[s.operacao]));
  if(s.precisaRepetir)box.append(botao('Recuperar operação pendente',()=>void executar(()=>workspace.repetir(true)),ocupado));
  if(s.leitura==='indisponivel'){box.append(status('Agenda indisponível. Isso não significa que esteja vazia.'));return box;}
  if(s.leitura==='limite')box.append(status('Limite de registros atingido. Nem todos estão visíveis.'));
  if(s.leitura!=='completo'&&s.leitura!=='limite'){box.append(status('Carregando agenda…'));return box;}
  const itens=el('ul');itens.className='itens';
  if(!s.itens.length)box.append(el('p','Nenhum item neste período.'));
  for(const item of s.itens){
    const li=el('li');li.append(el('h3',item.titulo),el('p',item.dia+' · '+(item.hora??'Sem horário')));
    if(item.tipo==='compromisso')li.append(el('p','Compromisso'+(item.fim?' · termina '+item.fim:'')));
    else{
      const acao=(tipo:'concluir'|'reabrir')=>{
        if(workspace.snapshot().itens!==s.itens){atualiza();return;}
        void executar(()=>workspace.alterar({tipo,ref:item.ref,revisao:item.revisao,geracao:s.geracao},true));
      };
      li.append(el('p',item.estado==='concluida'?'Concluída':'Pendente'),botao(item.estado==='concluida'?'Reabrir':'Concluir',()=>acao(item.estado==='concluida'?'reabrir':'concluir'),bloquear,true));
      if(item.estado==='aberta'){
        const editar=el('details'),sum=el('summary','Reagendar');editar.append(sum);
        const f=el('form'),dia=campo('Nova data','date',item.dia),hora=campo('Novo horário (opcional)','time',item.hora??'');
        const salvar=el('button','Confirmar reagendamento');salvar.type='submit';salvar.disabled=bloquear;
        f.append(dia.l,hora.l,salvar);
        f.addEventListener('submit',e=>{
          e.preventDefault();
          if(bloquear||!workspace.snapshot().itens.includes(item as Readonly<Tarefa>)){atualiza();return;}
          void executar(()=>workspace.alterar({tipo:'reagendar',ref:item.ref,revisao:item.revisao,geracao:s.geracao,dia:dia.i.value,hora:hora.i.value||null},true));
        });
        editar.append(f);li.append(editar);
      }
    }
    itens.append(li);
  }
  box.append(itens);
  const f=el('form');f.className='nova';
  const nome=campo('Título','text',rascunho.titulo,120),dia=campo('Data','date',rascunho.dia),hora=campo('Horário (opcional)','time',rascunho.hora);
  for(const [chave,i] of [['titulo',nome.i],['dia',dia.i],['hora',hora.i]] as const){
    i.disabled=bloquear;i.addEventListener('input',()=>{rascunho[chave]=i.value;});
  }
  const criar=el('button','Criar tarefa');criar.type='submit';criar.disabled=bloquear;
  f.append(el('h3','Nova tarefa'),nome.l,dia.l,hora.l,criar);
  f.addEventListener('submit',e=>{
    e.preventDefault();
    if(bloquear)return;
    const comando={tipo:'criar' as const,titulo:nome.i.value,dia:dia.i.value,hora:hora.i.value||null};
    void executar(async()=>{
      const r=await workspace.alterar(comando,true);
      if(w===workspace&&r.operacao==='confirmado')rascunho={titulo:'',dia:config!.inicio,hora:''};
    });
  });
  box.append(f);return box;
}
function render(){
  painel.replaceChildren(el('h1','Homya Lab'));
  if(!config){painel.append(status('Homya Lab indisponível.'));return;}
  if(acessoLegado()){painel.append(status('Acesso bloqueado: esta origem ainda está sob controle de um service worker anterior. Limpe apenas os dados do site lab.homya.app antes de entrar.'));return;}
  if(mensagem)painel.append(status(mensagem));
  if(!w){painel.append(login());return;}
  painel.append(botao('Sair do Lab',()=>void sair(),false,true));
  if(painelOrganizacao){painel.append(painelOrganizacao.elemento);painelOrganizacao.render();const avulsas=el('details');avulsas.append(el('summary','Criar, concluir ou reagendar tarefas avulsas'),agenda(w));painel.append(avulsas);}
  else painel.append(agenda(w));
}
navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(acessoLegado())void sair();});
render();
