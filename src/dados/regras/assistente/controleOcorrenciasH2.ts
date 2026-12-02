import { revisarOcorrenciaH2 } from './revisaoOcorrenciaH2';
import { validarReciboMutacaoH2, type ResultadoMutacaoPrimeiraFatia } from './primeiraFatia';
import { validarAprovacaoOcorrenciaH2, type AprovacaoOcorrenciaH2, type DiarioOcorrenciasH2 } from '../../homya2/diarioOcorrenciasH2';

type Revisao = Extract<ReturnType<typeof revisarOcorrenciaH2>,{estado:'revisar'}>;
type Estado = {estado:'recusado'|'ocupado'|'obsoleto'|'diario_indisponivel'}|ResultadoMutacaoPrimeiraFatia;
export interface PortaOcorrenciasH2 {
  aprovar(comando:AprovacaoOcorrenciaH2):Promise<unknown>;
  executar(operacaoId:string):Promise<unknown>;
  consultarRecibo(operacaoId:string):Promise<unknown>;
  encerrarTentativa(operacaoId:string):Promise<unknown>;
}
const uuid = (v:unknown):v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);

/** Controlador candidato por sessão. Reserva persistida antes de qualquer rede.
 * Não disponibilizar confirmar/repetir à IA. Após troca de sessão, consulta
 * recibo do titular; aprovação antiga não é reemitida em outra sessão.
 */
export function criarControleOcorrenciasH2(porta:PortaOcorrenciasH2,novoId:()=>string,diario:DiarioOcorrenciasH2) {
  let geracao=0, encerrado=false, ocupado=false;
  let pendente:{geracao:number;recorte:string;revisao:Revisao}|null=null;
  let tentativa:AprovacaoOcorrenciaH2|null=null;
  function revisar(entrada:unknown,periodo:unknown,resposta:unknown,recorte:unknown) {
    if(encerrado||ocupado||tentativa) return {estado:'ocupado'} as const;
    pendente=null;
    const r=revisarOcorrenciaH2(entrada,periodo,resposta);
    if(r.estado!=='revisar') return r;
    if(!uuid(recorte)) return {estado:'recorte_incompleto'} as const;
    geracao++;
    pendente={geracao,recorte,revisao:{...r,anterior:{...r.anterior}}};
    return {...r,geracao};
  }
  async function restaurar():Promise<boolean> {
    const bruto=await diario.ler();
    if(encerrado) return false;
    tentativa=bruto===null?null:validarAprovacaoOcorrenciaH2(bruto);
    return true;
  }
  async function finalizar(t:AprovacaoOcorrenciaH2,r:ResultadoMutacaoPrimeiraFatia):Promise<Estado> {
    if(encerrado) return {estado:'obsoleto'};
    if(r.estado==='indeterminado'||r.estado==='pendente') return r;
    try {
      if(!await diario.finalizar(t.operacaoId)) return {estado:'diario_indisponivel'};
    } catch { return {estado:'diario_indisponivel'}; }
    if(encerrado) return {estado:'obsoleto'};
    tentativa=null;
    return r;
  }
  async function enviar(t:AprovacaoOcorrenciaH2,recuperando:boolean):Promise<Estado> {
    const incerto={estado:'indeterminado',operacaoId:t.operacaoId} as const;
    try {
      if(recuperando){
        const recebido=await porta.consultarRecibo(t.operacaoId);
        if(encerrado) return {estado:'obsoleto'};
        const r=validarReciboMutacaoH2(t.operacaoId,t.revisao+1,recebido);
        if(r.estado!=='indeterminado'&&r.estado!=='pendente') return finalizar(t,r);
        // Somente ausência explícita do recibo autoriza retry; resposta inválida
        // ou consulta indisponível não é prova de que a operação não ocorreu.
        if(r.estado!=='pendente') return incerto;
      }
      const a=await porta.aprovar(t);
      if(encerrado) return {estado:'obsoleto'};
      if(a==='recusado') {
        // Só remover diário com recibo terminal obtido sob lock no servidor.
        // O encerramento não reapresenta autorização nem escreve ocorrência.
        const bruto=await porta.encerrarTentativa(t.operacaoId);
        if(encerrado)return {estado:'obsoleto'};
        return finalizar(t,validarReciboMutacaoH2(t.operacaoId,t.revisao+1,bruto));
      }
      if(a!=='aprovada') return incerto;
      const bruto=await porta.executar(t.operacaoId);
      if(encerrado) return {estado:'obsoleto'};
      return finalizar(t,validarReciboMutacaoH2(t.operacaoId,t.revisao+1,bruto));
    } catch {return encerrado?{estado:'obsoleto'}:incerto;}
  }
  async function confirmar(g:number):Promise<Estado> {
    if(encerrado||ocupado||tentativa) return {estado:'ocupado'};
    if(!pendente||pendente.geracao!==g) return {estado:'obsoleto'};
    const p=pendente; pendente=null;
    const op=novoId();
    if(!uuid(op)) return {estado:'recusado'};
    ocupado=true;
    try{
      const t=validarAprovacaoOcorrenciaH2({operacaoId:op,recorte:p.recorte,ref:p.revisao.anterior.ref,
        revisao:p.revisao.anterior.revisao,acao:p.revisao.acao,destino:p.revisao.destino});
      if(!await diario.reservar(t)){
        await restaurar();
        return {estado:'ocupado'};
      }
      if(encerrado) return {estado:'obsoleto'};
      tentativa=t;
      return await enviar(t,false);
    }catch{return encerrado?{estado:'obsoleto'}:{estado:'diario_indisponivel'};}
    finally{ocupado=false;}
  }
  async function repetir():Promise<Estado> {
    if(encerrado||ocupado) return {estado:'ocupado'};
    ocupado=true;pendente=null;
    try{
      if(!await restaurar()) return {estado:'obsoleto'};
      return tentativa?await enviar(tentativa,true):{estado:'recusado'};
    }catch{return encerrado?{estado:'obsoleto'}:{estado:'diario_indisponivel'};}
    finally{ocupado=false;}
  }
  function invalidar(){pendente=null;}
  function encerrar(){encerrado=true;pendente=null;tentativa=null;}
  return {revisar,confirmar,repetir,invalidar,encerrar};
}
