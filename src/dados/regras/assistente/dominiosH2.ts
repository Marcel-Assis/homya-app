import { revisarDetalhesTarefaH2 } from './detalhesTarefaH2';
import { REGRAS_DOMINIOS_H2 } from './regrasDominiosH2';
import { validarPedidoPrimeiraFatia } from './primeiraFatia';
export type DominioH2='tarefas'|'compromissos'|'habitos'|'rotinas';
type Campo=string|number|boolean|null;
type Campos=Readonly<Record<string,Campo>>;
export type ComandoDominioH2=Readonly<{dominio:DominioH2;acao:string;recorte:string|null;ref:string|null;revisao:number|null;dados:Campos}>;
export type TentativaDominioH2=Readonly<{operacaoId:string;comando:ComandoDominioH2}>;
const raizes={tarefas:'tarefa',compromissos:'compromisso',habitos:'habito',rotinas:'rotina'} as const;
export function dominioValidoH2(v:unknown):v is DominioH2{return typeof v==='string'&&Object.prototype.hasOwnProperty.call(raizes,v);}
export function uuidDominioH2(v:unknown):v is string{return typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);}
function obj(v:unknown):v is Record<string,unknown>{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function keys(v:Record<string,unknown>,ks:string[]){return Object.keys(v).length===ks.length&&ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));}
function ref(v:unknown):v is string{return typeof v==='string'&&/^e[1-9][0-9]{0,8}$/.test(v);}
function rev(v:unknown):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;}
function campo(v:unknown,t:string):v is Campo{
  if(t.endsWith('?'))return v===null||campo(v,t.slice(0,-1));
  if(t==='ref')return ref(v);
  if(t==='bool')return typeof v==='boolean';
  if(t==='int')return typeof v==='number'&&Number.isSafeInteger(v)&&Math.abs(v)<1000000000;
  if(t==='num')return typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<100000000&&Math.round(v*100)/100===v;
  if(t==='date')return typeof v==='string'&&v>='1001-01-01'&&v<='9998-12-31'&&validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:v,fim:v,fuso:'UTC'}).ok;
  if(t==='time')return typeof v==='string'&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
  return t==='text'&&typeof v==='string'&&v.length>0&&v.length<=120;
}
function dadosValidos(v:unknown,campos:Readonly<Record<string,string>>):Campos|null{
  if(!obj(v)||!keys(v,Object.keys(campos)))return null;
  const resultado:Record<string,Campo>={};
  for(const [k,t] of Object.entries(campos)){
    const valor=v[k];
    if(!campo(valor,t))return null;
    resultado[k]=valor;
  }
  return Object.freeze(resultado);
}
function invariantes(dominio:DominioH2,acao:string,d:Campos){
  const titulo=d.titulo;
  if('titulo' in d&&(typeof titulo!=='string'||titulo!==titulo.trim().replace(/\s+/g,' ')||!titulo.length||titulo.length>((dominio==='habitos'||dominio==='rotinas')?60:120)))return false;
  if(dominio==='tarefas'&&acao==='detalhes')return revisarDetalhesTarefaH2(d).estado==='revisar';
  if(dominio==='compromissos')return typeof d.hora==='string'&&typeof d.fim==='string'&&d.hora<d.fim&&
    validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:d.dia,fim:d.dia,fuso:d.fuso}).ok;
  if(dominio==='habitos'&&acao==='criar'){
    const {tipo,meta,unidade,periodo,inicial}=d;
    if(typeof meta!=='number'||!validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',inicio:d.primeira,fim:d.primeira,fuso:d.fuso}).ok)return false;
    if(unidade!==null&&(typeof unidade!=='string'||!unidade.length||unidade.length>20||unidade!==unidade.trim()))return false;
    if(tipo==='frequencia')return Number.isInteger(meta)&&meta>=1&&meta<=9999&&['day','week','month'].includes(String(periodo))&&unidade===null&&inicial===null;
    if(tipo==='contador')return meta>0&&unidade!==null&&periodo===null&&(inicial===null||typeof inicial==='number'&&inicial>=0);
    if(tipo==='medida')return unidade!==null&&periodo===null&&typeof inicial==='number';
    if(tipo==='corrida')return periodo==='week'&&inicial===null&&(unidade==='km'?meta>0&&meta<=300:unidade==='dias'&&Number.isInteger(meta)&&meta>=1&&meta<=7);
    return false;
  }
  return true;
}
/** Estrutura e invariantes locais antes do diário; o servidor revalida tudo. */
export function validarComandoDominioH2(v:unknown):ComandoDominioH2{
  if(!obj(v)||!keys(v,['dominio','acao','recorte','ref','revisao','dados'])||!dominioValidoH2(v.dominio)||typeof v.acao!=='string')throw Error('Comando H2 inválido');
  const chave=v.dominio+':'+v.acao;
  if(!Object.prototype.hasOwnProperty.call(REGRAS_DOMINIOS_H2,chave))throw Error('Comando H2 inválido');
  const regra=REGRAS_DOMINIOS_H2[chave as keyof typeof REGRAS_DOMINIOS_H2];
  const dados=dadosValidos(v.dados,regra.campos);
  if(!dados||!invariantes(v.dominio,v.acao,dados)||(regra.criacao?(v.recorte!==null||v.ref!==null||v.revisao!==null):(!uuidDominioH2(v.recorte)||!ref(v.ref)||!rev(v.revisao)||v.revisao>=Number.MAX_SAFE_INTEGER)))throw Error('Comando H2 inválido');
  return Object.freeze({dominio:v.dominio,acao:v.acao,recorte:typeof v.recorte==='string'?v.recorte:null,ref:typeof v.ref==='string'?v.ref:null,revisao:typeof v.revisao==='number'?v.revisao:null,dados});
}
export function validarTentativaDominioH2(v:unknown):TentativaDominioH2{
  if(!obj(v)||!keys(v,['operacaoId','comando'])||!uuidDominioH2(v.operacaoId))throw Error('Diário H2 inválido');
  return Object.freeze({operacaoId:v.operacaoId,comando:validarComandoDominioH2(v.comando)});
}
const camposLeitura={
 tarefa:{titulo:'text',dia:'date',hora:'time?',estado:'text',duracaoMin:'int?',prioridade:'text?',prazo:'date?',avisoMin:'int?'},
 passo:{titulo:'text',posicao:'int',concluido:'bool'},
 compromisso:{titulo:'text',dia:'date',hora:'time?',fim:'time?',fuso:'text'},
 habito:{titulo:'text',tipo:'text',meta:'num',unidade:'text?',periodo:'text?',inicial:'num?',primeira:'date',fuso:'text',estado:'text'},
 rotina:{titulo:'text',estado:'text'},atividade:{titulo:'text',posicao:'int',arquivada:'bool'},serie:{titulo:'text',primeira:'date',fuso:'text'}
} as const;
type Tipo=keyof typeof camposLeitura;
export type ItemDominioH2=Readonly<{ref:string;tipo:Tipo;pai:string|null;revisao:number;dados:Campos}>;
export type RecorteDominioH2={estado:'indisponivel'|'limite'}|{estado:'completo';recorte:string|null;itens:readonly ItemDominioH2[]};
const permitidos:Record<DominioH2,readonly Tipo[]>={tarefas:['tarefa','passo'],compromissos:['compromisso'],habitos:['habito'],rotinas:['rotina','atividade','serie']};
export function validarRecorteDominioH2(dominio:DominioH2,periodo:unknown,v:unknown):RecorteDominioH2{
  const falha={estado:'indisponivel'} as const;
  const q=validarPedidoPrimeiraFatia(periodo);
  if(!q.ok||q.pedido.tipo!=='consultar'||!obj(v)||!keys(v,['recorte','resposta'])||!obj(v.resposta))return falha;
  const r=v.resposta;
  if(!keys(r,['versao','dominio','inicio','fim','fuso','estado','itens'])||r.versao!==1||r.dominio!==dominio||r.inicio!==q.pedido.inicio||r.fim!==q.pedido.fim||r.fuso!==q.pedido.fuso||!Array.isArray(r.itens)||r.itens.length>200)return falha;
  if(r.estado==='limite')return v.recorte===null&&r.itens.length===0?{estado:'limite'}:falha;
  if(r.estado!=='completo'||(r.itens.length===0?v.recorte!==null:!uuidDominioH2(v.recorte)))return falha;
  const itens:ItemDominioH2[]=[];
  for(const i of r.itens){
    if(!obj(i)||!keys(i,['ref','tipo','pai','revisao','dados'])||i.ref!=='e'+(itens.length+1)||typeof i.tipo!=='string'||!permitidos[dominio].includes(i.tipo as Tipo)||!rev(i.revisao))return falha;
    const tipo=i.tipo as Tipo;
    const dados=dadosValidos(i.dados,camposLeitura[tipo]);
    if(!dados||((tipo==='passo'||tipo==='atividade')?!ref(i.pai):i.pai!==null))return falha;
    if((tipo==='tarefa'||tipo==='compromisso')&&(typeof dados.dia!=='string'||dados.dia<q.pedido.inicio||dados.dia>q.pedido.fim))return falha;
    itens.push(Object.freeze({ref:i.ref,tipo,pai:typeof i.pai==='string'?i.pai:null,revisao:i.revisao,dados}));
  }
  for(const i of itens){
    if(i.pai!==null&&!itens.some(p=>p.ref===i.pai&&p.tipo===raizes[dominio]&&p.revisao===i.revisao))return falha;
  }
  return {estado:'completo',recorte:typeof v.recorte==='string'?v.recorte:null,itens:Object.freeze(itens)};
}
/** Revisão de alvo, vínculo de filho e recorte; registro usa revisão do dia,
 * não a revisão de configuração do hábito. */
