import type { ItemOrganizacaoH2 } from './organizacaoH2';
import { validarPedidoPrimeiraFatia } from './primeiraFatia';
type AgoraCivil={dia:string;hora:string};
export type LembreteLocalH2=Readonly<{ref:string;titulo:string;dia:string;hora:string;estado:'antecedencia'|'horario'|'atrasado';minutosAte:number}>;
function civilMin(dia:string,hora:string){
  if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dia)||dia<'1001-01-01'||dia>'9998-12-31'||!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(hora)||
    !validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:dia,fim:dia,fuso:'UTC'}).ok)return null;
  return Date.parse(dia+'T'+hora+':00Z')/60000;
}
/** Lembretes civis da projeção já carregada. Não há push, job, alarme
 * do sistema nem conversão de horário de verão para instante real.
 * Não inferir horário para itens sem hora; incluir apenas pendências,
 * antecedência explícita e atrasos de até 24 horas civis. */
export function lembretesLocaisH2(itens:readonly ItemOrganizacaoH2[],agora:AgoraCivil){
  const n=civilMin(agora.dia,agora.hora);
  if(n===null||itens.length>200)return {estado:'indisponivel'} as const;
  const lembretes:LembreteLocalH2[]=[];
  for(const i of itens){
    if(i.tipo==='compromisso'||i.estado==='concluida'||i.estado==='pulada'||i.avisoMin===null||i.hora===null)continue;
    const t=civilMin(i.dia,i.hora);
    if(t===null||!Number.isSafeInteger(i.avisoMin)||i.avisoMin<0||i.avisoMin>10080)return {estado:'indisponivel'} as const;
    const minutosAte=t-n;
    if(minutosAte>i.avisoMin||minutosAte< -1440)continue;
    lembretes.push(Object.freeze({ref:i.ref,titulo:i.titulo,dia:i.dia,hora:i.hora,estado:minutosAte<0?'atrasado':minutosAte===0?'horario':'antecedencia',minutosAte}));
  }
  lembretes.sort((a,b)=>a.minutosAte-b.minutosAte||a.ref.localeCompare(b.ref));
  return {estado:'completo',lembretes:Object.freeze(lembretes)} as const;
}
