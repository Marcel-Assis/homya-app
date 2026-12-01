import { HOJE, HORA, exemplo, somarDia, visao, proximo, semana, aplicar } from './modelo.mjs';
const $=id=>document.getElementById(id);
const fmt=(dia,options)=>new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',...options}).format(new Date(dia+'T12:00:00Z'));
let registros=exemplo(), escolhido=HOJE, modo='dia', editando=null, sequencia=0, inicioSemana=HOJE, acionador=null;
function el(tag, text, classe) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(classe)n.className=classe; return n; }
function botao(text,fn,classe) {const b=el('button',text,classe);b.type='button';b.addEventListener('click',fn);return b;}
function focarTarefa(id) { const b=Array.from($('conteudo').querySelectorAll('[data-tarefa]')).find(n=>n.dataset.tarefa===id); (b??$('novo')).focus(); }
function executar(acao) {const r=aplicar(registros,acao);if(r.ok){registros=r.registros;render();$('retorno').textContent='Alteração nesta demonstração.';}else {const destino=$('editor').open?'erro-editor':'retorno';$(destino).textContent=r.motivo;}return r.ok;}
function navegar(dia, novoModo='dia') { escolhido=dia;modo=novoModo;render(); }
function deslocarSemana(n) { inicioSemana=somarDia(inicioSemana,n);navegar(somarDia(escolhido,n),modo); }
function mostrarDia(dia) { if(dia<inicioSemana||dia>somarDia(inicioSemana,6))inicioSemana=dia;navegar(dia); }
function linha(r) {
  const feita=r.tipo==='tarefa'&&r.estado==='concluida';
  const n=el('div',undefined,'linha'+(feita?' feito':''));
  if(r.tipo==='tarefa'){
    const b=botao('',()=>{if(executar({tipo:feita?'reabrir':'concluir',id:r.id,revisao:r.revisao}))focarTarefa(r.id);},'check');
    b.dataset.tarefa=r.id;
    b.setAttribute('aria-label',(feita?'Reabrir ':'Concluir ')+r.titulo);
    b.setAttribute('aria-pressed',String(feita));b.append(el('span',feita?'✓':''));n.append(b);
  } else n.append(el('span','Fixo','fixo'));
  const texto=el('div',undefined,'texto');
  texto.append(el('strong',r.titulo),el('small',r.tipo==='compromisso'?'Compromisso · '+(r.hora??'Sem hora')+(r.fim?'–'+r.fim:''):r.dia<HOJE&&!feita?'Venceu em '+fmt(r.dia,{day:'numeric',month:'short'}):feita?'Concluída':r.hora??'Sem horário'));
  n.append(texto);
  if(r.tipo==='tarefa'&&!feita)n.append(botao('Mover',()=>abrir(r),'mini'));
  return n;
}
function grupo(titulo,rs,pai,classe) {
  if(!rs.length)return;
  pai.append(el('h2',titulo,classe));
  for(const r of rs)pai.append(linha(r));
}
function render() {
  $('data').textContent=fmt(escolhido,{weekday:'long',day:'numeric',month:'long'});
  $('titulo').textContent=modo==='semana'?'Semana':escolhido===HOJE?'Hoje':escolhido===somarDia(HOJE,1)?'Amanhã':fmt(escolhido,{day:'numeric',month:'short'});
  $('dia').setAttribute('aria-pressed',String(modo==='dia'));$('semana').setAttribute('aria-pressed',String(modo==='semana'));
  const ds=$('dias');ds.replaceChildren();
  for(const {dia} of semana(registros,inicioSemana)){
    const b=botao('',()=>{navegar(dia);Array.from(ds.children).find(n=>n.dataset.dia===dia)?.focus();});
    b.dataset.dia=dia;
    b.setAttribute('aria-pressed',String(escolhido===dia));b.setAttribute('aria-label',fmt(dia,{weekday:'long',day:'numeric',month:'long'}));
    b.append(el('span',fmt(dia,{weekday:'short'}).replace('.','')),el('strong',dia.slice(-2)));ds.append(b);
  }
  const c=$('conteudo');c.replaceChildren();
  if(modo==='semana'){
    for(const {dia,registros:rs} of semana(registros,inicioSemana)){
      const g=el('section',undefined,'semana-dia');const h=el('h2');h.append(botao(fmt(dia,{weekday:'long',day:'numeric',month:'short'}),()=>{navegar(dia);$('titulo').focus();}));g.append(h);
      if(!rs.length)g.append(el('p','Nada planejado'));else for(const r of rs)g.append(el('p',(r.hora??'Flexível')+' · '+r.titulo+(r.estado==='concluida'?' · concluída':'')));
      c.append(g);
    }return;
  }
  const v=visao(registros,escolhido), p=escolhido===HOJE?proximo(registros,escolhido,HORA):v.comHora[0]??null;
  const cap=el('section',undefined,'capa');cap.append(el('p',escolhido===HOJE?'Próxima · agora '+HORA:'Primeiro horário','sub'),el('strong',p?p.titulo:'Nenhum horário restante'),el('p',p?(p.hora??'')+' · '+(p.tipo==='compromisso'?'Compromisso fixo':'Tarefa'):'Veja as tarefas flexíveis abaixo.','sub'));
  if(v.total){const bar=el('div',undefined,'barra'),span=el('span');span.style.width=(v.feitas/v.total*100)+'%';bar.append(span);cap.append(bar);}
  cap.append(el('p',v.total?v.feitas+' de '+v.total+' tarefas do dia concluídas':'Nenhuma tarefa neste dia','sub'));c.append(cap);
  grupo('Pendências anteriores',v.pendentes,c,'atraso');grupo('Horários',v.comHora,c);grupo('Sem horário',v.semHora,c);grupo('Concluídas',v.concluidas,c);
  if(!v.pendentes.length&&!v.comHora.length&&!v.semHora.length&&!v.concluidas.length)c.append(el('p','Dia livre. Você pode criar uma tarefa.','vazio'));
}
function abrir(r=null){acionador=document.activeElement;editando=r;$('erro-editor').textContent='';$('editor-titulo').textContent=r?'Reagendar tarefa':'Nova tarefa';$('nome').value=r?.titulo??'';$('nome').disabled=!!r;$('quando').value=r&&r.dia>=HOJE?r.dia:escolhido;$('hora').value=r?.hora??'';$('editor').showModal();}
$('novo').onclick=()=>abrir();$('cancelar').onclick=()=>$('editor').close();
$('editor').addEventListener('close',()=>{if(acionador?.isConnected)acionador.focus();else $('novo').focus();acionador=null;});
$('anterior').onclick=()=>deslocarSemana(-7);$('seguinte').onclick=()=>deslocarSemana(7);$('voltar-hoje').onclick=()=>{inicioSemana=HOJE;navegar(HOJE);};
$('dia').onclick=()=>{modo='dia';render()};$('semana').onclick=()=>{modo='semana';render()};
$('form').onsubmit=e=>{e.preventDefault();$('erro-editor').textContent='';const dia=$('quando').value,hora=$('hora').value||null;const a=editando?{tipo:'reagendar',id:editando.id,revisao:editando.revisao,dia,hora}:{tipo:'criar',id:'demo-'+(++sequencia),titulo:$('nome').value,dia,hora};if(executar(a)){mostrarDia(dia);$('editor').close();}};
render();
