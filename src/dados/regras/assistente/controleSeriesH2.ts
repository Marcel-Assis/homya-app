import { revisarSerieDetalhadaH2 } from './serieDetalhadaH2';
import { validarRecorteSeriesH2 } from './recorteSeriesH2';
import { validarReciboMutacaoH2, type ResultadoMutacaoPrimeiraFatia } from './primeiraFatia';
import { entradaCanonicaSerieH2, validarTentativaSerieH2, type DiarioSeriesH2,type TentativaSerieH2 } from '../../homya2/diarioSeriesH2';
type Estado=ResultadoMutacaoPrimeiraFatia|{estado:'ocupado'|'obsoleto'|'diario_indisponivel'|'invalido'};
type Porta={
  confirmarSerie(entrada:unknown,hoje:unknown,operacaoId:string,recorte:string|null):Promise<ResultadoMutacaoPrimeiraFatia>;
  consultarReciboSerie(op:string):Promise<unknown>;
};
/** Composição confiável entrega recorte e data civil; UI apresenta a proposta.
 * Nunca disponibilizar confirmar/repetir como ferramenta do modelo. */
export function criarControleSeriesH2(porta:Porta,diario:DiarioSeriesH2,novoId:()=>string){
  let geracao=0,ocupado=false,encerrado=false;
  let pendente:{geracao:number;entrada:Readonly<Record<string,unknown>>;hoje:string;recorte:string|null}|null=null;
  function revisar(entrada:unknown,hoje:unknown,periodo:unknown,resposta:unknown){
    if(encerrado||ocupado)return {estado:'ocupado'} as const;
    pendente=null;
    const r=revisarSerieDetalhadaH2(entrada,hoje);
    if(r.estado!=='revisar'||typeof hoje!=='string')return {estado:'invalido'} as const;
    let recorte:string|null=null;
    const a=r.rascunho;
    if(a.tipo==='substituir_serie'){
      const c=validarRecorteSeriesH2(periodo,resposta);
      if(c.estado!=='completo'||!c.recorte)return {estado:'obsoleto'} as const;
      const alvo=c.itens.find(i=>i.ref===a.ref&&i.revisao===a.revisao);
      if(!alvo||alvo.fuso!==a.dados.fuso||a.aPartirDe<=alvo.primeira||(alvo.ate!==null&&a.aPartirDe>alvo.ate))return {estado:'obsoleto'} as const;
      recorte=c.recorte;
    }
    pendente={geracao:++geracao,entrada:entradaCanonicaSerieH2(a),hoje,recorte};
    return {...r,geracao};
  }
  async function enviar(t:TentativaSerieH2,retry:boolean):Promise<Estado>{
    const incerto={estado:'indeterminado',operacaoId:t.operacaoId} as const;
    try{
      let r:ResultadoMutacaoPrimeiraFatia;
      if(retry){
        r=validarReciboMutacaoH2(t.operacaoId,0,await porta.consultarReciboSerie(t.operacaoId));
        if(encerrado)return {estado:'obsoleto'};
        if(r.estado==='indeterminado')return incerto;
        if(r.estado==='pendente')r=await porta.confirmarSerie(t.entrada,t.hoje,t.operacaoId,t.recorte);
      }else r=await porta.confirmarSerie(t.entrada,t.hoje,t.operacaoId,t.recorte);
      if(encerrado)return {estado:'obsoleto'};
      if(r.estado==='pendente'||r.estado==='indeterminado')return r;
      try{if(!await diario.finalizar(t.operacaoId))return {estado:'diario_indisponivel'};}
      catch{return {estado:'diario_indisponivel'};}
      return encerrado?{estado:'obsoleto'}:r;
    }catch{return encerrado?{estado:'obsoleto'}:incerto;}
  }
  async function confirmar(g:number):Promise<Estado>{
    if(encerrado||ocupado)return {estado:'ocupado'};
    if(!pendente||pendente.geracao!==g)return {estado:'obsoleto'};
    const {entrada,hoje,recorte}=pendente;pendente=null;ocupado=true;
    try{
      const t=validarTentativaSerieH2({operacaoId:novoId(),entrada,hoje,recorte});
      if(!await diario.reservar(t))return {estado:'ocupado'};
      return encerrado?{estado:'obsoleto'}:await enviar(t,false);
    }catch{return encerrado?{estado:'obsoleto'}:{estado:'diario_indisponivel'};}
    finally{ocupado=false;}
  }
  async function repetir():Promise<Estado>{
    if(encerrado||ocupado)return {estado:'ocupado'};
    ocupado=true;pendente=null;
    try{
      const bruto=await diario.ler();
      if(encerrado)return {estado:'obsoleto'};
      if(bruto===null)return {estado:'invalido'};
      return await enviar(validarTentativaSerieH2(bruto),true);
    }catch{return {estado:'diario_indisponivel'};}
    finally{ocupado=false;}
  }
  function invalidar(){pendente=null;}
  function encerrar(){encerrado=true;pendente=null;}
  return {revisar,confirmar,repetir,invalidar,encerrar};
}
