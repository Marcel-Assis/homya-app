import type { criarWorkspaceOrganizacaoH2 } from '../../src/dados/homya2/workspaceOrganizacaoH2';
import type { CadernoMemoriaH2,MemoriaH2 } from '../../src/dados/regras/assistente/memoriaPessoalH2';
import { planejarDiaH2 } from '../../src/dados/regras/assistente/planejamentoAdaptativoH2';
type Workspace=ReturnType<typeof criarWorkspaceOrganizacaoH2>;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;}
function campo(form:HTMLElement,nome:string,tipo:string,valor='',opcional=false){
  const l=el('label',nome),i=el('input');i.type=tipo;i.value=valor;i.required=!opcional;l.append(i);form.append(l);return i;
}
function botao(txt:string,acao:()=>void){const b=el('button',txt);b.type='button';b.addEventListener('click',acao);return b;}
const tipos={fato:'Fato',preferencia:'Preferência',inferencia:'Hipótese não confirmada'};
/** Memória pessoal no próprio dispositivo, sem sincronização nem envio.
 * Nenhum conteúdo é carregado até a pessoa abrir o painel. */
export function painelMemoriaH2(w:Workspace,fuso:string,ativo:()=>boolean){
  const d=el('details'),corpo=el('div'),status=el('p');d.append(el('summary','Memória e privacidade'),el('p','Salva somente neste navegador, separada por conta. Não é enviada à IA. Evite guardar senhas ou segredos. A autorização local ainda não alimenta o planejador.'),status,corpo);status.setAttribute('role','status');
  let c:CadernoMemoriaH2|null=null,ocupado=false,geracao=0;
  const atual=()=>ativo()&&d.isConnected&&d.open;
  async function operar(fn:()=>Promise<CadernoMemoriaH2>){
    if(!atual()||ocupado)return;
    const g=++geracao;ocupado=true;corpo.replaceChildren();status.textContent='Carregando memória…';
    try{const nova=await fn();if(atual()&&g===geracao){c=nova;status.textContent='Memória atualizada.';}}
    catch{if(atual()&&g===geracao){c=null;status.textContent='Memória indisponível. Não foi possível confirmar a alteração; recarregue.';}}
    finally{if(g===geracao){ocupado=false;if(atual())render();}}
  }
  function carregar(){void operar(()=>w.consultarMemoria(fuso));}
  function alterar(comando:unknown){
    if(!c)return;
    const esperada=c.revisao;
    void operar(async()=>{const r=await w.alterarMemoria(esperada,comando,fuso);if(r.estado==='conflito')throw Error('Memória mudou');return r.caderno;});
  }
  function formulario(i?:MemoriaH2){
    const f=el('form'),t=el('textarea'),l=el('label','Informação');t.required=true;t.maxLength=500;t.rows=3;t.value=i?.texto??'';l.append(t);f.append(l);
    const tipo=el('select');
    for(const [v,rotulo] of Object.entries(tipos)){const opt=el('option',rotulo);opt.value=v;tipo.append(opt);}
    if(!i){const lab=el('label','Tipo de informação');lab.append(tipo);f.append(lab);}
    const expira=campo(f,'Expira em (opcional)','date',i?.expira??'',true);
    const b=el('button',i?'Salvar correção':'Adicionar memória');b.type='submit';f.append(b);
    f.addEventListener('submit',e=>{e.preventDefault();if(!atual()||ocupado||!t.value.trim())return;const dados={texto:t.value.trim(),expira:expira.value||null};alterar(i?{acao:'editar',id:i.id,...dados}:{acao:'criar',id:crypto.randomUUID(),tipo:tipo.value,...dados});});return f;
  }
  function render(){
    corpo.replaceChildren();
    if(!c){corpo.append(botao('Recarregar memória',carregar));return;}
    corpo.append(formulario());
    for(const i of c.itens){
      const item=el('section');item.className='subitem-organizacao';item.append(el('h3',tipos[i.tipo]),el('p',i.texto),el('p','Origem: '+(i.origem==='usuario'?'Informado por você':'Hipótese confirmada')+' · Criada: '+i.criada+' · Atualizada: '+i.atualizada+(i.expira?' · Expira: '+i.expira:'')));
      const editar=el('details');editar.append(el('summary','Corrigir'),formulario(i));item.append(editar);
      if(i.tipo==='inferencia')item.append(botao('Confirmar como fato',()=>alterar({acao:'confirmar_inferencia',id:i.id})));
      else item.append(botao(i.usoLocal?'Revogar autorização local':'Permitir uso local futuro',()=>alterar({acao:'permitir_local',id:i.id,permitido:!i.usoLocal})));
      const apagar=el('details');apagar.append(el('summary','Excluir informação'),el('p','Remove o conteúdo deste caderno local.'),botao('Confirmar exclusão',()=>alterar({acao:'apagar',id:i.id})));item.append(apagar);corpo.append(item);
    }
    if(!c.itens.length)corpo.append(el('p','Nenhuma informação salva.'));
    else{const limpar=el('details');limpar.append(el('summary','Excluir toda a memória local'),el('p','Todas as informações deste caderno serão removidas. Não apaga outros dispositivos ou cópias externas.'),botao('Confirmar exclusão de tudo',()=>alterar({acao:'apagar_tudo'})));corpo.append(limpar);}
  }
  d.addEventListener('toggle',()=>{if(d.open){if(!ocupado)carregar();}else{geracao++;ocupado=false;c=null;corpo.replaceChildren();status.textContent='';}});
  return d;
}
const hh=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
/** Planejamento informativo. Só a projeção atualmente visível, um dia e
 * disponibilidade declarada; não há escrita por este painel. */
