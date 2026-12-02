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

test('entrada privada desativada por padrão, destino fixo H1 e nunca Lab',async()=>{
  const {env,chamadas}=ambiente();
  for(const flag of [undefined,'false','TRUE',true]){
    const h=await (await worker.fetch(requisicao('/?destino=https://example.invalid'),{...env,H1_ACESSO_PRIVADO:flag})).text();
    assert.doesNotMatch(h,/Acessar Homya|app\.homya\.app/);
  }
  const h=await (await worker.fetch(requisicao('/?destino=https://example.invalid'),{...env,H1_ACESSO_PRIVADO:'true'})).text();
  assert.match(h,/href="https:\/\/app\.homya\.app\/"[^>]*>Acessar Homya<\/a>/);
  assert.doesNotMatch(h,/example\.invalid\/|lab\.homya\.app|<script/);
  const e=await (await worker.fetch(requisicao('/excluir-conta'),{...env,H1_ACESSO_PRIVADO:'true'})).text();
  assert.doesNotMatch(e,/Acessar Homya/);
  assert.equal(chamadas.length,0);
});
