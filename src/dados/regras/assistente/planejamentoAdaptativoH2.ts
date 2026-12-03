import { planejarDia,paraMinutos,type ItemDia } from './planejador';
import type { ItemOrganizacaoH2 } from './organizacaoH2';
import { validarPedidoPrimeiraFatia } from './primeiraFatia';
export type JanelaPlanejamentoH2={dia:string;fuso:string;inicio:string;fim:string;agora:string;energia:'baixa'|'normal'|'alta';sonoHoras:number|null;flexiveis:readonly string[];imprevisto:{inicio:string;duracaoMin:number}|null};
const hora=(v:string)=>/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
/** Adapta o planejador existente, sem criar um segundo motor. Só aceita
 * disponibilidade declarada; compromissos e itens não selecionados rígidos.
 * Sem duração/horário de blocos protegidos, não inventar lacunas. Sugestões
 * são informativas: ref vN não é referência executável. */
export function planejarDiaH2(j:JanelaPlanejamentoH2,itens:readonly ItemOrganizacaoH2[]){
  const invalido={estado:'invalido'} as const;
  if(!validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:j.dia,fim:j.dia,fuso:j.fuso}).ok||
    ![j.inicio,j.fim,j.agora].every(hora)||j.inicio>=j.fim||j.agora>=j.fim||
    !['baixa','normal','alta'].includes(j.energia)||(j.sonoHoras!==null&&(!Number.isFinite(j.sonoHoras)||j.sonoHoras<0||j.sonoHoras>24))||
    itens.length>200||new Set(j.flexiveis).size!==j.flexiveis.length||j.flexiveis.length>50)return invalido;
  if(j.imprevisto&&(!hora(j.imprevisto.inicio)||!Number.isSafeInteger(j.imprevisto.duracaoMin)||j.imprevisto.duracaoMin<1||paraMinutos(j.imprevisto.inicio)+j.imprevisto.duracaoMin>1440))return invalido;
  const dia=itens.filter(i=>i.dia===j.dia&&(i.tipo==='compromisso'||(i.estado!=='concluida'&&i.estado!=='pulada')));
  if(j.flexiveis.some(ref=>!dia.some(i=>i.ref===ref&&i.tipo!=='compromisso')))return invalido;
  const dados:ItemDia[]=[],semDados:string[]=[];
  for(const i of dia){
    const flex=j.flexiveis.includes(i.ref)&&i.tipo!=='compromisso';
    const inicio=i.hora===null?undefined:paraMinutos(i.hora);
    const dur=i.tipo==='compromisso'?(inicio!==undefined&&i.fim!==null?paraMinutos(i.fim)-inicio:null):i.duracaoMin;
    if(dur===null||dur<=0||(!flex&&inicio===undefined)||(inicio!==undefined&&inicio+dur>1440)){semDados.push(i.ref);continue;}
    dados.push({id:i.ref,origem:i.tipo==='ocorrencia'?'atividade':i.tipo,titulo:i.titulo,inicio,duracao:dur,rigido:!flex,
      prioridade:i.tipo==='compromisso'||i.prioridade==='alta'?1:i.prioridade==='baixa'?3:2,feito:false});
  }
  if(semDados.length)return {estado:'dados_insuficientes',refs:semDados} as const;
  const proposta=planejarDia({data:j.dia,agora:paraMinutos(j.agora),inicio:paraMinutos(j.inicio),fim:paraMinutos(j.fim),itens:dados},
    {energia:j.energia,...(j.sonoHoras===null?{}:{sonoHoras:j.sonoHoras}),...(j.imprevisto?{imprevistos:[{...j.imprevisto,titulo:'Imprevisto'}]}:{})});
  return {estado:'proposta',proposta} as const;
}
