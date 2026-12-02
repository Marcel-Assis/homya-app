import { criarDiarioWebOperacoesH2, type DiarioOperacoesH2 } from './diarioH2';
import { revisarSerieDetalhadaH2 } from '../regras/assistente/serieDetalhadaH2';
type Rascunho=Extract<ReturnType<typeof revisarSerieDetalhadaH2>,{estado:'revisar'}>['rascunho'];
export type TentativaSerieH2=Readonly<{operacaoId:string;recorte:string|null;hoje:string;entrada:Readonly<Record<string,unknown>>}>;
export type DiarioSeriesH2=DiarioOperacoesH2<TentativaSerieH2>;
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function entradaCanonicaSerieH2(r:Rascunho):Readonly<Record<string,unknown>>{
  const base={versao:2,tipo:r.tipo,...r.dados,regra:Object.freeze({...r.dados.regra})};
  return Object.freeze(r.tipo==='criar_serie'?base:{...base,ref:r.ref,revisao:r.revisao,aPartirDe:r.aPartirDe});
}
export function validarTentativaSerieH2(v:unknown):TentativaSerieH2{
  if(typeof v!=='object'||v===null||Array.isArray(v)||Object.keys(v).length!==4||
    !('operacaoId' in v)||!uuid(v.operacaoId)||!('recorte' in v)||!('entrada' in v)||!('hoje' in v)||typeof v.hoje!=='string')
    throw new Error('Diário H2 inválido');
  const r=revisarSerieDetalhadaH2(v.entrada,v.hoje);
  if(r.estado!=='revisar'||(r.rascunho.tipo==='criar_serie'?v.recorte!==null:!uuid(v.recorte)))throw new Error('Diário H2 inválido');
  return Object.freeze({operacaoId:v.operacaoId,recorte:typeof v.recorte==='string'?v.recorte:null,hoje:v.hoje,entrada:entradaCanonicaSerieH2(r.rascunho)});
}
export function criarDiarioWebSeriesH2(ambiente:'h2'|'local',titularId:string):DiarioSeriesH2{
  return criarDiarioWebOperacoesH2(ambiente,titularId,'series',validarTentativaSerieH2,t=>t.operacaoId);
}
