import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const requisicao=(p,method='GET')=>new Request('https://homya.app'+p,{method});
const ambiente=()=>{const chamadas=[];return {chamadas,env:{SUPORTE_EMAIL:'suporte@example.invalid',HOMYA_ORIGEM:{async fetch(req){chamadas.push(req);return new Response(req.method==='HEAD'?null:'documento público',{headers:{'content-type':'text/html','set-cookie':'teste=1'}});}}}}};
test('página pública e links antigos mostram manutenção sem chamar aplicativo',async()=>{
  const {env,chamadas}=ambiente();
  for(const p of ['/','/entrar','/tarefas','/voce','/admin.html','/compras?casa=ficticia']){
    const r=await worker.fetch(requisicao(p),env),h=await r.text();
    assert.equal(r.status,200);assert.match(h,/Estamos evoluindo/);
    assert.match(h,/Seus dados serão preservados/);
    assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
    assert.doesNotMatch(h,/ficticia|<script|lab\.homya\.app/);
  }
  assert.equal(chamadas.length,0);
});
test('exclusão e portabilidade mantêm atendimento sem exigir login',async()=>{
  const {env,chamadas}=ambiente();
  for(const p of ['/excluir-conta','/excluir-conta.html']){
    const h=await (await worker.fetch(requisicao(p),env)).text();
    assert.match(h,/mailto:suporte@example.invalid/);assert.match(h,/Não envie sua senha/);assert.doesNotMatch(h,/href="\/voce"/);
  }
  assert.equal(chamadas.length,0);
});
test('apenas documentos e assets públicos permitidos são encaminhados, sem query/cookie',async()=>{
  const {env,chamadas}=ambiente();
  for(const p of ['/privacidade.html','/termos','/icons/logo.svg','/sw.js']){
    const req=new Request('https://homya.app'+p+'?token=ficticio',{headers:{cookie:'privado=1',authorization:'Bearer ficticio'}});
    const resp=await worker.fetch(req,env);
    assert.equal(resp.status,200);assert.equal(resp.headers.get('set-cookie'),null);
    const enviada=chamadas.at(-1);assert.equal(new URL(enviada.url).pathname,p);assert.equal(new URL(enviada.url).search,'');
    assert.equal(enviada.headers.get('cookie'),null);assert.equal(enviada.headers.get('authorization'),null);
  }
  for(const p of ['/_expo/static/main.js','/assets/privado','/icons/desconhecido.svg'])assert.equal((await worker.fetch(requisicao(p),env)).status,404);
  assert.equal(chamadas.length,4);
});
test('HEAD sem corpo; POST e configuração incompleta falham fechados',async()=>{
  const {env,chamadas}=ambiente();
  assert.equal(await (await worker.fetch(requisicao('/','HEAD'),env)).text(),'');
  assert.equal((await worker.fetch(requisicao('/','POST'),env)).status,405);
  assert.equal((await worker.fetch(requisicao('/'),{})).status,503);
  assert.equal((await worker.fetch(requisicao('/privacidade'),{})).status,503);
  assert.equal((await worker.fetch(requisicao('/'),{SUPORTE_EMAIL:'" onclick="x@example.com'})).status,503);
  assert.equal(chamadas.length,0);
});

