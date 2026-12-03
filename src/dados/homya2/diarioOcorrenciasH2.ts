import { validarPedidoPrimeiraFatia } from '../regras/assistente/primeiraFatia';
import { criarDiarioWebOperacoesH2, type DiarioOperacoesH2 } from './diarioH2';

export type AprovacaoOcorrenciaH2=Readonly<{operacaoId:string;recorte:string;ref:string;revisao:number;acao:'concluir'|'pular'|'reagendar'|'reabrir'|'desfazer';destino:string|null}>;
export type DiarioOcorrenciasH2=DiarioOperacoesH2<AprovacaoOcorrenciaH2>;
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function validarAprovacaoOcorrenciaH2(v:unknown):AprovacaoOcorrenciaH2 {
  if(typeof v!=='object'||v===null||Array.isArray(v)||Object.keys(v).length!==6||
    !('operacaoId' in v)||!('recorte' in v)||!('ref' in v)||!('revisao' in v)||!('acao' in v)||!('destino' in v))
    throw new Error('Diário H2 inválido');
  const {operacaoId,recorte,ref,revisao,acao,destino}=v;
  if(!uuid(operacaoId)||!uuid(recorte)||typeof ref!=='string'||!/^o[1-9][0-9]{0,8}$/.test(ref)||
    typeof revisao!=='number'||!Number.isSafeInteger(revisao)||revisao<0||revisao>=Number.MAX_SAFE_INTEGER||
    (acao!=='concluir'&&acao!=='pular'&&acao!=='reagendar'&&acao!=='reabrir'&&acao!=='desfazer'))
    throw new Error('Diário H2 inválido');
  if(acao==='reagendar'){
    if(typeof destino!=='string'||destino<'1001-01-01'||destino>'9998-12-31'||
      !validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:destino,fim:destino,fuso:'UTC'}).ok)
      throw new Error('Diário H2 inválido');
    return Object.freeze({operacaoId,recorte,ref,revisao,acao,destino});
  }
  if(destino!==null||(acao==='desfazer'&&revisao===0)) throw new Error('Diário H2 inválido');
  return Object.freeze({operacaoId,recorte,ref,revisao,acao,destino:null});
}
export function criarDiarioWebOcorrenciasH2(ambiente:'h2'|'local',titularId:string):DiarioOcorrenciasH2 {
  return criarDiarioWebOperacoesH2(ambiente,titularId,'ocorrencias',validarAprovacaoOcorrenciaH2,t=>t.operacaoId);
}
