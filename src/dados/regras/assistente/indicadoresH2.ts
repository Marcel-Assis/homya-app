import { objetoLocalH2,chavesLocalH2,uuidLocalH2,diaLocalH2 } from './comprasH2';
export const dominiosFeedbackH2=['agenda','tarefas','compromissos','series','ocorrencias','habitos','rotinas'] as const;
export type DominioFeedbackH2=typeof dominiosFeedbackH2[number];
export type FeedbackH2=Readonly<{id:string;dia:string;dominio:DominioFeedbackH2;resultado:'resolveu'|'em_parte'|'nao';motivo:'tempo'|'clareza'|'adaptacao'|'outro'|null}>;
export type CadernoIndicadoresH2=Readonly<{versao:1;revisao:number;feedbacks:readonly FeedbackH2[]}>;
function feedback(v:unknown):FeedbackH2{
 if(!objetoLocalH2(v)||!chavesLocalH2(v,['id','dia','dominio','resultado','motivo'])||!uuidLocalH2(v.id)||!diaLocalH2(v.dia)||typeof v.dominio!=='string'||!dominiosFeedbackH2.includes(v.dominio as DominioFeedbackH2)||
 (v.resultado!=='resolveu'&&v.resultado!=='em_parte'&&v.resultado!=='nao')||(v.motivo!==null&&v.motivo!=='tempo'&&v.motivo!=='clareza'&&v.motivo!=='adaptacao'&&v.motivo!=='outro'))throw Error('Feedback inválido');
 return Object.freeze({id:v.id,dia:v.dia,dominio:v.dominio as DominioFeedbackH2,resultado:v.resultado,motivo:v.motivo});
}
export function validarIndicadoresH2(v:unknown):CadernoIndicadoresH2{
 if(!objetoLocalH2(v)||!chavesLocalH2(v,['versao','revisao','feedbacks'])||v.versao!==1||typeof v.revisao!=='number'||!Number.isSafeInteger(v.revisao)||v.revisao<0||!Array.isArray(v.feedbacks)||v.feedbacks.length>500)throw Error('Indicadores inválidos');
 const feedbacks=v.feedbacks.map(feedback);
 if(new Set(feedbacks.map(f=>f.id)).size!==feedbacks.length)throw Error('Feedback duplicado');
 return Object.freeze({versao:1,revisao:v.revisao,feedbacks:Object.freeze(feedbacks)});
}
export const indicadoresVaziosH2=()=>validarIndicadoresH2({versao:1,revisao:0,feedbacks:[]});
/** Somente feedback voluntário associado a confirmação observada nesta sessão.
 * Sem títulos, texto livre, UUID do banco, tokens ou chamada externa. */
export function registrarFeedbackH2(caderno:unknown,entrada:unknown,hoje:string){
 const c=validarIndicadoresH2(caderno),f=feedback(entrada);
 if(f.dia!==hoje||c.revisao>=Number.MAX_SAFE_INTEGER)throw Error('Feedback inválido');
 if(c.feedbacks.some(x=>x.id===f.id))return c;
 if(c.feedbacks.filter(x=>x.dia===hoje).length>=3)return c;
 return validarIndicadoresH2({versao:1,revisao:c.revisao+1,feedbacks:[...c.feedbacks.slice(-499),f]});
}
export function resumirFeedbackH2(c:CadernoIndicadoresH2){
 const total=c.feedbacks.length;
 return {total,resolveu:c.feedbacks.filter(f=>f.resultado==='resolveu').length,emParte:c.feedbacks.filter(f=>f.resultado==='em_parte').length,nao:c.feedbacks.filter(f=>f.resultado==='nao').length};
}
