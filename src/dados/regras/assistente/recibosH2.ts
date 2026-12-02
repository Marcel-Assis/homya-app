// Contrato candidato de leitura histórica. Recibo não é autorização para escrever.
type Cursor = Readonly<{criadoEm:string;operacaoId:string}>;
export type ConsultaRecibosH2 = Readonly<{versao:1;limite:number;cursor:Cursor|null}>;
type Tipo = 'criar'|'concluir'|'reabrir'|'reagendar';
type Recibo = Cursor & {tipo:Tipo} & (
  | {estado:'confirmado';revisao:number}
  | {estado:'recusado'|'conflito'}
);
type Pagina = {estado:'completo'|'mais';recibos:Recibo[];proximo:Cursor|null};
type Resultado = Pagina | {estado:'invalido'|'acesso_negado'|'indisponivel'};
export interface PortaRecibosH2 {
  consultar(pedido:ConsultaRecibosH2):Promise<{estado:'recebido';resposta:unknown}|{estado:'acesso_negado'}>;
}

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function objeto(v:unknown):v is Record<string,unknown> {
  return typeof v==='object' && v!==null && !Array.isArray(v);
}
function chaves(v:Record<string,unknown>,ks:string[]) {
  return Object.keys(v).length===ks.length && ks.every(k=>Object.prototype.hasOwnProperty.call(v,k));
}
function instante(v:unknown):v is string {
  if(typeof v!=='string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$/.test(v) || v.startsWith('0000')) return false;
  const ms=v.slice(0,23)+'Z',d=new Date(ms);
  return Number.isFinite(d.getTime()) && d.toISOString()===ms;
}
function cursor(v:unknown):Cursor|null {
  if(!objeto(v)||!chaves(v,['criadoEm','operacaoId'])||!instante(v.criadoEm)||typeof v.operacaoId!=='string'||!UUID.test(v.operacaoId)) return null;
  return {criadoEm:v.criadoEm,operacaoId:v.operacaoId};
}
function validarConsulta(v:unknown):ConsultaRecibosH2|null {
  if(!objeto(v)||!chaves(v,['versao','limite','cursor'])||v.versao!==1||
      typeof v.limite!=='number'||!Number.isInteger(v.limite)||v.limite<1||v.limite>50) return null;
  const c=v.cursor===null?null:cursor(v.cursor);
  if(v.cursor!==null&&!c)return null;
  return {versao:1,limite:v.limite,cursor:c};
}
function recibo(v:unknown):Recibo|null {
  if(!objeto(v))return null;
  const c=cursor({criadoEm:v.criadoEm,operacaoId:v.operacaoId});
  const {tipo,estado,revisao}=v;
  if(!c||(tipo!=='criar'&&tipo!=='concluir'&&tipo!=='reabrir'&&tipo!=='reagendar'))return null;
  const ks=['criadoEm','operacaoId','tipo','estado'];
  if(estado==='confirmado'&&chaves(v,[...ks,'revisao'])&&typeof revisao==='number'&&Number.isSafeInteger(revisao)&&
      (tipo==='criar'?revisao===0:revisao>0)) return {...c,tipo,estado,revisao};
  if((estado==='recusado'||estado==='conflito')&&chaves(v,ks))return {...c,tipo,estado};
  return null;
}
function anterior(a:Cursor,b:Cursor) {
  return a.criadoEm<b.criadoEm || (a.criadoEm===b.criadoEm && a.operacaoId<b.operacaoId);
}
function validarPagina(p:ConsultaRecibosH2,v:unknown):Resultado {
  const falha={estado:'indisponivel'} as const;
  if(!objeto(v)||!chaves(v,['versao','estado','recibos'])||v.versao!==1||
    (v.estado!=='completo'&&v.estado!=='mais')||!Array.isArray(v.recibos)||v.recibos.length>p.limite||
    (v.estado==='mais'&&v.recibos.length!==p.limite))return falha;
  const recibos:Recibo[]=[],ids=new Set<string>();let ultimo=p.cursor;
  for(const bruto of v.recibos) {
    const r=recibo(bruto);
    if(!r||ids.has(r.operacaoId)||(ultimo&&!anterior(r,ultimo)))return falha;
    recibos.push(r);ids.add(r.operacaoId);ultimo=r;
  }
  return {estado:v.estado,recibos,proximo:v.estado==='mais'&&ultimo?{criadoEm:ultimo.criadoEm,operacaoId:ultimo.operacaoId}:null};
}

/** Somente leitura. Nunca limpa diário, reconstrói envelope ou repete operação.
 * Ausência na página não significa que a escrita não ocorreu.
 */
export function criarConsultaRecibosH2(porta:PortaRecibosH2) {
  return async (entrada:unknown):Promise<Resultado>=>{
    const p=validarConsulta(entrada);
    if(!p)return {estado:'invalido'};
    try {
      const r=await porta.consultar(p);
      if(r.estado==='acesso_negado')return {estado:'acesso_negado'};
      return validarPagina(p,r.resposta);
    } catch {return {estado:'indisponivel'};}
  };
}
