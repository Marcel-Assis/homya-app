import { contextoPlanoHoje } from './contextoPlano';
import { reservarIA, reconciliarIA, type LivroIA, type LimitesIA, type FinalidadeIA } from './orcamento';
import type { PlanoLab } from '../plugins/planoPessoal';

/** Fixture local: não recebe prompt livre, histórico, nome, unidade, identidade
 * nem token de acesso no payload entregue ao simulador. Não é autorização real.
 */
type ContextoMinimo=Readonly<{versao:1;previstas:number;observadas:number;concluidas:number}>;
type Proposta='revisar-registros'|'revisar-pendencias'|'sem-sugestao';
type Recibo={custo:number;proposta:Proposta};
type Pedido=Readonly<{id:string;conta:string;revisao:number;finalidade:FinalidadeIA;agora:Date;consentimento:boolean}>;
type Config=Readonly<{limites:LimitesIA;maximo:number;permitido:boolean}>;
type Saida={estado:'proposta';proposta:Proposta;livro:LivroIA}|{estado:'indisponivel'|'negado'|'limite'|'duplicado'|'bloqueado'|'pendente';livro:LivroIA};
const sugerir=(c:ContextoMinimo):Proposta=>c.observadas<c.previstas?'revisar-registros':c.concluidas<c.observadas?'revisar-pendencias':'sem-sugestao';
export function simularGatewayIA(livro:LivroIA,config:Config,p:Pedido,plano:PlanoLab,simular:(c:ContextoMinimo)=>unknown=c=>({custo:1,proposta:sugerir(c)})):Saida {
  if(!/^lab-[a-zA-Z0-9_-]{1,124}$/.test(p.conta)||p.consentimento!==true||!config.permitido||plano.instalacao.dono!==p.conta)return {estado:'negado',livro};
  const c=contextoPlanoHoje(plano,{dono:p.conta,revisao:p.revisao},p.agora);
  if(!c)return {estado:'indisponivel',livro};
  const reserva=reservarIA(livro,config.limites,{...p,provedor:'fake',maximo:config.maximo,provedoresPermitidos:['fake']});
  if(reserva.estado!=='reservado')return {estado:reserva.estado,livro:reserva.livro};
  const minimo:ContextoMinimo={versao:1,...c.cobertura.atividades};
  let resposta:unknown;
  try{resposta=simular(minimo);}catch{return {estado:'pendente',livro:reserva.livro};}
  if(typeof resposta!=='object'||resposta===null||Array.isArray(resposta))return {estado:'pendente',livro:reserva.livro};
  const recibo=resposta as Partial<Recibo>;
  if(typeof recibo.custo!=='number'||!Number.isSafeInteger(recibo.custo)||recibo.custo<0)return {estado:'pendente',livro:reserva.livro};
  // Mesmo conteúdo inválido pode ter custo; reconciliar antes de validar proposta.
  const r=reconciliarIA(reserva.livro,p.id,p.conta,recibo.custo);
  if(r.estado==='excesso')return {estado:'bloqueado',livro:r.livro};
  if(r.estado!=='reconciliado'||Object.keys(resposta).length!==2||!recibo.proposta||
     !['revisar-registros','revisar-pendencias','sem-sugestao'].includes(recibo.proposta))return {estado:'indisponivel',livro:r.livro};
  return {estado:'proposta',proposta:recibo.proposta,livro:r.livro};
}
