import { validarPedidoPrimeiraFatia } from './primeiraFatia';

type Prioridade = 'baixa'|'normal'|'alta';
type Detalhes = {titulo:string;duracaoMin:number|null;prioridade:Prioridade|null;prazo:string|null;avisoMin:number|null};
type Resultado = {estado:'invalido'}|{estado:'revisar';dados:Detalhes};
function objeto(v:unknown):v is Record<string,unknown> {
  return typeof v==='object'&&v!==null&&!Array.isArray(v);
}
function inteiro(v:unknown,min:number,max:number):v is number|null {
  return v===null||typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
}
/** Campos explícitos, sem defaults inventados. Revisão não autoriza escrita. */
export function revisarDetalhesTarefaH2(v:unknown):Resultado {
  const invalido={estado:'invalido'} as const;
  if(!objeto(v)||Object.keys(v).length!==5||!['titulo','duracaoMin','prioridade','prazo','avisoMin'].every(k=>Object.prototype.hasOwnProperty.call(v,k))) return invalido;
  const {titulo,duracaoMin,prioridade,prazo,avisoMin}=v;
  if(!inteiro(duracaoMin,1,1440)||!inteiro(avisoMin,0,10080)||
    (prioridade!==null&&prioridade!=='baixa'&&prioridade!=='normal'&&prioridade!=='alta')) return invalido;
  const dia=prazo===null?'2000-01-01':prazo;
  if(typeof dia!=='string'||dia<'1001-01-01'||dia>'9998-12-31') return invalido;
  const p=validarPedidoPrimeiraFatia({versao:1,tipo:'criar',operacaoId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',titulo,dia,hora:null});
  if(!p.ok||p.pedido.tipo!=='criar') return invalido;
  return {estado:'revisar',dados:{titulo:p.pedido.titulo,duracaoMin,prioridade,prazo:prazo===null?null:dia,avisoMin}};
}
