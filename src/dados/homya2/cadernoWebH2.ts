type Registro={revisao:number;iv:Uint8Array<ArrayBuffer>;cifrado:ArrayBuffer};
const banco='homya-2-memoria-local-v1';
const bytes=(s:string)=>new TextEncoder().encode(s);
function abrir():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open(banco,1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('chaves');r.result.createObjectStore('cadernos');};
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Memória indisponível'));r.onblocked=()=>reject(Error('Memória bloqueada'));
  });
}
function tx<T>(db:IDBDatabase,loja:string,modo:IDBTransactionMode,fn:(s:IDBObjectStore,ret:(v:T)=>void)=>void):Promise<T>{
  return new Promise((resolve,reject)=>{
    const t=db.transaction(loja,modo);let valor:T;
    t.oncomplete=()=>resolve(valor);t.onabort=t.onerror=()=>reject(Error('Memória indisponível'));
    try{fn(t.objectStore(loja),v=>{valor=v;});}catch{t.abort();}
  });
}
function get<T>(db:IDBDatabase,loja:string,escopo:string):Promise<T|undefined>{
  return tx(db,loja,'readonly',(s,ret)=>{const r=s.get(escopo);r.onsuccess=()=>ret(r.result as T|undefined);});
}
/** Local por padrão. AES-GCM com chave não exportável; não é E2EE, não
 * protege contra XSS/perfil comprometido. Sem token, sync ou telemetria.
 * CAS de revisão impede sobrescrita por outra aba. Exclusão regrava somente
 * conteúdo restante; não promete remoção forense de disco/backups. */
export function criarCadernoWebH2<T extends {revisao:number}>(ambiente:'h2'|'local',titular:string,dominio:'memoria'|'compras'|'indicadores',validar:(v:unknown)=>T,vazio:()=>T){
  if(!['h2','local'].includes(ambiente)||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(titular))throw Error('Escopo inválido');
  if(!['memoria','compras','indicadores'].includes(dominio))throw Error('Escopo inválido');
  const escopo='v1:'+ambiente+':'+titular+(dominio==='memoria'?'':':'+dominio);
  const aad=(r:number)=>bytes(escopo+':'+r);
  async function ler(db:IDBDatabase){
    const r=await get<Registro>(db,'cadernos',escopo);
    if(!r)return vazio();
    const k=await get<CryptoKey>(db,'chaves',escopo);
    if(!k)throw Error('Chave indisponível');
    const claro=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv,additionalData:aad(r.revisao)},k,r.cifrado);
    const c=validar(JSON.parse(new TextDecoder().decode(claro)));
    if(c.revisao!==r.revisao)throw Error('Memória inválida');
    return c;
  }
  async function chave(db:IDBDatabase){
    const k=await get<CryptoKey>(db,'chaves',escopo);if(k)return k;
    const nova=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    return tx<CryptoKey>(db,'chaves','readwrite',(s,ret)=>{const r=s.get(escopo);r.onsuccess=()=>{if(r.result)ret(r.result as CryptoKey);else{s.add(nova,escopo);ret(nova);}};});
  }
  async function salvar(db:IDBDatabase,anterior:number,c:T){
    const k=await chave(db),iv=crypto.getRandomValues(new Uint8Array(12));
    const cifrado=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(c.revisao)},k,bytes(JSON.stringify(c)));
    return tx<boolean>(db,'cadernos','readwrite',(s,ret)=>{const r=s.get(escopo);r.onsuccess=()=>{
      const atual=r.result as Registro|undefined;if((atual?.revisao??0)!==anterior){ret(false);return;}
      s.put({revisao:c.revisao,iv,cifrado},escopo);ret(true);
    };});
  }
  return {
    async consultar(){const db=await abrir();try{return await ler(db);}finally{db.close();}},
    async alterar(esperada:number,transformar:(c:T)=>T){
      const db=await abrir();
      try{
        const c=await ler(db);if(c.revisao!==esperada)return {estado:'conflito'} as const;
        const n=validar(transformar(c));
        if(n.revisao===c.revisao)return {estado:'confirmado',caderno:c} as const;
        if(n.revisao!==c.revisao+1)throw Error('Revisão inválida');
        if(!await salvar(db,c.revisao,n))return {estado:'conflito'} as const;
        return {estado:'confirmado',caderno:n} as const;
      }finally{db.close();}
    },
  };
}
