import { revisarOcorrenciaH2 } from './revisaoOcorrenciaH2';
import { validarReciboMutacaoH2, type ResultadoMutacaoPrimeiraFatia } from './primeiraFatia';

type Revisao = Extract<ReturnType<typeof revisarOcorrenciaH2>,{estado:'revisar'}>;
type Aprovacao = Readonly<{operacaoId:string;recorte:string;ref:string;revisao:number;acao:Revisao['acao'];destino:string|null}>;
type Estado = {estado:'recusado'|'ocupado'|'obsoleto'}|ResultadoMutacaoPrimeiraFatia;
export interface PortaOcorrenciasH2 {
  aprovar(comando:Aprovacao):Promise<unknown>;
  executar(operacaoId:string):Promise<unknown>;
}
const uuid = (v:unknown):v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);

/** Controlador candidato por instância de sessão. Só a composição de confiança
 * publica recorte e recebe o gesto humano; não fornecer a porta ou confirmar à IA.
 * Sem diário durável: não conectar à sessão real até persistir tentativas incertas.
 */
export function criarControleOcorrenciasH2(porta:PortaOcorrenciasH2,novoId:()=>string) {
  let geracao=0, encerrado=false, ocupado=false;
  let pendente:{geracao:number;recorte:string;revisao:Revisao}|null=null;
  let tentativa:Aprovacao|null=null;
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
  async function enviar():Promise<Estado> {
    const t=tentativa;
    if(!t||encerrado) return {estado:'recusado'};
    ocupado=true;
    try {
      // Retry usa exatamente a mesma aprovação e operação, nunca gera novo ID.
      const a=await porta.aprovar(t);
      if(encerrado) return {estado:'obsoleto'};
      if(a==='recusado') {
        tentativa=null;
        return {estado:'recusado',operacaoId:t.operacaoId};
      }
      if(a!=='aprovada') return {estado:'indeterminado',operacaoId:t.operacaoId};
      const bruto=await porta.executar(t.operacaoId);
      if(encerrado) return {estado:'obsoleto'};
      const r=validarReciboMutacaoH2(t.operacaoId,t.revisao+1,bruto);
      if(r.estado!=='indeterminado'&&r.estado!=='pendente') tentativa=null;
      return r;
    } catch { return encerrado?{estado:'obsoleto'}:{estado:'indeterminado',operacaoId:t.operacaoId}; }
    finally { ocupado=false; }
  }
  async function confirmar(g:number):Promise<Estado> {
    if(encerrado||ocupado||tentativa) return {estado:'ocupado'};
    if(!pendente||pendente.geracao!==g) return {estado:'obsoleto'};
    const p=pendente; pendente=null;
    const op=novoId();
    if(!uuid(op)) return {estado:'recusado'};
    tentativa=Object.freeze({operacaoId:op,recorte:p.recorte,ref:p.revisao.anterior.ref,
      revisao:p.revisao.anterior.revisao,acao:p.revisao.acao,destino:p.revisao.destino});
    return enviar();
  }
  async function repetir():Promise<Estado> {
    if(encerrado||ocupado) return {estado:'ocupado'};
    return enviar();
  }
  function invalidar(){pendente=null;}
  function encerrar(){encerrado=true;pendente=null;tentativa=null;}
  return {revisar,confirmar,repetir,invalidar,encerrar};
}
