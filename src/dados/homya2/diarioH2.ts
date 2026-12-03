import { validarPedidoPrimeiraFatia, type PedidoPrimeiraFatia } from '../regras/assistente/primeiraFatia';

type Comando = Exclude<PedidoPrimeiraFatia,{tipo:'consultar'}>;
export type TentativaH2 = Readonly<{pedido:Comando;recorte:string|null}>;
export interface DiarioH2 {
  ler():Promise<unknown>;
  reservar(t:TentativaH2):Promise<boolean>;
  finalizar(operacaoId:string):Promise<boolean>;
}
const UUID4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Validação em toda restauração; corrupção nunca equivale a diário vazio. */
export function validarTentativaH2(v:unknown):TentativaH2 {
  if (!v || typeof v!=='object' || !('pedido' in v) || !('recorte' in v) || Object.keys(v).length!==2) {
    throw new Error('Diário H2 inválido');
  }
  const p=validarPedidoPrimeiraFatia(v.pedido);
  if (!p.ok || p.pedido.tipo==='consultar') throw new Error('Diário H2 inválido');
  const recorte=v.recorte;
  if (p.pedido.tipo==='criar') {
    if (recorte!==null) throw new Error('Diário H2 inválido');
    return {pedido:p.pedido,recorte:null};
  }
  if (typeof recorte!=='string'||!UUID4.test(recorte)) throw new Error('Diário H2 inválido');
  return {pedido:p.pedido,recorte};
}

type Registro = {operacaoId:string;iv:Uint8Array<ArrayBuffer>;cifrado:ArrayBuffer};
const NOME='homya-2-diario-v1';
function abrir():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(NOME,1);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('chaves');
      req.result.createObjectStore('pendentes');
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(Error('Diário H2 indisponível'));
    req.onblocked=()=>reject(Error('Diário H2 bloqueado'));
  });
}
function transacao<T>(db:IDBDatabase,loja:string,modo:IDBTransactionMode,
  executar:(store:IDBObjectStore,retornar:(v:T)=>void)=>void):Promise<T> {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(loja,modo);
    let valor:T;
    tx.oncomplete=()=>resolve(valor);
    tx.onabort=()=>reject(Error('Diário H2 indisponível'));
    tx.onerror=()=>reject(Error('Diário H2 indisponível'));
    try { executar(tx.objectStore(loja),v=>{valor=v;}); }
    catch { tx.abort(); }
  });
}
async function comBanco<T>(acao:(db:IDBDatabase)=>Promise<T>):Promise<T> {
  const db=await abrir();
  try { return await acao(db); } finally { db.close(); }
}
function obter<T>(db:IDBDatabase,loja:string,escopo:string):Promise<T|undefined> {
  return transacao(db,loja,'readonly',(s,retornar)=>{
    const r=s.get(escopo);
    r.onsuccess=()=>retornar(r.result as T|undefined);
  });
}
async function chave(db:IDBDatabase,escopo:string):Promise<CryptoKey> {
  const existente=await obter<CryptoKey>(db,'chaves',escopo);
  if (existente) return existente;
  const nova=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return transacao(db,'chaves','readwrite',(s,retornar)=>{
    const r=s.get(escopo);
    r.onsuccess=()=>{
      if (r.result) retornar(r.result as CryptoKey);
      else {s.add(nova,escopo);retornar(nova);}
    };
  });
}
const bytes=(texto:string)=>new TextEncoder().encode(texto);

/**
 * Diário exclusivo web, por ambiente e titular. Uma reserva persistida ANTES
 * de rede, CAS em transação IndexedDB; AES-GCM com chave local não exportável.
 * Protege contra leitura casual do registro, não XSS, perfil de navegador
 * comprometido ou acesso ao dispositivo. Não armazena token nem histórico.
 * Falta de IndexedDB/WebCrypto, corrupção e quota bloqueiam escritas.
 */
export interface DiarioOperacoesH2<T> {
  ler():Promise<unknown>;
  reservar(t:T):Promise<boolean>;
  finalizar(operacaoId:string):Promise<boolean>;
}
export function criarDiarioWebOperacoesH2<T>(ambiente:'h2'|'local',titularId:string,dominio:'tarefas'|'ocorrencias'|'series'|'dominio-tarefas'|'dominio-compromissos'|'dominio-habitos'|'dominio-rotinas',
  validar:(v:unknown)=>T,identificar:(v:T)=>string):DiarioOperacoesH2<T> {
  if (!['h2','local'].includes(ambiente)||!['tarefas','ocorrencias','series','dominio-tarefas','dominio-compromissos','dominio-habitos','dominio-rotinas'].includes(dominio)||!UUID4.test(titularId)||typeof indexedDB==='undefined'||
      typeof crypto==='undefined'||!crypto.subtle) throw new Error('Diário H2 indisponível');
  const escopo='v1:'+ambiente+':'+titularId+(dominio==='tarefas'?'':':'+dominio);
  const aad=(id:string)=>bytes(escopo+':'+id);
  return {
    ler:()=>comBanco(async db=>{
      const reg=await obter<Registro>(db,'pendentes',escopo);
      if (reg===undefined) return null;
      if (!UUID4.test(reg.operacaoId)) throw new Error('Diário H2 inválido');
      const k=await obter<CryptoKey>(db,'chaves',escopo);
      if (!k) throw new Error('Chave H2 indisponível');
      const claro=await crypto.subtle.decrypt({name:'AES-GCM',iv:reg.iv,additionalData:aad(reg.operacaoId)},k,reg.cifrado);
      const t=validar(JSON.parse(new TextDecoder().decode(claro)));
      if (identificar(t)!==reg.operacaoId) throw new Error('Diário H2 inválido');
      return t;
    }),
    reservar:t=>comBanco(async db=>{
      const validado=validar(t);
      const id=identificar(validado);
      if (!UUID4.test(id)) throw new Error('Diário H2 inválido');
      const k=await chave(db,escopo);
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const cifrado=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(id)},k,bytes(JSON.stringify(validado)));
      return transacao(db,'pendentes','readwrite',(s,retornar)=>{
        const r=s.get(escopo);
        r.onsuccess=()=>{
          if (r.result!==undefined) {retornar(false);return;}
          s.add({operacaoId:id,iv,cifrado},escopo);retornar(true);
        };
      });
    }),
    finalizar:id=>comBanco(db=>transacao(db,'pendentes','readwrite',(s,retornar)=>{
      const r=s.get(escopo);
      r.onsuccess=()=>{
        const reg=r.result as Registro|undefined;
        if (reg===undefined) {retornar(true);return;}
        if (reg.operacaoId!==id) {retornar(false);return;}
        s.delete(escopo);retornar(true);
      };
    })),
  };
}

/** Mantém a chave e o formato do diário avulso anterior. */
export function criarDiarioWebH2(ambiente:'h2'|'local',titularId:string):DiarioH2 {
  return criarDiarioWebOperacoesH2(ambiente,titularId,'tarefas',validarTentativaH2,t=>t.pedido.operacaoId);
}
