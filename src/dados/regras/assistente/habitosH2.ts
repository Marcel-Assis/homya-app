import { blocoHabitoValido } from '../../../../supabase/functions/assistente/contrato';
import { validarPedidoPrimeiraFatia } from './primeiraFatia';

type Dados = {titulo:string;tipo:'frequencia'|'contador'|'medida'|'corrida';meta:number;unidade:string|null;
  periodo:'day'|'week'|'month'|null;inicial:number|null;primeira:string;fuso:string};
type Registro = {dia:string;revisao:number;valor:number|null};
type Resultado = {estado:'invalido'|'nao_suportado'}|{estado:'revisar';dados:Dados};
function objeto(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function chaves(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
function dia(v:unknown):v is string {
  return typeof v==='string'&&v>='1001-01-01'&&v<='9998-12-31'&&validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;
}
function numero(v:unknown):v is number {
  return typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<100000000&&Math.round(v*100)/100===v;
}
const titulo=(s:string)=>s.trim().replace(/\s+/g,' ');

/** Usa o contrato de hábito já existente. Dias preferidos de corrida ainda
 * exigem associação de agenda; não os descartar silenciosamente. */
export function revisarHabitoH2(entrada:unknown):Resultado {
  if(!objeto(entrada)||!chaves(entrada,['versao','habito','primeira','fuso'])||entrada.versao!==1||
    !dia(entrada.primeira)||!blocoHabitoValido(entrada.habito)) return {estado:'invalido'};
  const q=validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:entrada.primeira,fim:entrada.primeira,fuso:entrada.fuso});
  if(!q.ok||q.pedido.tipo!=='consultar') return {estado:'invalido'};
  const h=entrada.habito;
  if(h.tipo==='corrida'&&h.dias?.length) return {estado:'nao_suportado'};
  const dados:Dados={titulo:titulo(h.titulo),tipo:h.tipo,meta:h.meta,
    unidade:h.tipo==='frequencia'?null:h.unidade.trim(),
    periodo:h.tipo==='frequencia'?h.periodo:h.tipo==='corrida'?'week':null,
    inicial:h.tipo==='medida'?h.inicial:h.tipo==='contador'?h.inicial??null:null,
    primeira:entrada.primeira,fuso:q.pedido.fuso};
  return {estado:'revisar',dados};
}

/** Resumo de janela completa de registros atuais, sem misturar medidas com
 * contagens. Não calcula streak, sucesso clínico nem meta proporcional.
 * Contador acumulado exige todas as datas desde o início; janela incompleta
 * nunca é apresentada como total. A composição deve atestar completude. */
export function resumirHabitoH2(entrada:unknown,periodo:unknown,registros:unknown) {
  const r=revisarHabitoH2(entrada);
  const q=validarPedidoPrimeiraFatia(periodo);
  const invalido={estado:'invalido'} as const;
  if(r.estado!=='revisar'||!q.ok||q.pedido.tipo!=='consultar'||q.pedido.fuso!==r.dados.fuso||
    !dia(q.pedido.inicio)||!dia(q.pedido.fim)||!objeto(registros)||!chaves(registros,['estado','itens'])||
    registros.estado!=='completo'||!Array.isArray(registros.itens)||registros.itens.length>31) return invalido;
  const h=r.dados,{inicio,fim}=q.pedido;
  if(h.tipo==='contador'&&inicio>h.primeira) return {estado:'incompleto'} as const;
  const vistos=new Set<string>(), itens:Registro[]=[];
  for(const v of registros.itens){
    if(!objeto(v)||!chaves(v,['dia','revisao','valor'])||!dia(v.dia)||v.dia<inicio||v.dia>fim||v.dia<h.primeira||
      vistos.has(v.dia)||typeof v.revisao!=='number'||!Number.isSafeInteger(v.revisao)||v.revisao<1||
      (v.valor!==null&&!numero(v.valor))) return invalido;
    if(v.valor!==null&&h.tipo!=='medida'&&(v.valor<0||
      (h.tipo==='frequencia'&&(!Number.isInteger(v.valor)||v.valor>9999))||
      (h.tipo==='corrida'&&h.unidade==='dias'&&v.valor!==0&&v.valor!==1))) return invalido;
    vistos.add(v.dia);itens.push({dia:v.dia,revisao:v.revisao,valor:v.valor});
  }
  const presentes=itens.filter((v):v is Registro&{valor:number}=>v.valor!==null).sort((a,b)=>a.dia.localeCompare(b.dia));
  if(h.tipo==='medida'){
    const ultima=presentes[presentes.length-1];
    return {estado:'resumido',tipo:'medida',diasRegistrados:presentes.length,valor:ultima?.valor??null,
      dia:ultima?.dia??null,meta:h.meta,unidade:h.unidade} as const;
  }
  const centavos=presentes.reduce((a,v)=>a+Math.round(v.valor*100),h.tipo==='contador'?Math.round((h.inicial??0)*100):0);
  return {estado:'resumido',tipo:h.tipo,diasRegistrados:presentes.length,valor:centavos/100,meta:h.meta,
    unidade:h.unidade,periodo:h.periodo} as const;
}
