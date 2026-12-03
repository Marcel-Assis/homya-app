import { painelComprasH2,painelIndicadoresH2,painelFeedbackH2 } from './compras-indicadores';
import { painelLembretesH2 } from './lembretes';
import { painelMemoriaH2,painelPlanejamentoH2 } from './memoria-planejamento';
import { painelConversacionalH2 } from './conversacional';
import type { criarWorkspaceOrganizacaoH2,VistaOrganizacaoH2 } from '../../src/dados/homya2/workspaceOrganizacaoH2';
import type { ItemDominioH2 } from '../../src/dados/regras/assistente/dominiosH2';
import type { SerieVisivelH2 } from '../../src/dados/regras/assistente/recorteSeriesH2';
import { validarPedidoPrimeiraFatia } from '../../src/dados/regras/assistente/primeiraFatia';
type Workspace=ReturnType<typeof criarWorkspaceOrganizacaoH2>;
type Campo={nome:string;rotulo:string;tipo?:string;valor?:string;opcoes?:readonly (readonly [string,string])[];opcional?:boolean};
const vistas:readonly (readonly [VistaOrganizacaoH2,string])[]=[['agenda','Agenda'],['tarefas','Tarefas'],['compromissos','Compromissos'],['series','Recorrências'],['ocorrencias','Ocorrências'],['habitos','Hábitos'],['rotinas','Rotinas']];
const mensagens:Record<string,string>={confirmado:'Alteração confirmada.',conflito:'Os dados mudaram. Revise novamente.',recusado:'Alteração recusada. Confira os dados.',pendente:'Operação pendente. Recupere antes de continuar.',indeterminado:'Resultado incerto. Recupere a operação.',diario_indisponivel:'Diário seguro indisponível.',invalido:'Confira os dados.',ocupado:'Há uma operação em andamento.',obsoleto:'A proposta não está mais atual.'};
const estados:Record<string,string>={aberta:'Pendente',concluida:'Concluída',prevista:'Prevista',reagendada:'Reagendada',pulada:'Pulada',ativo:'Ativo',pausado:'Pausado',ativa:'Ativa',arquivada:'Arquivada'};
function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;}
const str=(v:unknown)=>v===null||v===undefined?'':String(v);
const num=(v:string)=>v===''?null:Number(v);
const opc=(v:string)=>v===''?null:v;
const nome=(v:string)=>v.trim().replace(/\s+/g,' ');
const titulo=(valor=''):Campo=>({nome:'titulo',rotulo:'Título',valor});
const prioridade:Campo={nome:'prioridade',rotulo:'Prioridade',opcoes:[['','Não definida'],['baixa','Baixa'],['normal','Normal'],['alta','Alta']],opcional:true};
const duracao:Campo={nome:'duracaoMin',rotulo:'Duração estimada (minutos)',tipo:'number',opcional:true};
const aviso:Campo={nome:'avisoMin',rotulo:'Antecedência do lembrete (minutos)',tipo:'number',opcional:true};
const rotulos:Record<string,string>={titulo:'Título',dia:'Data',hora:'Início',fim:'Fim',duracaoMin:'Duração (min)',prioridade:'Prioridade',prazo:'Prazo',avisoMin:'Aviso (min)',marcado:'Concluído',filho:'Atividade ou passo',tipo:'Tipo',meta:'Meta',unidade:'Unidade',periodo:'Período',inicial:'Valor inicial',primeira:'Primeira data',fuso:'Fuso',valor:'Valor registrado',ate:'Até',regra:'Repetição',aPartirDe:'A partir de'};
export function criarPainelOrganizacaoH2(w:Workspace,periodoInicial:{inicio:string;fim:string;fuso:string},ativo:()=>boolean){
  const elemento=el('section');elemento.className='organizacao';
  let aguardando=false,mensagem='',revisao:{g:number;titulo:string;linhas:readonly string[]}|null=null;
  let registro:{ref:string;g:number;itens:readonly {dia:string;revisao:number;valor:number|null}[]}|null=null;
  let periodo={...periodoInicial};
  function botao(txt:string,acao:()=>void,desabilitado=false,primario=false){const b=el('button',txt);b.type='button';b.disabled=desabilitado||aguardando;if(!primario)b.className='secundario';b.addEventListener('click',()=>{if(ativo()&&b.isConnected&&!aguardando&&!w.snapshot().ocupado)acao();});return b;}
  function status(txt:string){const n=el('p',txt);n.className='status';n.setAttribute('role','status');return n;}
  async function executar(acao:()=>Promise<unknown>){
    if(!ativo()||aguardando||w.snapshot().ocupado)return;
    aguardando=true;mensagem='';revisao=null;render();
    try{await acao();}catch{mensagem='Não foi possível consultar ou confirmar os dados.';}
    finally{aguardando=false;if(ativo())render();}
  }
  function consultar(v:VistaOrganizacaoH2){registro=null;void executar(()=>w.consultar(v,{versao:1,tipo:'consultar',...periodo}));}
  function formulario(rotulo:string,campos:readonly Campo[],acao:(v:Record<string,string>)=>void,bloqueado:boolean){
    const d=el('details');d.append(el('summary',rotulo));const f=el('form'),inputs=new Map<string,HTMLInputElement|HTMLSelectElement>();
    for(const c of campos){
      const l=el('label',c.rotulo);let i:HTMLInputElement|HTMLSelectElement;
      if(c.opcoes){const s=el('select');for(const [v,t] of c.opcoes){const o=el('option',t);o.value=v;s.append(o);}i=s;}
      else{const a=el('input');a.type=c.tipo??'text';if(a.type==='text')a.maxLength=120;if(a.type==='number')a.step='any';i=a;}
      i.value=c.valor??(c.opcoes?.[0]?.[0]??'');i.required=!c.opcional;i.disabled=bloqueado;inputs.set(c.nome,i);l.append(i);f.append(l);
    }
    const b=el('button','Revisar '+rotulo.toLowerCase());b.type='submit';b.disabled=bloqueado;f.append(b);
    f.addEventListener('submit',e=>{e.preventDefault();if(!ativo()||!f.isConnected||aguardando||bloqueado||w.snapshot().ocupado)return;acao(Object.fromEntries([...inputs].map(([k,i])=>[k,i.value])));});d.append(f);return d;
  }
  function apresentar(g:number,rotulo:string,linhas:readonly string[]){revisao={g,titulo:rotulo,linhas};mensagem='';render();elemento.querySelector<HTMLElement>('.revisao-organizacao')?.focus();}
  function falha(){mensagem='Não foi possível revisar. Confira os campos ou atualize os dados.';revisao=null;render();}
  function detalhes(d:Record<string,unknown>){return Object.entries(d).map(([k,v])=>(rotulos[k]??k)+': '+(v===null?'Não definido':typeof v==='boolean'?v?'Sim':'Não':typeof v==='object'?JSON.stringify(v):String(v)));}
  function dominio(acao:string,i:ItemDominioH2|null,dados:Record<string,unknown>,rotulo:string,extra:readonly string[]=[],rev?:number){
    const r=w.prepararDominio(acao,i?.ref??null,rev??i?.revisao??null,dados,w.snapshot().geracao);
    if(r.estado!=='revisar'||!('geracao' in r)){falha();return;}
    apresentar(r.geracao,rotulo,[...(i?['Item: '+str(i.dados.titulo)]:[]),...extra,...detalhes(Object.fromEntries(Object.entries(r.dados).filter(([k])=>k!=='filho')))]);
  }
  function dadosTarefa(v:Record<string,string>){return {titulo:nome(v.titulo),duracaoMin:num(v.duracaoMin),prioridade:opc(v.prioridade),prazo:opc(v.prazo),avisoMin:num(v.avisoMin)};}
  function dadosCompromisso(v:Record<string,string>){return {titulo:nome(v.titulo),dia:v.dia,hora:v.hora,fim:v.fim,fuso:periodo.fuso};}
  function camposCompromisso(i?:ItemDominioH2):Campo[]{return [titulo(str(i?.dados.titulo)),{nome:'dia',rotulo:'Data',tipo:'date',valor:str(i?.dados.dia)||periodo.inicio},{nome:'hora',rotulo:'Início',tipo:'time',valor:str(i?.dados.hora)},{nome:'fim',rotulo:'Fim',tipo:'time',valor:str(i?.dados.fim)}];}
  function compromisso(v:Record<string,string>,i:ItemDominioH2|null){
    if(v.hora>=v.fim){falha();return;}dominio(i?'editar':'criar',i,dadosCompromisso(v),i?'Editar compromisso':'Criar compromisso',['A sobreposição será verificada na gravação.']);
  }
  function serie(i:SerieVisivelH2|null,bloqueado:boolean){
    const regra=i?.regra;
    const campos:Campo[]=[titulo(i?.titulo),{nome:'primeira',rotulo:i?'Primeira data da nova versão':'Primeira data',tipo:'date',valor:i?'':periodo.inicio},
      {nome:'ate',rotulo:'Data final (opcional)',tipo:'date',valor:i?.ate??'',opcional:true},{nome:'hora',rotulo:'Horário (opcional)',tipo:'time',valor:i?.hora??'',opcional:true},
      {nome:'regra',rotulo:'Repetição',opcoes:[['dias','A cada N dias'],['semanal','Semanal'],['mensal','Mensal']],valor:regra?.tipo??'dias'},
      {nome:'intervalo',rotulo:'Intervalo em dias',tipo:'number',valor:regra?.tipo==='dias'?String(regra.intervalo):'1'},
      {nome:'semanal',rotulo:'Dias da semana (0=domingo, 6=sábado, separados por vírgula)',valor:regra?.tipo==='semanal'?Array.from({length:7},(_,n)=>n).filter(n=>(regra.mascara&(1<<n))!==0).join(','):'1',opcional:true},
      {nome:'mensal',rotulo:'Dia do mês (-1 = último dia)',tipo:'number',valor:regra?.tipo==='mensal'?String(regra.dia):'1'},
      {...duracao,valor:str(i?.duracaoMin)},{...prioridade,valor:str(i?.prioridade)},{...aviso,valor:str(i?.avisoMin)}];
    return formulario(i?'Editar próximas ocorrências':'Nova recorrência',campos,v=>{
      const dias=v.semanal.split(',').map(x=>x.trim());
      if(v.regra==='semanal'&&dias.some(x=>!/^[0-6]$/.test(x))){falha();return;}
      const regraNova=v.regra==='dias'?{tipo:'dias',intervalo:Number(v.intervalo)}:v.regra==='semanal'?{tipo:'semanal',mascara:dias.reduce((m,x)=>m|(1<<Number(x)),0)}:{tipo:'mensal',dia:Number(v.mensal)};
      const base={versao:2,tipo:i?'substituir_serie':'criar_serie',titulo:nome(v.titulo),primeira:v.primeira,ate:opc(v.ate),hora:opc(v.hora),fuso:periodo.fuso,regra:regraNova,duracaoMin:num(v.duracaoMin),prioridade:opc(v.prioridade),avisoMin:num(v.avisoMin)};
      const r=w.prepararSerie(i?{...base,ref:i.ref,revisao:i.revisao,aPartirDe:v.primeira}:base,w.snapshot().geracao);
      if(r.estado!=='revisar'||!('geracao' in r)){falha();return;}
      apresentar(r.geracao,i?'Confirmar nova versão futura':'Confirmar recorrência',[...(i?['Versão anterior: '+i.titulo,'O histórico anterior será preservado.']:[]),...detalhes(r.rascunho.dados)]);
    },bloqueado);
  }
  function lerRegistros(v:unknown):readonly {dia:string;revisao:number;valor:number|null}[]|null{
    if(typeof v!=='object'||v===null||!('estado' in v)||v.estado!=='completo'||!('itens' in v)||!Array.isArray(v.itens)||v.itens.length>31)return null;
    const dias=new Set<string>(),out:{dia:string;revisao:number;valor:number|null}[]=[];
    for(const i of v.itens){
      if(typeof i!=='object'||i===null||Object.keys(i).length!==3||typeof i.dia!=='string'||i.dia<periodo.inicio||i.dia>periodo.fim||dias.has(i.dia)||
        !validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:i.dia,fim:i.dia,fuso:periodo.fuso}).ok||
        !Number.isSafeInteger(i.revisao)||i.revisao<1||!(i.valor===null||typeof i.valor==='number'&&Number.isFinite(i.valor)))return null;
      dias.add(i.dia);out.push({dia:i.dia,revisao:i.revisao,valor:i.valor});
    }return out;
  }
  function habito(i:ItemDominioH2,li:HTMLElement,bloqueado:boolean,g:number){
    li.append(el('p','Meta: '+str(i.dados.meta)+' '+str(i.dados.unidade)+' · '+(estados[str(i.dados.estado)]??'')));
    li.append(formulario('Renomear',[titulo(str(i.dados.titulo))],v=>dominio('renomear',i,{titulo:nome(v.titulo)},'Renomear hábito'),bloqueado));
    const acao=i.dados.estado==='pausado'?'retomar':'pausar';
    li.append(botao(acao==='pausar'?'Pausar':'Retomar',()=>dominio(acao,i,{},acao==='pausar'?'Pausar hábito':'Retomar hábito'),bloqueado),botao('Arquivar',()=>dominio('arquivar',i,{},'Arquivar hábito'),bloqueado));
    li.append(botao('Ver registros',()=>void executar(async()=>{const r=lerRegistros(await w.registros(i.ref,g));registro=r?{ref:i.ref,g,itens:r}:null;if(!r)mensagem='Registros indisponíveis.';}),bloqueado));
    if(registro?.ref===i.ref&&registro.g===g){
      const reg=registro.itens;
      if(!reg.length)li.append(el('p','Sem registros neste período.'));
      for(const r of reg)li.append(el('p',r.dia+' · '+(r.valor===null?'Registro retirado':String(r.valor))));
      li.append(formulario('Registrar progresso',[{nome:'dia',rotulo:'Data',tipo:'date',valor:periodo.inicio},{nome:'valor',rotulo:'Valor absoluto do dia',tipo:'number'}],v=>{
        const atual=reg.find(r=>r.dia===v.dia);
        if(v.dia<periodo.inicio||v.dia>periodo.fim||v.valor===''){falha();return;}
        dominio('registrar',i,{dia:v.dia,valor:Number(v.valor)},'Registrar progresso',['O registro anterior do dia será preservado no histórico.'],atual?.revisao??0);
      },bloqueado||i.dados.estado!=='ativo'));
    }
  }
  function render(){
    if(!ativo())return;
    const s=w.snapshot(),l=s.leitura,bloqueado=aguardando||s.ocupado||s.pendencia!=='nenhuma'||revisao!==null;
    elemento.replaceChildren(el('h2','Organização pessoal'));
    const nav=el('nav');nav.className='abas-organizacao';nav.setAttribute('aria-label','Módulos pessoais');
    for(const [v,t] of vistas){const b=botao(t,()=>consultar(v));b.setAttribute('aria-pressed',String(s.vista===v));nav.append(b);}elemento.append(nav);
    const periodoForm=formulario('Alterar período',[{nome:'inicio',rotulo:'De',tipo:'date',valor:periodo.inicio},{nome:'fim',rotulo:'Até',tipo:'date',valor:periodo.fim}],v=>{
      const q=validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',...v,fuso:periodo.fuso});if(!q.ok){falha();return;}periodo={inicio:v.inicio,fim:v.fim,fuso:periodo.fuso};consultar(s.vista);
    },aguardando);
    elemento.append(el('p',periodo.inicio+' a '+periodo.fim),periodoForm,botao('Atualizar',()=>consultar(s.vista)));
    if(mensagem)elemento.append(status(mensagem));
    if(s.operacao!=='nenhuma')elemento.append(status(mensagens[s.operacao]??'Confira o estado da operação.'));
    if(s.pendencia==='pendente')elemento.append(status('Existe uma tentativa preservada neste módulo.'),botao('Recuperar operação',()=>void executar(()=>w.recuperar()),aguardando,true));
    if(s.pendencia==='indisponivel')elemento.append(status('Diário indisponível. Alterações bloqueadas.'));
    if(revisao){const r=revisao,box=el('section');box.className='revisao-organizacao';box.tabIndex=-1;box.append(el('h3',r.titulo));
      for(const linha of r.linhas)box.append(el('p',linha));
      box.append(botao('Confirmar alteração',()=>void executar(()=>w.confirmar(r.g)),aguardando,true),botao('Cancelar',()=>{w.cancelar();revisao=null;render();}));elemento.append(box);}
    const feedback=painelFeedbackH2(w,s,ativo,render);if(feedback&&!aguardando)elemento.append(feedback);
    if(s.vista==='agenda'&&!aguardando&&!s.ocupado){elemento.append(painelComprasH2(w,periodo.fuso,ativo),painelIndicadoresH2(w,ativo));}
    if(l.estado!=='completo'){elemento.append(status(l.estado==='limite'?'Muitos itens. Escolha um período menor.':l.estado==='indisponivel'?'Consulta indisponível. Isso não significa que não existam dados.':'Carregando organização…'));return;}
    const lembretes=painelLembretesH2(w,s,ativo);
    if(lembretes)elemento.append(lembretes);
    if(s.vista==='agenda')elemento.append(painelMemoriaH2(w,periodo.fuso,ativo));
    const planejamento=painelPlanejamentoH2(w,s,ativo,bloqueado,apresentar);
    if(planejamento)elemento.append(planejamento);
    const conversacional=painelConversacionalH2(w,s,ativo,bloqueado,apresentar);
    if(conversacional)elemento.append(conversacional);
    const lista=el('ul');lista.className='itens';
    if(!l.itens.length)elemento.append(el('p','Nenhum item neste período.'));
    if(l.vista==='agenda'){
      for(const i of l.itens){const li=el('li');li.append(el('h3',i.titulo),el('p',i.dia+' · '+(i.hora??'Sem horário')),el('p',i.tipo==='compromisso'?'Compromisso · '+(i.fim??'Sem término'):(estados[i.estado]??'')+' · '+(i.duracaoMin===null?'Sem duração':i.duracaoMin+' min')));lista.append(li);}
    }else if(l.vista==='series'){
      elemento.append(serie(null,bloqueado));
      for(const i of l.itens){const li=el('li');li.append(el('h3',i.titulo),el('p','Desde '+i.primeira+' · '+(i.hora??'Sem horário')),serie(i,bloqueado));lista.append(li);}
    }else if(l.vista==='ocorrencias'){
      for(const i of l.itens){const li=el('li');li.append(el('h3',i.titulo),el('p',i.dia+' · '+(i.hora??'Sem horário')+' · '+estados[i.estado]));
        const acao=(a:string,destino?:string)=>{const r=w.prepararOcorrencia({versao:1,acao:a,ref:i.ref,revisao:i.revisao,...(destino?{destino}:{})},s.geracao);
          if(r.estado!=='revisar'||!('geracao' in r)){falha();return;}apresentar(r.geracao,'Confirmar alteração de ocorrência',[i.titulo,i.dia,a,...(destino?['Nova data: '+destino]:[])]);};
        if(i.estado==='prevista'||i.estado==='reagendada'){li.append(botao('Concluir',()=>acao('concluir'),bloqueado),botao('Pular',()=>acao('pular'),bloqueado),formulario('Reagendar',[{nome:'dia',rotulo:'Nova data',tipo:'date',valor:i.dia}],v=>acao('reagendar',v.dia),bloqueado));}
        else li.append(botao('Reabrir',()=>acao('reabrir'),bloqueado));
        if(i.desfazivel)li.append(botao('Desfazer última alteração',()=>acao('desfazer'),bloqueado));lista.append(li);}
    }else{
      const itens=l.itens;
      if(l.vista==='compromissos')elemento.append(formulario('Novo compromisso',camposCompromisso(),v=>compromisso(v,null),bloqueado));
      if(l.vista==='rotinas')elemento.append(formulario('Nova rotina',[titulo()],v=>dominio('criar',null,{titulo:nome(v.titulo)},'Criar rotina'),bloqueado));
      if(l.vista==='habitos')elemento.append(formulario('Novo hábito',[titulo(),{nome:'tipo',rotulo:'Tipo',opcoes:[['frequencia','Frequência'],['contador','Contador acumulado'],['medida','Medida'],['corrida','Corrida']]},{nome:'meta',rotulo:'Meta',tipo:'number'},{nome:'unidade',rotulo:'Unidade (corrida: km ou dias)',opcional:true},{nome:'periodo',rotulo:'Período de frequência',opcoes:[['day','Dia'],['week','Semana'],['month','Mês']]},{nome:'inicial',rotulo:'Valor inicial (contador ou medida)',tipo:'number',opcional:true},{nome:'primeira',rotulo:'Começa em',tipo:'date',valor:periodo.inicio}],v=>dominio('criar',null,{titulo:nome(v.titulo),tipo:v.tipo,meta:Number(v.meta),unidade:v.tipo==='frequencia'?null:opc(v.unidade),periodo:v.tipo==='frequencia'?v.periodo:v.tipo==='corrida'?'week':null,inicial:v.tipo==='medida'||v.tipo==='contador'?num(v.inicial):null,primeira:v.primeira,fuso:periodo.fuso},'Criar hábito'),bloqueado));
      for(const i of itens.filter(x=>x.pai===null&&x.tipo!=='serie')){
        const li=el('li');li.append(el('h3',str(i.dados.titulo)));
        if(i.tipo==='tarefa'){
          const travado=bloqueado||i.dados.estado!=='aberta';
          li.append(el('p',str(i.dados.dia)+' · '+(estados[str(i.dados.estado)]??'')),formulario('Editar detalhes',[titulo(str(i.dados.titulo)),{...duracao,valor:str(i.dados.duracaoMin)},{...prioridade,valor:str(i.dados.prioridade)},{nome:'prazo',rotulo:'Prazo',tipo:'date',valor:str(i.dados.prazo),opcional:true},{...aviso,valor:str(i.dados.avisoMin)}],v=>dominio('detalhes',i,dadosTarefa(v),'Editar tarefa'),travado),formulario('Adicionar passo',[titulo()],v=>dominio('adicionar_passo',i,{titulo:nome(v.titulo)},'Adicionar passo'),travado));
          for(const p of itens.filter(x=>x.tipo==='passo'&&x.pai===i.ref)){const box=el('div');box.className='subitem-organizacao';box.append(el('p',(p.dados.concluido?'✓ ':'○ ')+str(p.dados.titulo)),botao(p.dados.concluido?'Desmarcar':'Marcar feito',()=>dominio('marcar_passo',i,{filho:p.ref,marcado:!p.dados.concluido},'Alterar passo',[str(p.dados.titulo)]),travado),formulario('Editar passo',[titulo(str(p.dados.titulo))],v=>dominio('editar_passo',i,{filho:p.ref,titulo:nome(v.titulo)},'Editar passo',[str(p.dados.titulo)]),travado),botao('Arquivar passo',()=>dominio('arquivar_passo',i,{filho:p.ref},'Arquivar passo',[str(p.dados.titulo)]),travado));li.append(box);}
        }else if(i.tipo==='compromisso')li.append(el('p',str(i.dados.dia)+' · '+str(i.dados.hora)+'–'+str(i.dados.fim)),formulario('Editar compromisso',camposCompromisso(i),v=>compromisso(v,i),bloqueado));
        else if(i.tipo==='habito')habito(i,li,bloqueado,s.geracao);
        else if(i.tipo==='rotina'){
          li.append(formulario('Renomear',[titulo(str(i.dados.titulo))],v=>dominio('renomear',i,{titulo:nome(v.titulo)},'Renomear rotina'),bloqueado),botao('Arquivar rotina',()=>dominio('arquivar',i,{},'Arquivar rotina'),bloqueado));
          const series=itens.filter(x=>x.tipo==='serie');if(series.length)li.append(formulario('Vincular atividade',[{nome:'filho',rotulo:'Recorrência',opcoes:series.map(x=>[x.ref,str(x.dados.titulo)] as const)}],v=>dominio('vincular',i,{filho:v.filho},'Vincular atividade',[str(series.find(x=>x.ref===v.filho)?.dados.titulo)]),bloqueado));
          for(const a of itens.filter(x=>x.tipo==='atividade'&&x.pai===i.ref))li.append(el('p',str(a.dados.titulo)),botao(a.dados.arquivada?'Restaurar':'Retirar',()=>dominio(a.dados.arquivada?'restaurar':'retirar',i,{filho:a.ref},'Alterar vínculo',[str(a.dados.titulo)]),bloqueado));
        }lista.append(li);
      }
    }elemento.append(lista);
  }
  return {elemento,render};
}
