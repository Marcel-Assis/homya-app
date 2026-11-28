/* Modelos públicos, sem dados pessoais, sem gravação ou notificações automáticas. */
import { diaDoPlano, validarRascunhoPlano, type PlanoPessoalV1 } from './planosPessoais';

import { escalaDoDia, tipoPorId, LIVRE, type CfgRotina } from './rotina';

type Atividade=PlanoPessoalV1['activities'][number];
type Metrica=PlanoPessoalV1['metrics'][number];
const guia={title:'OPAS/OMS — guia de manejo do estresse',url:'https://www.paho.org/pt/documentos/faca-que-importa-em-tempos-estresse-guia-ilustrado-versao-adaptada-para-brasil'};
const atividade=(id:string,name:string,instructions:string,durationMinutes:number|null=null,references:Atividade['references']=[]):Atividade=>({id,name,instructions,durationMinutes,references,dayTypeIds:[],time:null,fromDay:1,toDay:null,recordMode:'done',metricId:null,target:null,unit:null,optional:true,requiresClearance:false,reminder:false});
const escala=(id:string,name:string,lowLabel:string,highLabel:string):Metrica=>({id,name,kind:'rating',unit:'pontos',min:0,max:10,direction:'neutral',frequency:'daily',lowLabel,highLabel,target:null});
export const MODELOS_PROGRAMAS=[
  {id:'estresse-v1',nome:'Gerenciamento do estresse',descricao:'Pequenas pausas e observações de bem-estar, no seu ritmo. Não substitui atendimento profissional.',atividades:[
    atividade('pausa','Pausa de atenção ao presente','Se for confortável, faça uma pausa e observe o ambiente e as sensações do momento, sem precisar mudar o que sente.',5,[guia]),
    atividade('prioridade','Escolher uma prioridade possível','Escolha uma pequena ação que importa para você hoje, sem obrigação de cumprir tudo.',null,[guia]),
    atividade('descanso','Reservar um momento de descanso','Escolha uma atividade tranquila ou um momento de descanso que faça sentido hoje.')
  ],metricas:[escala('estresse','Estresse percebido','Nenhum','Muito intenso'),escala('energia','Energia percebida','Muito baixa','Muito alta')]},
  {id:'organizacao-v1',nome:'Organização pessoal',descricao:'Planejar o essencial e preparar o próximo dia.',atividades:[
    atividade('prioridades','Escolher prioridades','Escolha até três prioridades realistas para o dia.'),
    atividade('revisao','Revisar o dia','Veja o que precisa ser retomado e deixe o restante para depois.')
  ],metricas:[]},
  {id:'estudos-v1',nome:'Rotina de estudos',descricao:'Organizar sessões de estudo e revisar o aprendizado.',atividades:[
    atividade('estudar','Estudar um tópico','Escolha um tópico e reserve uma sessão de estudo no tempo disponível.',25),
    atividade('revisar','Revisar o aprendizado','Anote uma ideia aprendida ou uma dúvida para a próxima sessão.',5)
  ],metricas:[]},
  {id:'descanso-v1',nome:'Preparar o descanso',descricao:'Organize o encerramento do dia e observe seus hábitos de descanso, sem metas obrigatórias.',atividades:[
    atividade('preparar','Preparar o próximo dia','Separe o que precisar para amanhã e anote o que pode esperar.'),
    atividade('desacelerar','Reservar um momento tranquilo','Escolha uma atividade tranquila que combine com seu horário de descanso.')
  ],metricas:[escala('descanso','Descanso percebido','Muito baixo','Muito alto')]},
  {id:'habitos-v1',nome:'Pequenos hábitos',descricao:'Escolha ações simples que caibam no dia e acompanhe sua constância.',atividades:[
    atividade('escolher','Escolher uma ação pequena','Defina uma ação que deseja repetir e que seja possível hoje.'),
    atividade('revisar','Revisar o que funcionou','Observe o que facilitou a ação e adapte o próximo passo sem cobrança.')
  ],metricas:[]}
] as const;
export function criarRascunhoPrograma(id:string,novoId:string,fuso:string,agora=new Date()):PlanoPessoalV1 {
  const m=MODELOS_PROGRAMAS.find(x=>x.id===id);
  if(!m){throw Error('Modelo indisponível');}
  const dia=diaDoPlano(fuso,agora);
  return validarRascunhoPlano({id:novoId,name:m.nome,description:m.descricao,durationDays:null,startDate:dia,timezone:fuso,recoveryMode:true,dayTypes:[{id:'dia',name:'Meu dia'}],cycle:['dia'],cycleAnchorDate:dia,phases:[],activities:m.atividades,metrics:m.metricas,checkInFrequency:m.metricas.length?'daily':'off'}).plan;
}

