import type { criarWorkspaceOrganizacaoH2 } from '../../src/dados/homya2/workspaceOrganizacaoH2';
import { categoriasComprasH2,compararOfertasH2,resumirComprasH2,type CadernoComprasH2,type NecessidadeH2 } from '../../src/dados/regras/assistente/comprasH2';
import { resumirFeedbackH2 } from '../../src/dados/regras/assistente/indicadoresH2';
type Workspace=ReturnType<typeof criarWorkspaceOrganizacaoH2>;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;}
const moeda=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
function hoje(fuso:string){const p=new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k)?.value??'').join('-');}
function botao(t:string,fn:()=>void){const b=el('button',t);b.type='button';b.addEventListener('click',fn);return b;}
function campo(f:HTMLElement,t:string,tipo='text',valor='',opcional=false){
 const l=el('label',t),i=el('input');i.type=tipo;i.value=valor;i.required=!opcional;if(tipo==='number')i.step='1';l.append(i);f.append(l);return i;
}
function valor(f:HTMLElement,t:string,centavos:number|null=null){const i=campo(f,t,'number',centavos===null?'':String(centavos/100),true);i.min='0';i.step='0.01';return i;}
function centavos(v:string){if(v==='')return null;const n=Number(v);if(!Number.isFinite(n)||n<0||Math.round(n*100)/100!==n)throw Error('Valor inválido');return Math.round(n*100);}
function selecao(f:HTMLElement,t:string,opcoes:readonly (readonly [string,string])[],v:string){const l=el('label',t),s=el('select');for(const [x,n] of opcoes){const o=el('option',n);o.value=x;s.append(o);}s.value=v;l.append(s);f.append(l);return s;}
function confirmar(t:string,fn:()=>void){const d=el('details');d.append(el('summary',t),botao('Confirmar',fn));return d;}
const categorias=['Alimentação','Higiene','Casa','Vestuário','Tecnologia','Outros'];
const rotulos=Object.fromEntries(categoriasComprasH2.map((c,i)=>[c,categorias[i]]));
export function painelComprasH2(w:Workspace,fuso:string,ativo:()=>boolean){
 const d=el('details'),corpo=el('div'),status=el('p');d.append(el('summary','Compras e necessidades'),el('p','Lista local e preços registrados por você. Não há pesquisa automática nem confirmação de disponibilidade. Confira a loja antes de comprar.'),status,corpo);status.setAttribute('role','status');
 let c:CadernoComprasH2|null=null,ocupado=false,g=0;
 const atual=()=>ativo()&&d.isConnected&&d.open;
 async function operar(fn:()=>Promise<CadernoComprasH2>){
  if(!atual()||ocupado)return;
  const n=++g;ocupado=true;corpo.replaceChildren();status.textContent='Carregando…';
  try{const v=await fn();if(atual()&&n===g){c=v;status.textContent='Lista atualizada.';}}
  catch{if(atual()&&n===g){c=null;status.textContent='Não foi possível confirmar. Recarregue os dados.';}}
  finally{if(n===g){ocupado=false;if(atual())render();}}
 }
 const carregar=()=>void operar(()=>w.consultarCompras());
 function alterar(cmd:unknown){if(!c)return;const r=c.revisao;void operar(async()=>{const n=await w.alterarCompras(r,cmd,fuso);if(n.estado!=='confirmado')throw Error('Lista mudou');return n.caderno;});}
 function formulario(i?:NecessidadeH2){
  const f=el('form'),titulo=campo(f,'O que você precisa?','text',i?.titulo??''),esp=campo(f,'Especificação','text',i?.especificacao??'',true);
  titulo.maxLength=120;esp.maxLength=500;
  const cat=selecao(f,'Categoria',categoriasComprasH2.map(x=>[x,rotulos[x]] as const),i?.categoria??'outros');
  const qtd=campo(f,'Quantidade','number',String(i?.quantidade??1));qtd.min='1';qtd.max='10000';
  const unidade=campo(f,'Unidade (ex.: unidade, g, ml)','text',i?.unidade??'unidade');unidade.maxLength=30;
  const prio=selecao(f,'Prioridade',[['baixa','Baixa'],['normal','Normal'],['alta','Alta']],i?.prioridade??'normal'),orc=valor(f,'Orçamento total (R$)',i?.orcamentoCentavos??null);
  if(i)f.append(el('p','Alterar produto, especificação, unidade ou quantidade remove ofertas antigas para evitar comparações incorretas.'));
  const b=el('button',i?'Salvar necessidade':'Adicionar necessidade');b.type='submit';f.append(b);
  f.addEventListener('submit',e=>{e.preventDefault();if(!atual()||ocupado)return;try{alterar({acao:i?'editar':'criar',id:i?.id??crypto.randomUUID(),dados:{titulo:titulo.value.trim(),especificacao:esp.value.trim(),categoria:cat.value,quantidade:Number(qtd.value),unidade:unidade.value.trim(),prioridade:prio.value,orcamentoCentavos:centavos(orc.value)}});}catch{status.textContent='Confira os campos.';}});
  return f;
 }
 function novaOferta(i:NecessidadeH2){
  const box=el('details'),f=el('form');box.append(el('summary','Registrar preço encontrado'),el('p','Informe uma oferta que corresponda à especificação e unidade da necessidade.'),f);
  const loja=campo(f,'Loja'),url=campo(f,'Link HTTPS','url'),data=campo(f,'Data da consulta','date',hoje(fuso));data.max=hoje(fuso);
  const qtd=campo(f,'Quantidade por pacote ('+i.unidade+')','number','1');qtd.min='1';qtd.max='10000';
  const preco=valor(f,'Preço do pacote (R$)');preco.required=true;const frete=valor(f,'Frete total (R$; vazio se desconhecido)');
  const b=el('button','Salvar preço informado');b.type='submit';f.append(b);
  f.addEventListener('submit',e=>{e.preventDefault();if(!atual()||ocupado)return;try{alterar({acao:'oferta',id:i.id,oferta:{id:crypto.randomUUID(),loja:loja.value.trim(),url:url.value.trim(),observada:data.value,unidades:Number(qtd.value),precoCentavos:centavos(preco.value),freteCentavos:centavos(frete.value)}});}catch{status.textContent='Confira os valores.';}});return box;
 }
 function render(){
  corpo.replaceChildren();if(!c){corpo.append(botao('Recarregar',carregar));return;}
  const r=resumirComprasH2(c);
  corpo.append(el('p',r.abertas+' pendentes · '+r.adiadas+' adiadas · '+r.compradas+' compradas'),el('p','Orçamento conhecido das pendências: '+moeda(r.orcamentoConhecidoCentavos)+' ('+r.semOrcamento+' sem orçamento). Gasto registrado: '+moeda(r.gastoRegistradoCentavos)+' ('+r.comprasSemValor+' compras sem valor).'));
  const novo=el('details');novo.append(el('summary','Nova necessidade'),formulario());corpo.append(novo);
  for(const i of [...c.itens].sort((a,b)=>a.categoria.localeCompare(b.categoria)||a.titulo.localeCompare(b.titulo))){
   const item=el('section');item.className='subitem-organizacao';item.append(el('h3',i.titulo),el('p',rotulos[i.categoria]+' · '+i.quantidade+' '+i.unidade+' · '+i.prioridade+' · '+i.estado),el('p',i.especificacao||'Sem especificação adicional'),el('p','Orçamento: '+(i.orcamentoCentavos===null?'Não definido':moeda(i.orcamentoCentavos))));
   if(i.estado!=='comprada'){const ed=el('details');ed.append(el('summary','Editar necessidade'),formulario(i));item.append(ed);}
   for(const o of compararOfertasH2(i,hoje(fuso))){
    const oferta=el('div');oferta.className='subitem-organizacao';
    const link=el('a','Abrir oferta informada');link.href=o.oferta.url;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
    oferta.append(el('strong',o.oferta.loja),el('p','Informado em '+o.oferta.observada+' · '+(o.atual?'Até 7 dias; não verificado':'Preço antigo ou data inconsistente')),el('p',o.pacotes+' pacote(s) · subtotal '+moeda(o.subtotalCentavos)+' · '+(o.totalCentavos===null?'Frete desconhecido':'Total estimado '+moeda(o.totalCentavos))),el('p',o.dentroOrcamento===null?'Orçamento não comparável':o.dentroOrcamento?'Dentro do orçamento informado':'Acima do orçamento informado'),link,confirmar('Excluir preço',()=>alterar({acao:'retirar_oferta',id:i.id,ofertaId:o.oferta.id})));item.append(oferta);
   }
   if(i.estado==='aberta'){
    item.append(novaOferta(i));const comprar=el('details'),f=el('form');comprar.append(el('summary','Registrar compra realizada'),f);const total=valor(f,'Total realmente pago (R$; opcional)');const b=el('button','Registrar como comprada');b.type='submit';f.append(b);f.addEventListener('submit',e=>{e.preventDefault();if(!atual()||ocupado)return;try{alterar({acao:'comprar',id:i.id,totalCentavos:centavos(total.value)});}catch{status.textContent='Confira o valor.';}});item.append(comprar,botao('Adiar',()=>alterar({acao:'adiar',id:i.id})));
   }else{if(i.compra)item.append(el('p','Comprada em '+i.compra.dia+' · '+(i.compra.totalCentavos===null?'Valor não registrado':moeda(i.compra.totalCentavos))));item.append(confirmar('Reabrir necessidade (remove registro de compra atual)',()=>alterar({acao:'reabrir',id:i.id})));}
   item.append(confirmar('Excluir necessidade',()=>alterar({acao:'apagar',id:i.id})));corpo.append(item);
  }
  if(c.itens.length)corpo.append(confirmar('Excluir toda a lista local',()=>alterar({acao:'apagar_tudo'})));
 }
 d.addEventListener('toggle',()=>{if(d.open){if(!ocupado)carregar();}else{g++;ocupado=false;c=null;corpo.replaceChildren();status.textContent='';}});
 return d;
}
export function painelIndicadoresH2(w:Workspace,ativo:()=>boolean){
 const d=el('details'),corpo=el('div'),status=el('p');d.append(el('summary','Evolução e feedback'),el('p','Apenas avaliações voluntárias registradas neste navegador. Não representa todas as ações nem uma nota geral da sua vida.'),status,corpo);status.setAttribute('role','status');
 let g=0;async function carregar(){const n=++g;corpo.replaceChildren();status.textContent='Carregando…';try{
 const c=await w.consultarIndicadores();if(!ativo()||!d.isConnected||!d.open||n!==g)return;
 const r=resumirFeedbackH2(c);status.textContent='';corpo.append(el('p',r.total?'De '+r.total+' avaliações: '+r.resolveu+' resolveram, '+r.emParte+' em parte, '+r.nao+' não resolveram.':'Nenhuma avaliação registrada.'));
 if(r.total)corpo.append(confirmar('Excluir avaliações locais',()=>void (async()=>{try{const a=await w.apagarIndicadores(c.revisao);if(a.estado!=='confirmado')throw Error('Conflito');if(ativo()&&d.isConnected&&d.open)await carregar();}catch{status.textContent='Não foi possível confirmar a exclusão.';}})()));
 }catch{if(ativo()&&d.open&&n===g)status.textContent='Avaliações indisponíveis.';}}
 d.addEventListener('toggle',()=>{if(d.open)void carregar();else{g++;corpo.replaceChildren();status.textContent='';}});return d;
}
export function painelFeedbackH2(w:Workspace,s:ReturnType<Workspace['snapshot']>,ativo:()=>boolean,recarregar:()=>void){
 if(!s.feedback)return null;const id=s.feedback.id,box=el('section');box.className='subitem-organizacao';box.append(el('h3','Isso resolveu o que você precisava?'),el('p','Opcional. A avaliação fica neste navegador.'));
 const motivo=selecao(box,'Motivo (opcional)',[['','Sem motivo'],['tempo','Tempo'],['clareza','Clareza'],['adaptacao','Adaptação'],['outro','Outro']],'');
 const status=el('p');status.setAttribute('role','status');let ocupado=false;
 for(const [v,t] of [['resolveu','Resolveu'],['em_parte','Em parte'],['nao','Não resolveu']])box.append(botao(t,()=>void (async()=>{if(!ativo()||ocupado)return;ocupado=true;try{const r=await w.responderFeedback(id,v,motivo.value||null);if(!ativo()||!box.isConnected)return;if(r.estado==='confirmado'||r.estado==='obsoleto')recarregar();else if(r.estado==='limite'){box.replaceChildren(el('p','Limite de avaliações de hoje atingido.'));}else status.textContent='Não foi possível salvar. Tente novamente.';}finally{ocupado=false;}})()));
 box.append(botao('Dispensar',()=>{w.dispensarFeedback(id);recarregar();}),status);return box;
}
