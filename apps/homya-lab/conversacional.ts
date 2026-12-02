import { analisarAgendaConversacionalH2,prepararContextoConversacionalH2,revisarRespostaConversacionalH2,instrucoesConversacionaisH2 } from '../../src/dados/regras/assistente/contextoConversacionalH2';
import type { criarWorkspaceOrganizacaoH2 } from '../../src/dados/homya2/workspaceOrganizacaoH2';
type Workspace=ReturnType<typeof criarWorkspaceOrganizacaoH2>;
type Snapshot=ReturnType<Workspace['snapshot']>;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;}
function hoje(fuso:string){const p=new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k)?.value??'').join('-');}
/** Sem armazenamento, log ou cópia automática. Gateway só por gesto explícito. O usuário escolhe o
 * conteúdo compartilhado. Uma mudança de geração torna a resposta obsoleta. */
export function painelConversacionalH2(w:Workspace,s:Snapshot,ativo:()=>boolean,bloqueado:boolean,apresentar:(g:number,titulo:string,linhas:readonly string[])=>void){
  const l=s.leitura,p=s.periodo;
  if(l.estado!=='completo'||!p)return null;
  const periodo={inicio:p.inicio,fim:p.fim,fuso:p.fuso};
  if(l.vista==='agenda'){
    const r=analisarAgendaConversacionalH2(periodo,l.itens,hoje(p.fuso));
    if(r.estado!=='analisado')return null;
    const d=el('details');d.append(el('summary','Analisar planejamento'),el('p','Análise local, sem IA externa. Os minutos são estimativas; não representam tempo livre.'));
    if(!r.dias.length)d.append(el('p','Nenhuma atividade pendente ou compromisso no período.'));
    for(const x of r.dias)d.append(el('p',x.dia+': '+x.minutosConhecidos+' min planejados · '+x.pendentes+' pendências · '+x.compromissos+' compromissos · '+x.semEstimativa+' sem duração · '+x.semHorario+' sem horário · '+x.atrasadas+' com prazo vencido · '+x.conflitosConhecidos+' pares com sobreposição conhecida.'));
    return d;
  }
  if(l.vista!=='ocorrencias')return null;
  const abertas=l.itens.filter(i=>i.estado==='prevista'||i.estado==='reagendada');
  if(!abertas.length)return null;
  const box=el('details');box.append(el('summary','Pedir ajuda a uma IA externa'),el('p','Selecione até 10 atividades. Você poderá copiar o contexto para uma conversa externa e trazer a resposta. Nada é enviado automaticamente. Datas e horários são incluídos; revise antes de compartilhar.'));
  const f=el('fieldset');f.append(el('legend','Atividades que deseja compartilhar'));
  const inputs:HTMLInputElement[]=[];
  for(const i of abertas){
    const label=el('label'),c=el('input');c.type='checkbox';c.value=i.ref;c.disabled=bloqueado;inputs.push(c);
    label.append(c,document.createTextNode(i.titulo+' · '+i.dia));f.append(label);
  }
  const titulo=el('label'),incluir=el('input');incluir.type='checkbox';incluir.disabled=bloqueado;titulo.append(incluir,document.createTextNode('Incluir títulos das atividades (opcional)'));
  const preparar=el('button','Preparar contexto');preparar.type='button';preparar.disabled=bloqueado;
  const saida=el('textarea');saida.readOnly=true;saida.rows=8;saida.setAttribute('aria-label','Contexto preparado para copiar');
  const entrada=el('textarea');entrada.rows=5;entrada.maxLength=4096;entrada.setAttribute('aria-label','Resposta JSON da IA');
  const revisar=el('button','Revisar resposta');revisar.type='button';revisar.disabled=true;
  const status=el('p');status.setAttribute('role','status');
  let enviando=false;
  let preparado:Extract<ReturnType<typeof prepararContextoConversacionalH2>,{estado:'preparado'}>|null=null;
  const atual=()=>ativo()&&box.isConnected&&!enviando&&!bloqueado&&w.snapshot().geracao===s.geracao&&!w.snapshot().ocupado;
  function limpar(){preparado=null;saida.value='';entrada.value='';revisar.disabled=true;status.textContent='';}
  for(const i of [...inputs,incluir])i.addEventListener('change',limpar);
  preparar.addEventListener('click',()=>{
    limpar();if(!atual()){status.textContent='Atualize as atividades antes de compartilhar.';return;}
    try{
      const r=prepararContextoConversacionalH2(periodo,abertas,inputs.filter(i=>i.checked).map(i=>i.value),incluir.checked,crypto.randomUUID());
      if(r.estado!=='preparado'){status.textContent='Selecione entre 1 e 10 atividades.';return;}
      preparado=r;saida.value=instrucoesConversacionaisH2(r.contexto);revisar.disabled=false;
      status.textContent='Revise o texto, copie manualmente e informe à IA o imprevisto. Nenhum dado foi enviado.';
    }catch{status.textContent='Contexto indisponível.';}
  });
  revisar.addEventListener('click',()=>{
    if(!atual()||!preparado){limpar();status.textContent='Contexto obsoleto. Prepare uma nova consulta.';return;}
    let bruto:unknown;
    try{if(entrada.value.length>4096)throw Error('Limite');bruto=JSON.parse(entrada.value);}
    catch{status.textContent='A resposta precisa ser JSON válido, sem texto adicional.';return;}
    const r=revisarRespostaConversacionalH2(preparado,bruto);
    if(r.estado==='sem_proposta'){limpar();status.textContent='A IA não sugeriu uma alteração.';return;}
    if(r.estado!=='revisar'){status.textContent='Resposta fora do contexto ou ação não permitida.';return;}
    const proposta=w.prepararOcorrencia(r.comando,s.geracao);
    if(proposta.estado!=='revisar'||!('geracao' in proposta)){limpar();status.textContent='Não foi possível revisar. Atualize a agenda.';return;}
    limpar();apresentar(proposta.geracao,'Revisar sugestão da IA',[r.titulo,'Data atual: '+r.diaAnterior,'Nova data: '+r.comando.destino,'A disponibilidade não foi verificada. Nenhuma mudança foi executada.']);
  });
  box.append(f,titulo,preparar,el('p','Contexto para copiar'),saida);
  if(s.iaHabilitada){
    const pedido=el('textarea');pedido.maxLength=500;pedido.rows=3;pedido.setAttribute('aria-label','Imprevisto ou objetivo do reagendamento');
    const enviar=el('button','Autorizar envio ao Gemini');enviar.type='button';enviar.disabled=true;
    const consumo=el('button','Consultar consumo mensal');consumo.type='button';const saldo=el('p');saldo.setAttribute('role','status');
    const exibirConsumo=async()=>{
      const r=await w.consultarConsumoIA();if(!ativo()||!box.isConnected)return;
      saldo.textContent=r?'Mês UTC '+r.mes+' · consumo e reservas US$ '+(r.usadoMicro/1000000).toFixed(3)+' · saldo interno US$ '+(r.saldoMicro/1000000).toFixed(3)+' · '+r.pendentes+' reservas sem recibo.':'Consumo indisponível.';
    };
    consumo.addEventListener('click',()=>void exibirConsumo());
    enviar.addEventListener('click',()=>void(async()=>{
      if(!atual()||!preparado||!pedido.value.trim()){status.textContent='Prepare o contexto e descreva o objetivo antes de autorizar.';return;}
      const p=preparado;enviando=true;enviar.disabled=true;revisar.disabled=true;preparar.disabled=true;
      for(const i of [...inputs,incluir,pedido])i.disabled=true;
      status.textContent='Consultando o Gemini. Nenhuma ação será executada.';
      try{
        const r=await w.pedirSugestaoIA(inputs.filter(i=>i.checked).map(i=>i.value),incluir.checked,p.contexto.consulta,pedido.value,s.geracao);
        if(!ativo()||!box.isConnected||w.snapshot().geracao!==s.geracao)return;
        if(r.estado==='proposta'&&'resposta' in r){entrada.value=JSON.stringify(r.resposta);status.textContent='Resposta recebida. Revise antes de confirmar.';revisar.disabled=false;}
        else{status.textContent=r.estado==='limite'?'Limite interno atingido. Use o planejamento local.':r.estado==='duplicada'?'Esta consulta já foi reservada. Não será repetida.':'Consulta indisponível. Não há nova tentativa automática.';}
        await exibirConsumo();
      }catch{status.textContent='Consulta indisponível. Não será repetida automaticamente.';}
      finally{enviando=false;preparar.disabled=bloqueado;for(const i of [...inputs,incluir,pedido])i.disabled=bloqueado;/* novo envio exige preparar novo contexto */}
    })());
    for(const i of [...inputs,incluir])i.addEventListener('change',()=>{enviar.disabled=true;});
    preparar.addEventListener('click',()=>{enviar.disabled=bloqueado||!preparado;});
    box.append(el('p','Opcional: enviar ao Gemini pago. Serão transmitidos os dados da prévia (sem fuso e limites) e o objetivo abaixo. Evite informações sensíveis. O teto interno não garante a fatura externa.'),pedido,enviar,consumo,saldo);
  }
  box.append(el('p','Resposta JSON (cole manualmente ou revise a resposta recebida)'),entrada,revisar,status);
  return box;
}
