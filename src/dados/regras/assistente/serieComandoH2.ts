import { validarPedidoPrimeiraFatia } from './primeiraFatia';

type Regra = {tipo:'dias';intervalo:number}|{tipo:'semanal';mascara:number}|{tipo:'mensal';dia:number};
type Dados = {titulo:string;primeira:string;ate:string|null;hora:string|null;fuso:string;regra:Regra};
type Rascunho = {tipo:'criar_serie';dados:Dados}|{tipo:'substituir_serie';ref:string;revisao:number;aPartirDe:string;dados:Dados};
type Resultado = {estado:'invalido'}|{estado:'revisar';rascunho:Rascunho};
function objeto(v:unknown):v is Record<string,unknown> {
  return typeof v==='object' && v!==null && !Array.isArray(v);
}
function chaves(v:Record<string,unknown>,ks:string[]) {
  return Object.keys(v).length===ks.length && ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));
}
function dia(v:unknown):v is string {
  return typeof v==='string' && v>='1001-01-01' && v<='9998-12-31' &&
    validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;
}
function inteiro(v:unknown,min:number,max:number):v is number {
  return typeof v==='number' && Number.isSafeInteger(v) && v>=min && v<=max;
}
function regra(v:unknown,primeira:string):Regra|null {
  if(!objeto(v)) return null;
  const d=new Date(primeira+'T00:00:00Z');
  if(v.tipo==='dias' && chaves(v,['tipo','intervalo']) && inteiro(v.intervalo,1,90)) {
    return {tipo:'dias',intervalo:v.intervalo};
  }
  if(v.tipo==='semanal' && chaves(v,['tipo','mascara']) && inteiro(v.mascara,1,127) && (v.mascara&(1<<d.getUTCDay()))!==0) {
    return {tipo:'semanal',mascara:v.mascara};
  }
  if(v.tipo==='mensal' && chaves(v,['tipo','dia']) && (v.dia===-1 || inteiro(v.dia,1,31))) {
    const ultimo=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    if(d.getUTCDate()===(v.dia===-1?ultimo:Math.min(v.dia,ultimo))) {
      return {tipo:'mensal',dia:v.dia};
    }
  }
  return null;
}

/** Candidata de revisão de dados já normalizados, não execução. A substituição
 * representa nova versão futura, nunca reescrever a regra histórica. A data
 * civil mínima é fornecida pela composição confiável no fuso da série.
 * Não resolve a ref, não gera UUID, não apaga exceções nem autoriza gravação.
 */
export function revisarSerieH2(entrada:unknown,hoje:unknown):Resultado {
  const invalido={estado:'invalido'} as const;
  if(!objeto(entrada)||entrada.versao!==1||!dia(hoje)) return invalido;
  const {tipo,titulo,primeira,ate,hora,fuso,ref,revisao,aPartirDe}=entrada;
  if(tipo!=='criar_serie' && tipo!=='substituir_serie') return invalido;
  const ks=['versao','tipo','titulo','primeira','ate','hora','fuso','regra'];
  if(!chaves(entrada,tipo==='criar_serie'?ks:[...ks,'ref','revisao','aPartirDe'])) return invalido;
  if(!dia(primeira)||primeira<hoje||(ate!==null&&(!dia(ate)||ate<primeira))) return invalido;
  const q=validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:primeira,fim:primeira,fuso});
  const p=validarPedidoPrimeiraFatia({versao:1,tipo:'criar',operacaoId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',titulo,dia:primeira,hora});
  const r=regra(entrada.regra,primeira);
  if(!q.ok||q.pedido.tipo!=='consultar'||!p.ok||p.pedido.tipo!=='criar'||!r) return invalido;
  const dados={titulo:p.pedido.titulo,primeira,ate,hora:p.pedido.hora,fuso:q.pedido.fuso,regra:r};
  if(tipo==='criar_serie') return {estado:'revisar',rascunho:{tipo,dados}};
  if(typeof ref!=='string'||!/^s[1-9][0-9]{0,8}$/.test(ref)||!inteiro(revisao,0,Number.MAX_SAFE_INTEGER-1)||
    !dia(aPartirDe)||aPartirDe<=hoje||primeira<aPartirDe) return invalido;
  return {estado:'revisar',rascunho:{tipo,ref,revisao,aPartirDe,dados}};
}
