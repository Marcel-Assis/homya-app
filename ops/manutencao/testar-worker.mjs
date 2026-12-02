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

const email='pessoa@example.invalid',outro='outra@example.invalid';
const uid='11111111-1111-4111-8111-111111111111';
const habilitar=env=>({...env,H1_ACESSO_PRIVADO:'true',H1_SUPABASE_CHAVE_PUBLICA:'sb_publishable_fixture',H1_ACCESS_EMAILS:email+','+outro});
const req=(path,headers={},method='GET')=>new Request('https://homya.app'+path,{headers,method});
const cookie='__Host-homya-h1-entrada=1';
function preparado(){
  const {env,chamadas}=ambiente();
  const f=env.HOMYA_ORIGEM.fetch;
  env.HOMYA_ORIGEM.fetch=async request=>{
    if(new URL(request.url).pathname==='/__homya_h1_login_v1.txt')return new Response('homya-h1-login-v1');
    return f(request);
  };
  return {env:habilitar(env),chamadas};
}
test('entrada de login no mesmo domínio, configuração completa e build preparado',async()=>{
  const {env,chamadas}=preparado();
  const h=await (await worker.fetch(req('/'),env)).text();
  assert.match(h,/href="\/acesso-homya">Acessar Homya/);assert.doesNotMatch(h,/pessoa@example|app\.homya\.app|lab\.homya\.app/);
  const entrar=await worker.fetch(req('/acesso-homya'),env);
  assert.equal(entrar.status,303);assert.equal(entrar.headers.get('location'),'/entrar');
  assert.match(entrar.headers.get('set-cookie'),/__Host-homya-h1-entrada=1; Path=\/; Secure; HttpOnly; SameSite=Lax/);
  assert.equal(chamadas.length,0);
  const app=await worker.fetch(req('/entrar',{cookie}),env);assert.equal(app.status,200);assert.match(app.headers.get('cache-control'),/no-store/);
  assert.equal(chamadas.length,1);assert.equal(chamadas[0].headers.get('cookie'),null);
  const antigo=habilitar(ambiente().env);
  assert.equal((await worker.fetch(req('/acesso-homya'),antigo)).status,503);
  assert.equal((await worker.fetch(req('/_expo/main.js',{cookie}),antigo)).status,503);
  for(const p of ['/admin.html','/admin','/config.js','/__homya_h1_login_v1.txt']){
    const r=await worker.fetch(req(p,{cookie}),env);assert.match(await r.text(),/Estamos evoluindo/);
  }
  assert.equal(chamadas.length,1);
  assert.equal((await worker.fetch(req('/_expo/main.js'),env)).status,404);
  assert.equal((await worker.fetch(req('/acesso-homya'),{...env,H1_ACESSO_PRIVADO:'false'})).status,503);
});
test('servidor verifica usuário autenticado no Auth H1, não aceita email digitado ou header Access',async t=>{
  const {env}=preparado();
  let user={id:uid,email,role:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'};
  let status=200;
  const f=t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(url,'https://btxhdniugpyfmhtspiqj.supabase.co/auth/v1/user');
    assert.equal(opts.redirect,'manual');
    assert.equal(opts.headers.apikey,'sb_publishable_fixture');assert.equal(opts.headers.authorization,'Bearer a.b.c');
    return Response.json(user,{status});
  });
  const verificar=(headers={},cfg=env)=>worker.fetch(req('/__homya/h1/autorizar',{origin:'https://homya.app',cookie,authorization:'Bearer a.b.c',...headers},'POST'),cfg);
  const ok=await verificar();assert.deepEqual(await ok.json(),{permitido:true,uid});
  assert.match(ok.headers.get('cache-control'),/no-store/);
  for(const u of [{...user,email:'invasor@example.invalid'},{...user,email_confirmed_at:null},{...user,is_anonymous:true},{...user,role:'anon'},{...user,id:null}]){
    user=u;assert.equal((await verificar()).status,403);
  }
  user={id:uid,email,role:'authenticated',is_anonymous:false,email_confirmed_at:'2026-01-01T00:00:00Z'};
  assert.equal((await verificar({}, {...env,H1_ACCESS_EMAILS:outro})).status,403);
  status=401;assert.equal((await verificar()).status,403);
  status=503;assert.equal((await verificar()).status,503);
  for(const redirect of [301,302,303,307,308]){
    status=redirect;const antes=f.mock.callCount();
    assert.equal((await verificar()).status,503);assert.equal(f.mock.callCount(),antes+1);
  }
  status=201;assert.equal((await verificar()).status,503);
  const n=f.mock.callCount();
  assert.equal((await verificar({origin:'https://evil.invalid'})).status,403);
  assert.equal((await verificar({cookie:''})).status,403);
  assert.equal((await verificar({authorization:'', 'cf-access-jwt-assertion':'a.b.c'})).status,401);
  assert.equal((await verificar({}, {...env,H1_SUPABASE_CHAVE_PUBLICA:'sb_secret_fixture'})).status,403);
  assert.equal(f.mock.callCount(),n);
});
test('SW temporário sem cache e sem exclusão de dados; mantém push',async()=>{
  const {env,chamadas}=preparado();
  const r=await worker.fetch(req('/sw.js'),env),body=await r.text();
  assert.match(r.headers.get('content-type'),/javascript/);assert.match(body,/addEventListener\('push'/);
  assert.doesNotMatch(body,/addEventListener\('fetch'|caches\.delete|indexedDB\.deleteDatabase/);
  assert.equal(chamadas.length,0);
});

test('callback original abre shell, estabelece intenção para assets e nunca autentica',async()=>{
  const {env,chamadas}=preparado();
  const r=await worker.fetch(req('/?recuperar=1&code=fixture'),env);
  assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/__Host-homya-h1-entrada=1/);
  assert.equal(new URL(chamadas[0].url).search,'?recuperar=1&code=fixture');
  for(const p of ['/%61dmin.html','//admin.html','/%2561dmin.html','/config%2ejs']){
    const r=await worker.fetch(req(p,{cookie}),env);assert.match(await r.text(),/Estamos evoluindo/);
  }
  assert.equal(chamadas.length,1);
});
