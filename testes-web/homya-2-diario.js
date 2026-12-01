// Teste em Chromium real; nenhum dado, token ou destino remoto.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const ts = require('typescript');
const { chromium } = require('playwright');

const files = new Map([
  ['/diarioH2.js','src/dados/homya2/diarioH2.ts'],
  ['/regras/assistente/primeiraFatia','src/dados/regras/assistente/primeiraFatia.ts'],
]);
const server = http.createServer((req,res)=>{
  if(req.url === '/') {res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>H2 teste isolado</title>');return;}
  const src=files.get(req.url);
  if(!src){res.writeHead(404);res.end();return;}
  const out=ts.transpileModule(fs.readFileSync(path.resolve(src),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  // A importação relativa ../regras resolve para /regras; não precisa de bundler.
  res.setHeader('Content-Type','text/javascript');res.end(out);
});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext();
    await ctx.route('**/*',route=>route.request().url().startsWith(url+'/')?route.continue():route.abort());
    const a=await ctx.newPage(),b=await ctx.newPage();
    await Promise.all([a.goto(url),b.goto(url)]);
    const u='11111111-1111-4111-8111-111111111111';
    const v='22222222-2222-4222-8222-222222222222';
    const op='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const op2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const attempt={pedido:{versao:1,tipo:'criar',operacaoId:op,titulo:'Fixture confidencial',dia:'2026-12-01',hora:null},recorte:null};
    const setup=async page=>page.evaluate(async ({u,v})=>{
      const {criarDiarioWebH2}=await import('/diarioH2.js');
      window.h2=criarDiarioWebH2('h2',u);
      window.localH2=criarDiarioWebH2('local',u);
      window.outroH2=criarDiarioWebH2('h2',v);
    },{u,v});
    await Promise.all([setup(a),setup(b)]);
    assert.equal(await a.evaluate(()=>window.h2.ler()),null);
    const reserved=await Promise.all([a.evaluate(t=>window.h2.reservar(t),attempt),b.evaluate(t=>window.h2.reservar(t),{...attempt,pedido:{...attempt.pedido,operacaoId:op2}})]);
    assert.equal(reserved.filter(Boolean).length,1,'uma única reserva entre abas');
    const winner=reserved[0]?attempt:{...attempt,pedido:{...attempt.pedido,operacaoId:op2}};
    await a.reload();await setup(a);
    assert.deepEqual(await a.evaluate(()=>window.h2.ler()),winner);
    assert.equal(await a.evaluate(()=>window.localH2.ler()),null);
    assert.equal(await a.evaluate(()=>window.outroH2.ler()),null);
    const raw=await a.evaluate(async scope=>{
      const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('homya-2-diario-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=reject;});
      const get=store=>new Promise((resolve,reject)=>{const tx=db.transaction(store,'readonly');const r=tx.objectStore(store).get(scope);r.onsuccess=()=>resolve(r.result);r.onerror=reject;});
      const reg=await get('pendentes'),key=await get('chaves');
      db.close();
      return {keys:Object.keys(reg).sort(),extractable:key.extractable,ciphertext:new TextDecoder().decode(reg.cifrado),nonce:reg.iv.length};
    },'v1:h2:'+u);
    assert.deepEqual(raw.keys,['cifrado','iv','operacaoId']);
    assert.equal(raw.extractable,false);
    assert.equal(raw.nonce,12);
    assert.equal(raw.ciphertext.includes('Fixture confidencial'),false);
    const other=reserved[0]?op2:op;
    assert.equal(await a.evaluate(id=>window.h2.finalizar(id),other),false);
    assert.equal(await a.evaluate(id=>window.h2.finalizar(id),winner.pedido.operacaoId),true);
    assert.equal(await b.evaluate(()=>window.h2.ler()),null);
    await a.evaluate(t=>window.h2.reservar(t),attempt);
    await a.evaluate(async scope=>{
      const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('homya-2-diario-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=reject;});
      await new Promise((resolve,reject)=>{const tx=db.transaction('pendentes','readwrite');const s=tx.objectStore('pendentes');const r=s.get(scope);
        r.onsuccess=()=>{const rec=r.result;const bytes=new Uint8Array(rec.cifrado);bytes[0]^=1;s.put(rec,scope);};tx.oncomplete=resolve;tx.onerror=reject;});
      db.close();
    },'v1:h2:'+u);
    await assert.rejects(()=>a.evaluate(()=>window.h2.ler()),'adulteração precisa falhar');
    await ctx.close();
    console.log('H2 diário Chromium: reserva concorrente, recarga, segregação, chave não exportável, CAS e adulteração aprovados');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>server.close());
