import { validarOrganizacaoH2,type ItemOrganizacaoH2 } from './organizacaoH2';
import { planejarDiaH2,type JanelaPlanejamentoH2 } from './planejamentoAdaptativoH2';
import { validarPedidoPrimeiraFatia } from './primeiraFatia';
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function validarRecortePlanejamentoH2(periodo:unknown,v:unknown){
  const falha={estado:'indisponivel'} as const;
  if(typeof v!=='object'||v===null||Array.isArray(v)||Object.keys(v).length!==2||!('recorte' in v)||!('resposta' in v))return falha;
  const r=validarOrganizacaoH2(periodo,v.resposta);
  if(r.estado!=='completo')return v.recorte===null?{estado:r.estado}:falha;
  if(r.itens.some(i=>i.tipo==='tarefa')?!uuid(v.recorte):v.recorte!==null)return falha;
  return {estado:'completo',recorte:typeof v.recorte==='string'?v.recorte:null,itens:r.itens} as const;
}
/** Apenas movimentos de horário de tarefas avulsas selecionadas. Não inferir
 * alvos por títulos, não aplicar reduções, adiamentos ou novos compromissos.
 * Toda execução exige nova revisão; a agenda pode mudar após a leitura. */
export function prepararMovimentoPlanejadoH2(j:JanelaPlanejamentoH2,itens:readonly ItemOrganizacaoH2[],ref:string,operacaoId:string){
  const falha={estado:'invalido'} as const;
  const r=planejarDiaH2(j,itens);
  if(r.estado!=='proposta'||r.proposta.conflitos.length)return falha;
  const alvo=itens.find(i=>i.ref===ref&&i.tipo==='tarefa'&&i.estado==='aberta'&&i.dia===j.dia);
  const m=r.proposta.mudancas.find(x=>x.acao==='mover'&&x.id===ref);
  if(!alvo||!m||m.acao!=='mover'||!j.flexiveis.includes(ref)||!/^v[1-9][0-9]{0,8}$/.test(ref)||m.para<0||m.para>=1440)return falha;
  // Não aplicar movimento que dependa de mudanças ainda não confirmadas.
  const isolado=planejarDiaH2({...j,flexiveis:[ref]},itens);
  if(isolado.estado!=='proposta'||isolado.proposta.conflitos.length||
    !isolado.proposta.mudancas.some(x=>x.acao==='mover'&&x.id===ref&&x.para===m.para))return falha;
  const hora=String(Math.floor(m.para/60)).padStart(2,'0')+':'+String(m.para%60).padStart(2,'0');
  const p=validarPedidoPrimeiraFatia({versao:1,tipo:'reagendar',operacaoId,ref:'t'+ref.slice(1),revisao:alvo.revisao,dia:j.dia,hora});
  if(!p.ok||p.pedido.tipo!=='reagendar')return falha;
  return {estado:'revisar',pedido:p.pedido,titulo:alvo.titulo,anterior:alvo.hora,nova:hora} as const;
}
