import { validarPedidoPrimeiraFatia } from './primeiraFatia';
import { revisarDetalhesTarefaH2 } from './detalhesTarefaH2';

type Base={ref:string;titulo:string;dia:string;hora:string|null;revisao:number};
type Detalhes={duracaoMin:number|null;prioridade:'baixa'|'normal'|'alta'|null;avisoMin:number|null};
export type ItemOrganizacaoH2=Base&(
  |{tipo:'compromisso';fim:string|null}
  |({tipo:'tarefa';estado:'aberta'|'concluida';prazo:string|null;passosTotal:number;passosFeitos:number}&Detalhes)
  |({tipo:'ocorrencia';estado:'prevista'|'reagendada'|'concluida'|'pulada';origem:string}&Detalhes)
);
type Resultado={estado:'indisponivel'|'limite'}|{estado:'completo';itens:ItemOrganizacaoH2[]};
function objeto(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function chaves(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
function inteiro(v:unknown,min:number,max:number):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;}
function dia(v:unknown):v is string{
  return typeof v==='string'&&v>='1001-01-01'&&v<='9998-12-31'&&validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;
}
function hora(v:unknown):v is string|null{return v===null||typeof v==='string'&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);}
function item(v:unknown,ini:string,fim:string):ItemOrganizacaoH2|null {
  if(!objeto(v)||typeof v.ref!=='string'||!/^v[1-9][0-9]{0,8}$/.test(v.ref)||!dia(v.dia)||v.dia<ini||v.dia>fim||!hora(v.hora)||!inteiro(v.revisao,0,Number.MAX_SAFE_INTEGER)) return null;
  const nome=validarPedidoPrimeiraFatia({versao:1,tipo:'criar',operacaoId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',titulo:v.titulo,dia:v.dia,hora:v.hora});
  if(!nome.ok||nome.pedido.tipo!=='criar')return null;
  const base={ref:v.ref,titulo:nome.pedido.titulo,dia:v.dia,hora:v.hora,revisao:v.revisao};
  const ks=['ref','titulo','dia','hora','revisao','tipo'];
  if(v.tipo==='compromisso'){
    if(!chaves(v,[...ks,'fim'])||!hora(v.fim)||(v.fim!==null&&(v.hora===null||v.fim<=v.hora)))return null;
    return {...base,tipo:'compromisso',fim:v.fim};
  }
  const det=revisarDetalhesTarefaH2({titulo:v.titulo,duracaoMin:v.duracaoMin,prioridade:v.prioridade,avisoMin:v.avisoMin,prazo:v.tipo==='tarefa'?v.prazo:null});
  if(det.estado!=='revisar')return null;
  const {duracaoMin,prioridade,avisoMin,prazo}=det.dados;
  const extras={duracaoMin,prioridade,avisoMin};
  const dk=['duracaoMin','prioridade','avisoMin','estado'];
  if(v.tipo==='tarefa'){
    if(!chaves(v,[...ks,...dk,'prazo','passosTotal','passosFeitos'])||(v.estado!=='aberta'&&v.estado!=='concluida')||
      !inteiro(v.passosTotal,0,100)||!inteiro(v.passosFeitos,0,v.passosTotal))return null;
    return {...base,...extras,tipo:'tarefa',estado:v.estado,prazo,passosTotal:v.passosTotal,passosFeitos:v.passosFeitos};
  }
  if(v.tipo==='ocorrencia'){
    if(!chaves(v,[...ks,...dk,'origem'])||!dia(v.origem)||
      (v.estado!=='prevista'&&v.estado!=='reagendada'&&v.estado!=='concluida'&&v.estado!=='pulada')||
      (v.estado==='prevista'&&v.origem!==v.dia)||(v.estado==='reagendada'&&v.origem===v.dia)||(v.revisao===0&&v.estado!=='prevista'))return null;
    return {...base,...extras,tipo:'ocorrencia',estado:v.estado,origem:v.origem};
  }
  return null;
}

/** Fronteira somente de apresentação. Refs vN nunca são aceitas para mutação. */
export function validarOrganizacaoH2(periodo:unknown,entrada:unknown):Resultado {
  const falha={estado:'indisponivel'} as const;
  const q=validarPedidoPrimeiraFatia(periodo);
  if(!q.ok||q.pedido.tipo!=='consultar'||!dia(q.pedido.inicio)||!dia(q.pedido.fim)||
    !objeto(entrada)||!chaves(entrada,['versao','inicio','fim','fuso','estado','itens'])||entrada.versao!==1||
    entrada.inicio!==q.pedido.inicio||entrada.fim!==q.pedido.fim||entrada.fuso!==q.pedido.fuso||
    !Array.isArray(entrada.itens)||entrada.itens.length>200)return falha;
  if(entrada.estado==='limite')return entrada.itens.length===0?{estado:'limite'}:falha;
  if(entrada.estado!=='completo')return falha;
  const itens:ItemOrganizacaoH2[]=[];
  for(const v of entrada.itens){
    const i=item(v,q.pedido.inicio,q.pedido.fim);
    if(!i||i.ref!=='v'+(itens.length+1))return falha;
    itens.push(i);
  }
  return {estado:'completo',itens};
}

/** Carga planejada por dia. Duração desconhecida não vira zero, nem se
 * afirma tempo livre pela simples soma (compromissos podem colidir). */
export function resumirCargaOrganizacaoH2(periodo:unknown,entrada:unknown) {
  const r=validarOrganizacaoH2(periodo,entrada);
  if(r.estado!=='completo')return r;
  const dias=new Map<string,{dia:string;minutosConhecidos:number;semEstimativa:number;pendentes:number;compromissos:number}>();
  for(const i of r.itens){
    const d=dias.get(i.dia)??{dia:i.dia,minutosConhecidos:0,semEstimativa:0,pendentes:0,compromissos:0};
    if(i.tipo==='compromisso'){
      d.compromissos++;
      if(i.hora===null||i.fim===null)d.semEstimativa++;
      else{
        const minutos=(h:string)=>Number(h.slice(0,2))*60+Number(h.slice(3));
        d.minutosConhecidos+=minutos(i.fim)-minutos(i.hora);
      }
    }else if(i.estado!=='concluida'&&i.estado!=='pulada'){
      d.pendentes++;
      if(i.duracaoMin===null)d.semEstimativa++;
      else d.minutosConhecidos+=i.duracaoMin;
    }
    dias.set(i.dia,d);
  }
  return {estado:'resumido',dias:[...dias.values()].sort((a,b)=>a.dia.localeCompare(b.dia))} as const;
}