const issuer='https://fixture.cloudflareaccess.com';
const aud='a'.repeat(64);
const email='pessoa@example.invalid';
const outro='outra@example.invalid';
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const pub={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture',alg:'RS256',use:'sig'};
const b64=x=>Buffer.from(x).toString('base64url');
async function jwt(patch={},header={}){
  const agora=Math.floor(Date.now()/1000);
  const p=b64(JSON.stringify({alg:'RS256',kid:'fixture',typ:'JWT',...header}))+'.'+b64(JSON.stringify({iss:issuer,aud:[aud],type:'app',sub:'fixture',email,iat:agora,nbf:agora,exp:agora+1800,...patch}));
  return p+'.'+b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(p)));
}
const habilitar=env=>({...env,H1_ACESSO_PRIVADO:'true',H1_ACCESS_ISSUER:issuer,H1_ACCESS_AUD:aud,H1_ACCESS_EMAILS:email+','+outro});
const req=(path,headers={})=>new Request('https://homya.app'+path,{headers});
test('botão mesmo domínio somente com configuração completa',async()=>{
  const {env,chamadas}=ambiente();
  for(const patch of [{},{H1_ACESSO_PRIVADO:'true'},{...habilitar(env),H1_ACCESS_EMAILS:''}]){
    const h=await (await worker.fetch(req('/'),{...env,...patch})).text();
    assert.doesNotMatch(h,/Acessar Homya/);
  }
  const h=await (await worker.fetch(req('/?destino=https://example.invalid'),habilitar(env))).text();
  assert.match(h,/href="\/acesso-homya">Acessar Homya/);
  assert.doesNotMatch(h,/app\.homya\.app|lab\.homya\.app|pessoa@example|<script/);
  assert.equal(chamadas.length,0);
});
test('Access: assinatura, audiência, issuer, identidade, tempo e cookie; nenhuma autorização por cabeçalho fora da entrada',async t=>{
  const {env,chamadas}=ambiente(),cfg=habilitar(env);
  t.mock.method(globalThis,'fetch',async url=>{assert.equal(url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[pub]});});
  const token=await jwt();
  const entrada=await worker.fetch(req('/acesso-homya',{'Cf-Access-Jwt-Assertion':token}),cfg);
  assert.equal(entrada.status,303);assert.equal(entrada.headers.get('location'),'/');
  const set=entrada.headers.get('set-cookie');assert.match(set,/^__Host-homya-h1=.*; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=/);
  const ck=set.split(';')[0];
  for(const path of ['/','/compras?casa=fixture','/_expo/static/main.js','/assets/teste']){
    const r=await worker.fetch(req(path,{cookie:ck+'; other=private',authorization:'Bearer teste'}),cfg);
    assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(r.headers.get('set-cookie'),null);
    const f=chamadas.at(-1);assert.equal(f.headers.get('cookie'),null);assert.equal(f.headers.get('authorization'),null);assert.equal(f.headers.get('cf-access-jwt-assertion'),null);
  }
  assert.equal(new URL(chamadas[1].url).search,'?casa=fixture');
  const n=chamadas.length;
  const agora=Math.floor(Date.now()/1000);
  const inval=[await jwt({aud:['outra']}),await jwt({iss:'https://outro.cloudflareaccess.com'}),await jwt({email:'invasor@example.invalid'}),await jwt({exp:agora-1}),await jwt({nbf:agora+100}),await jwt({exp:agora+7200}),await jwt({type:'org'}),await jwt({sub:''}),await jwt({}, {alg:'none'}),token.slice(0,-6)+'AAAAAA','qualquer'];
  for(const v of inval){
    assert.equal((await worker.fetch(req('/acesso-homya',{'Cf-Access-Jwt-Assertion':v}),cfg)).status,403);
    assert.equal((await worker.fetch(req('/_expo/static/main.js',{cookie:'__Host-homya-h1='+v}),cfg)).status,404);
  }
  assert.equal((await worker.fetch(req('/_expo/static/main.js',{'Cf-Access-Jwt-Assertion':token}),cfg)).status,404);
  assert.equal((await worker.fetch(req('/_expo/static/main.js',{cookie:ck+'; '+ck}),cfg)).status,404);
  assert.equal((await worker.fetch(req('/_expo/static/main.js',{cookie:ck}),{...cfg,H1_ACCESS_EMAILS:outro})).status,404);
  assert.equal(chamadas.length,n);
  const sair=await worker.fetch(req('/sair-homya',{cookie:ck}),cfg);assert.equal(sair.status,303);assert.match(sair.headers.get('set-cookie'),/Max-Age=0/);
});
test('SW temporário sem fetch/cache nem exclusão de dados; preserva eventos push',async()=>{
  const {env,chamadas}=ambiente();
  const r=await worker.fetch(req('/sw.js'),habilitar(env)),body=await r.text();
  assert.match(r.headers.get('content-type'),/javascript/);assert.match(body,/addEventListener\('push'/);
  assert.match(body,/notificationclick/);assert.doesNotMatch(body,/addEventListener\('fetch'|caches\.delete|indexedDB\.deleteDatabase/);
  assert.equal(chamadas.length,0);
});
