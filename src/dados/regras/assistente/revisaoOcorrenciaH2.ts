import { validarPedidoPrimeiraFatia } from './primeiraFatia';

type Item = {ref:string;origem:string;dia:string;estado:'prevista'|'reagendada'|'concluida'|'pulada';revisao:number;desfazivel:boolean};
type Resultado = {estado:'invalido'|'recorte_incompleto'|'alvo_obsoleto'|'recusado'}|
  {estado:'revisar';anterior:Item;acao:'concluir'|'pular'|'reagendar'|'reabrir'|'desfazer';destino:string|null};
function objeto(v:unknown):v is Record<string,unknown> {
  return typeof v==='object'&&v!==null&&!Array.isArray(v);
}
function chaves(v:Record<string,unknown>,ks:string[]) {
  return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));
}
function dia(v:unknown):v is string {
  return typeof v==='string'&&v>='1001-01-01'&&v<='9998-12-31'&&validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;
}
function ref(v:unknown):v is string {return typeof v==='string'&&/^o[1-9][0-9]{0,8}$/.test(v);}
function revisao(v:unknown):v is number {return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;}
function item(v:unknown,inicio:string,fim:string):Item|null {
  if(!objeto(v)||!chaves(v,['ref','origem','dia','estado','revisao','desfazivel'])) return null;
  const {ref:r,origem,dia:d,estado,revisao:n,desfazivel}=v;
  if(!ref(r)||!dia(origem)||!dia(d)||d<inicio||d>fim||!revisao(n)||typeof desfazivel!=='boolean'||
    (estado!=='prevista'&&estado!=='reagendada'&&estado!=='concluida'&&estado!=='pulada')) return null;
  if((estado==='prevista'&&d!==origem)||(estado==='reagendada'&&d===origem)||
    (n===0&&(estado!=='prevista'||desfazivel))) return null;
  return {ref:r,origem,dia:d,estado,revisao:n,desfazivel};
}

/** Revisão de ocorrência visível em projeção de confiança, não autorização.
 * A composição fornece o recorte; o servidor precisa resolver ref, titular,
 * sessão, operação original e revisão dentro da transação. Nunca recebe IDs
 * reais, aprovação ou estado anterior da IA. Sem escrita.
 */
export function revisarOcorrenciaH2(entrada:unknown,periodo:unknown,resposta:unknown):Resultado {
  const invalido={estado:'invalido'} as const;
  const incompleto={estado:'recorte_incompleto'} as const;
  const q=validarPedidoPrimeiraFatia(periodo);
  if(!q.ok||q.pedido.tipo!=='consultar'||!dia(q.pedido.inicio)||!dia(q.pedido.fim)||!objeto(entrada)) return invalido;
  const {acao,ref:r,revisao:n}=entrada;
  if(entrada.versao!==1||!ref(r)||!revisao(n)||n===Number.MAX_SAFE_INTEGER||
    (acao!=='concluir'&&acao!=='pular'&&acao!=='reagendar'&&acao!=='reabrir'&&acao!=='desfazer')) return invalido;
  const ks=['versao','acao','ref','revisao'];
  if(!chaves(entrada,acao==='reagendar'?[...ks,'destino']:ks)) return invalido;
  const {inicio,fim,fuso}=q.pedido;
  const destino=acao==='reagendar'?entrada.destino:null;
  if(acao==='reagendar'&&(!dia(destino)||destino<inicio||destino>fim)) return invalido;
  if(!objeto(resposta)||!chaves(resposta,['versao','inicio','fim','fuso','estado','itens'])||
    resposta.versao!==1||resposta.inicio!==inicio||resposta.fim!==fim||resposta.fuso!==fuso||
    resposta.estado!=='completo'||!Array.isArray(resposta.itens)||resposta.itens.length>200) return incompleto;
  const mapa=new Map<string,Item>();
  for(const bruto of resposta.itens){
    const i=item(bruto,inicio,fim);
    if(!i||mapa.has(i.ref)) return incompleto;
    mapa.set(i.ref,i);
  }
  const atual=mapa.get(r);
  if(!atual||atual.revisao!==n) return {estado:'alvo_obsoleto'};
  const aberta=atual.estado==='prevista'||atual.estado==='reagendada';
  if(acao==='desfazer'?!atual.desfazivel:acao==='reabrir'?aberta:!aberta||(acao==='reagendar'&&destino===atual.dia)) return {estado:'recusado'};
  return {estado:'revisar',anterior:atual,acao,destino:typeof destino==='string'?destino:null};
}