export function revisarComandoDominioH2(v:unknown,recorte:RecorteDominioH2|null):ComandoDominioH2{
  const c=validarComandoDominioH2(v);
  if(c.ref===null)return c;
  if(!recorte||recorte.estado!=='completo'||c.recorte!==recorte.recorte)throw Error('Recorte H2 obsoleto');
  const alvo=recorte.itens.find(i=>i.ref===c.ref&&i.tipo===raizes[c.dominio]);
  if(!alvo||(c.acao!=='registrar'&&alvo.revisao!==c.revisao))throw Error('Alvo H2 obsoleto');
  if(c.dominio==='tarefas'&&alvo.dados.estado!=='aberta')throw Error('Tarefa indisponível');
  if(c.dominio==='habitos'){
    if(c.acao==='pausar'&&alvo.dados.estado!=='ativo'||c.acao==='retomar'&&alvo.dados.estado!=='pausado'||alvo.dados.estado==='arquivado')throw Error('Hábito indisponível');
    if(c.acao==='registrar'){
      const valor=c.dados.valor,tipo=alvo.dados.tipo;
      if(alvo.dados.estado!=='ativo'||typeof c.dados.dia!=='string'||typeof alvo.dados.primeira!=='string'||c.dados.dia<alvo.dados.primeira||
        (valor!==null&&(typeof valor!=='number'||tipo!=='medida'&&valor<0||tipo==='frequencia'&&(!Number.isInteger(valor)||valor>9999)||tipo==='corrida'&&alvo.dados.unidade==='dias'&&valor!==0&&valor!==1)))throw Error('Registro inválido');
    }
  }
  if(typeof c.dados.filho==='string'){
    const tipo=c.dominio==='tarefas'?'passo':c.acao==='vincular'?'serie':'atividade';
    if(!recorte.itens.some(i=>i.ref===c.dados.filho&&i.tipo===tipo&&(tipo==='serie'?i.pai===null:i.pai===alvo.ref)))throw Error('Vínculo H2 inválido');
  }
  return c;
}
export function revisaoEsperadaDominioH2(c:ComandoDominioH2){return c.revisao===null?0:c.revisao+1;}