/* Cópia da escala regular, não vínculo vivo: não importa blocos, tarefas ou exceções. */
export function copiarEscalaPrograma(p:PlanoPessoalV1,cfg:CfgRotina):PlanoPessoalV1|null {
  if(!p.startDate||p.activities.some(a=>a.dayTypeIds.length)){return null;}
  const e=escalaDoDia(cfg,p.startDate);
  const tamanho=e?.semana?.length===7?7:e?.ciclo?.length??0;
  if(!e||tamanho<1||tamanho>366){return null;}
  const inicio=new Date(e.desde+'T00:00:00Z').getUTCDay();
  const ids=e.semana?.length===7?Array.from({length:7},(_,i)=>e.semana![(inicio+i)%7]):[...(e.ciclo??[])];
  if(ids.some(x=>!x)){return null;}
  const unicos=[...new Set(ids)];
  if(unicos.length>32){return null;}
  const nomes=unicos.map((id,i)=>({id:'tipo-'+(i+1),name:id===LIVRE?'Dia livre':tipoPorId(cfg,id)?.nome??''}));
  if(nomes.some(x=>!x.name)){return null;}
  const ciclo=ids.map(id=>nomes[unicos.indexOf(id)].id);
  return validarRascunhoPlano({...p,dayTypes:nomes,cycle:ciclo,cycleAnchorDate:e.desde}).plan;
}

/* Atualização explícita e prospectiva. Mantém IDs usados nas atividades por
   nome exato e único; ambiguidades exigem edição manual, nunca remapeamento silencioso. */
export function atualizarEscalaPrograma(p:PlanoPessoalV1,cfg:CfgRotina,dataEfetiva:string):PlanoPessoalV1|null {
  const copia=copiarEscalaPrograma({...p,startDate:dataEfetiva,activities:p.activities.map(a=>({...a,dayTypeIds:[]}))},cfg);
  if(!copia){return null;}
  const nomes=copia.dayTypes.map(t=>t.name);
  if(new Set(nomes).size!==nomes.length||nomes.some(nome=>p.dayTypes.filter(t=>t.name===nome).length>1)){return null;}
  const ids=new Set(p.dayTypes.map(t=>t.id));
  const novos=copia.dayTypes.map((t,i)=>{
    const iguais=p.dayTypes.filter(x=>x.name===t.name);
    if(iguais.length===1){return {id:iguais[0].id,name:t.name};}
    let id='escala-'+(i+1);
    while(ids.has(id)){id+='-n';}
    ids.add(id);
    return {id,name:t.name};
  });
  if(p.activities.some(a=>a.dayTypeIds.some(id=>!novos.some(t=>t.id===id)))){return null;}
  return validarRascunhoPlano({...p,dayTypes:novos,cycle:copia.cycle.map(id=>novos[copia.dayTypes.findIndex(t=>t.id===id)].id),cycleAnchorDate:copia.cycleAnchorDate}).plan;
}

/* Projeção de vínculo por identidade, não por nome. A fonte é a escala regular,
   avaliada no dia civil informado. Não muda o início, as atividades ou séries.
   O servidor deverá aplicar o mesmo contrato numa revisão prospectiva. */
export type VinculoEscalaPrograma={fuso:string;tipos:Readonly<Record<string,string>>};
export type ProjecaoEscalaVinculada=
  | {estado:'sem-escala'|'fuso-diferente'|'escala-invalida'}
  | {estado:'tipos-sem-vinculo';ids:string[]}
  | {estado:'igual'|'atualizar';plano:PlanoPessoalV1};
export function projetarEscalaVinculada(p:PlanoPessoalV1,cfg:CfgRotina,vinculo:VinculoEscalaPrograma,efetiva:string):ProjecaoEscalaVinculada {
  if(vinculo.fuso!==p.timezone){return {estado:'fuso-diferente'};}
  if(!p.startDate||!/^\d{4}-\d{2}-\d{2}$/.test(efetiva)){return {estado:'escala-invalida'};}
  const e=escalaDoDia(cfg,efetiva);
  if(!e){return {estado:'sem-escala'};}
  const ancora=new Date(e.desde+'T00:00:00Z');
  if(!Number.isFinite(ancora.getTime())||ancora.toISOString().slice(0,10)!==e.desde){return {estado:'escala-invalida'};}
  const inicio=ancora.getUTCDay();
  const ids=e.semana?.length===7?Array.from({length:7},(_,i)=>e.semana![(inicio+i)%7]):[...(e.ciclo??[])];
  if(!ids.length||ids.length>366||ids.some(id=>!id||(id!==LIVRE&&!tipoPorId(cfg,id)))){return {estado:'escala-invalida'};}
  const semVinculo=[...new Set(ids)].filter(id=>!Object.prototype.hasOwnProperty.call(vinculo.tipos,id)||!p.dayTypes.some(t=>t.id===vinculo.tipos[id]));
  if(semVinculo.length){return {estado:'tipos-sem-vinculo',ids:semVinculo};}
  const ciclo=ids.map(id=>vinculo.tipos[id]);
  if(p.cycleAnchorDate===e.desde&&p.cycle.length===ciclo.length&&p.cycle.every((id,i)=>id===ciclo[i])){return {estado:'igual',plano:p};}
  return {estado:'atualizar',plano:validarRascunhoPlano({...p,cycle:ciclo,cycleAnchorDate:e.desde}).plan};
}
