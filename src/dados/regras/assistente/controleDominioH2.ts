import { validarTentativaDominioH2,revisarComandoDominioH2,revisaoEsperadaDominioH2,type DominioH2,type TentativaDominioH2,type ComandoDominioH2,type RecorteDominioH2 } from './dominiosH2';
import { validarReciboMutacaoH2,type ResultadoMutacaoPrimeiraFatia } from './primeiraFatia';
import type { DiarioDominioH2 } from '../../homya2/portaDominiosH2';
type Porta={confirmar(t:TentativaDominioH2):Promise<ResultadoMutacaoPrimeiraFatia>;consultarRecibo(op:string):Promise<unknown>};
type Estado=ResultadoMutacaoPrimeiraFatia|{estado:'ocupado'|'obsoleto'|'invalido'|'diario_indisponivel'};
/** Somente UI confiável. Cada domínio tem diário independente, com CAS.
 * Revisar não grava; somente gesto atual confirma a cópia canônica. */
export function criarControleDominioH2(dominio:DominioH2,porta:Porta,diario:DiarioDominioH2,novoId:()=>string){
  let geracao=0,ocupado=false,encerrado=false;
  let proposta:{geracao:number;comando:ComandoDominioH2}|null=null;
  function revisar(v:unknown,recorte:RecorteDominioH2|null){
    if(encerrado||ocupado)return {estado:'ocupado'} as const;
    proposta=null;
    try{
      const comando=revisarComandoDominioH2(v,recorte);
      if(comando.dominio!==dominio)return {estado:'invalido'} as const;
      proposta={geracao:++geracao,comando};
      return {estado:'revisar',geracao,comando} as const;
    }catch{return {estado:'invalido'} as const;}
  }
  async function enviar(t:TentativaDominioH2,retry:boolean):Promise<Estado>{
    const incerto={estado:'indeterminado',operacaoId:t.operacaoId} as const;
    try{
      let r:ResultadoMutacaoPrimeiraFatia;
      if(retry){
        r=validarReciboMutacaoH2(t.operacaoId,revisaoEsperadaDominioH2(t.comando),await porta.consultarRecibo(t.operacaoId));
        if(encerrado)return {estado:'obsoleto'};
        if(r.estado==='indeterminado')return incerto;
        if(r.estado==='pendente')r=await porta.confirmar(t);
      }else r=await porta.confirmar(t);
      if(encerrado)return {estado:'obsoleto'};
      if(r.estado==='pendente'||r.estado==='indeterminado')return r;
      try{if(!await diario.finalizar(t.operacaoId))return {estado:'diario_indisponivel'};}
      catch{return {estado:'diario_indisponivel'};}
      return encerrado?{estado:'obsoleto'}:r;
    }catch{return encerrado?{estado:'obsoleto'}:incerto;}
  }
  async function confirmar(g:number):Promise<Estado>{
    if(encerrado||ocupado)return {estado:'ocupado'};
    if(!proposta||proposta.geracao!==g)return {estado:'obsoleto'};
    const comando=proposta.comando;proposta=null;ocupado=true;
    try{
      const t=validarTentativaDominioH2({operacaoId:novoId(),comando});
      if(!await diario.reservar(t))return {estado:'ocupado'};
      return encerrado?{estado:'obsoleto'}:await enviar(t,false);
    }catch{return encerrado?{estado:'obsoleto'}:{estado:'diario_indisponivel'};}
    finally{ocupado=false;}
  }
  async function repetir():Promise<Estado>{
    if(encerrado||ocupado)return {estado:'ocupado'};
    ocupado=true;proposta=null;
    try{
      const bruto=await diario.ler();
      if(encerrado)return {estado:'obsoleto'};
      if(bruto===null)return {estado:'invalido'};
      const t=validarTentativaDominioH2(bruto);
      if(t.comando.dominio!==dominio)return {estado:'diario_indisponivel'};
      return await enviar(t,true);
    }catch{return {estado:'diario_indisponivel'};}
    finally{ocupado=false;}
  }
  function invalidar(){proposta=null;}
  function encerrar(){encerrado=true;proposta=null;}
  return {revisar,confirmar,repetir,invalidar,encerrar};
}