export function painelPlanejamentoH2(w:Workspace,s:ReturnType<Workspace['snapshot']>,ativo:()=>boolean,bloqueado:boolean,apresentar:(g:number,titulo:string,linhas:readonly string[])=>void){
  const l=s.leitura,p=s.periodo;if(l.estado!=='completo'||l.vista!=='agenda'||!p)return null;
  const {itens}=l;
  const d=el('details'),f=el('form'),saida=el('div');d.append(el('summary','Replanejar diante de um imprevisto'),el('p','Declare sua janela disponível e escolha quais atividades podem mudar. Compromissos e demais itens serão preservados. Você poderá revisar movimentos de horário de tarefas avulsas individualmente. As demais sugestões são informativas.'),f,saida);
  const dia=campo(f,'Dia','date',p.inicio);dia.min=p.inicio;dia.max=p.fim;
  const inicio=campo(f,'Disponível a partir de','time'),fim=campo(f,'Disponível até','time'),agora=campo(f,'Horário a considerar como início do replanejamento','time');
  const sono=campo(f,'Horas de sono (opcional)','number','',true);sono.min='0';sono.max='24';sono.step='0.5';
  const energia=el('select');for(const [v,t] of [['normal','Normal'],['baixa','Baixa'],['alta','Alta']]){const o=el('option',t);o.value=v;energia.append(o);}const le=el('label','Energia declarada');le.append(energia);f.append(le);
  const imp=campo(f,'Horário do imprevisto (opcional)','time','',true),dur=campo(f,'Duração do imprevisto em minutos (opcional)','number','',true);dur.min='1';dur.step='1';
  const lista=el('fieldset');f.append(lista);
  const inputs:HTMLInputElement[]=[];
  function atividades(){
    lista.replaceChildren(el('legend','Atividades que podem mudar'));inputs.length=0;saida.replaceChildren();
    for(const i of itens){
      if(i.dia!==dia.value||i.tipo==='compromisso'||i.estado==='concluida'||i.estado==='pulada')continue;
      const c=el('input');c.type='checkbox';c.value=i.ref;c.disabled=bloqueado;inputs.push(c);const label=el('label');label.append(c,document.createTextNode(i.titulo));lista.append(label);
    }
  }
  dia.addEventListener('change',atividades);atividades();
  const b=el('button','Gerar sugestão local');b.type='submit';b.disabled=bloqueado;f.append(b);
  saida.setAttribute('aria-live','polite');
  f.addEventListener('submit',e=>{
    e.preventDefault();saida.replaceChildren();
    if(!ativo()||bloqueado||w.snapshot().geracao!==s.geracao||dia.value<p.inicio||dia.value>p.fim){saida.append(el('p','Atualize a agenda.'));return;}
    if((imp.value==='')!==(dur.value==='')){saida.append(el('p','Informe horário e duração do imprevisto juntos.'));return;}
    const janela={dia:dia.value,fuso:p.fuso,inicio:inicio.value,fim:fim.value,agora:agora.value,energia:energia.value==='baixa'?'baixa' as const:energia.value==='alta'?'alta' as const:'normal' as const,sonoHoras:sono.value===''?null:Number(sono.value),flexiveis:inputs.filter(c=>c.checked).map(c=>c.value),imprevisto:imp.value?{inicio:imp.value,duracaoMin:Number(dur.value)}:null};
    const r=planejarDiaH2(janela,itens);
    if(r.estado==='invalido'){saida.append(el('p','Confira a janela e os valores informados.'));return;}
    if(r.estado==='dados_insuficientes'){saida.append(el('p','Não é possível propor horários com segurança. Complete horários e durações destes itens:'),...r.refs.map(ref=>el('p',itens.find(i=>i.ref===ref)?.titulo??'Atividade')));return;}
    saida.append(el('h3','Sugestão — nenhuma mudança aplicada'));
    for(const aviso of r.proposta.avisos)saida.append(el('p',aviso));
    const nome=(id:string)=>itens.find(i=>i.ref===id)?.titulo??'Imprevisto';
    for(const conflito of r.proposta.conflitos)saida.append(el('p','Conflito protegido: '+nome(conflito.a)+' / '+nome(conflito.b)+'. Resolva manualmente.'));
    for(const m of r.proposta.mudancas){
      const t=m.acao==='adicionar'?'Imprevisto: '+hh(m.inicio)+' · '+m.duracao+' min':m.acao==='manter'?'Manter '+nome(m.id):m.acao==='mover'?'Sugerir '+nome(m.id)+' às '+hh(m.para):m.acao==='reduzir'?'Sugerir reduzir '+nome(m.id)+' para '+m.para+' min':'Rever ou adiar '+nome(m.id)+' (sem nova data definida)';
      saida.append(el('p',t));
      if(m.acao==='mover'&&!r.proposta.conflitos.length&&itens.some(i=>i.ref===m.id&&i.tipo==='tarefa'&&i.estado==='aberta')){
        saida.append(botao('Revisar novo horário',()=>{
          if(!ativo()||w.snapshot().geracao!==s.geracao)return;
          const proposta=w.prepararPlanejamento(janela,m.id,s.geracao);
          if(proposta.estado!=='revisar'){saida.append(el('p','Proposta indisponível. Atualize a agenda.'));return;}
          apresentar(proposta.geracao,'Confirmar novo horário',[proposta.titulo,'Antes: '+(proposta.anterior??'Sem horário'),'Depois: '+proposta.nova,'A agenda pode ter mudado desde a leitura. Confira outros compromissos.']);
        }));
      }
    }
  });
  return d;
}
