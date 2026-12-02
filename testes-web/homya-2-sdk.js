// E2E real do cliente web H2, exclusivamente com fixtures no Supabase descartável.
const assert=require('node:assert/strict');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const path=require('node:path');
const {build}=require('esbuild');
const {chromium}=require('playwright');
const origem='http://127.0.0.1:55321';
const cwd=path.resolve('ambientes/homya-2');
const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-31',fuso:'UTC'};

function local(){
  const raw=execFileSync('supabase',['status','-o','env'],{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:20000});
  const vars=Object.fromEntries(raw.split('\n').flatMap(l=>{
    const m=l.match(/^([A-Z_]+)="?([^"\r\n]+)"?$/);
    return m?[[m[1],m[2]]]:[];
  }));
  assert.equal(vars.API_URL,origem,'origem local obrigatória');
  const publicavel=vars.PUBLISHABLE_KEY||execFileSync('supabase',['status'],{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:20000}).match(/Publishable key:\s*(sb_publishable_[A-Za-z0-9_-]+)/)?.[1];
  assert.ok(typeof publicavel==='string'&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(publicavel),'chave publicável local obrigatória');
  assert.ok(vars.SERVICE_ROLE_KEY,'admin local obrigatório');
  return {publicavel,admin:vars.SERVICE_ROLE_KEY};
}
async function adminCriar(admin,email,password){
  const r=await fetch(origem+'/auth/v1/admin/users',{method:'POST',headers:{apikey:admin,Authorization:'Bearer '+admin,'Content-Type':'application/json'},body:JSON.stringify({email,password,email_confirm:true,app_metadata:{homya_h2:true}}),redirect:'error'});
  assert.ok(r.ok,'provisionamento fixture Auth HTTP '+r.status);
  return (await r.json()).id;
}
async function main(){
  const {publicavel,admin}=local();
  const email='sdk-h2-'+randomBytes(5).toString('hex')+'@homya.app';
  const password='Aa1!'+randomBytes(24).toString('hex');
  const uid=await adminCriar(admin,email,password);
  assert.ok(/^[0-9a-f-]{36}$/.test(uid),'fixture criada');
  // O bundle contém o cliente e as regras reais, não mocks; a chave admin nunca entra nele.
  const bundle=await build({stdin:{contents:"import {criarAuthH2} from './src/dados/homya2/authH2'; window.criarAuthH2=criarAuthH2;",resolveDir:process.cwd(),loader:'ts'},platform:'browser',bundle:true,format:'iife',write:false,logLevel:'silent'});
  const server=http.createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store');
    if(req.url==='/app.js'){res.setHeader('Content-Type','application/javascript');res.end(bundle.outputFiles[0].text);return;}
    if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>H2 SDK local</title><script src="/app.js"></script>');return;}
    res.writeHead(404);res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const pagina='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true});
    const ctx=await browser.newContext();
    let perderResposta=false,confirmadas=0;
    await ctx.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==pagina&&url.origin!==origem){await route.abort();return;}
      if(perderResposta&&url.origin===origem&&url.pathname==='/rest/v1/rpc/h2_executar_primeira_fatia'&&route.request().method()==='POST'){
        perderResposta=false;
        const resposta=await route.fetch();
        if(resposta.ok())confirmadas++;
        await route.abort('failed');
        return;
      }
      await route.continue();
    });
    const p=await ctx.newPage();
    const login=async()=>{
      await p.goto(pagina);
      const ok=await p.evaluate(async ({config,email,password})=>{
        window.auth=window.criarAuthH2(config);
        if(!await window.auth.entrar(email,password))return false;
        window.w=await window.auth.criarWorkspace();
        return Boolean(window.w);
      },{config:{ambiente:'local',origem,chavePublicavel:publicavel},email,password});
      assert.equal(ok,true,'login SDK e workspace real');
    };
    await login();
    const inicial=await p.evaluate(q=>window.w.consultar(q),periodo);
    assert.equal(inicial.leitura,'completo');
    assert.equal(inicial.itens.length,0);
    const criada=await p.evaluate(()=>window.w.alterar({tipo:'criar',titulo:'Fixture SDK',dia:'2026-12-01',hora:'09:00'},true));
    assert.equal(criada.operacao,'confirmado');
    assert.equal(criada.itens.length,1);
    assert.equal(criada.itens[0].estado,'aberta');
    const {ref,revisao}=criada.itens[0];
    perderResposta=true;
    const incerta=await p.evaluate(t=>window.w.alterar(t,true),{tipo:'concluir',ref,revisao,geracao:criada.geracao});
    assert.equal(confirmadas,1,'servidor confirmou antes da perda simulada');
    assert.equal(incerta.operacao,'indeterminado');
    assert.equal(incerta.precisaRepetir,true);
    assert.equal(await p.evaluate(()=>window.auth.sair()),true,'logout real');
    await login();
    const reaberta=await p.evaluate(q=>window.w.consultar(q),periodo);
    assert.equal(reaberta.precisaRepetir,true,'diário recuperado após nova sessão');
    assert.equal(reaberta.itens.length,1);
    assert.equal(reaberta.itens[0].estado,'concluida');
    assert.equal(reaberta.itens[0].revisao,1);
    const recuperada=await p.evaluate(()=>window.w.repetir(true));
    assert.equal(recuperada.operacao,'confirmado','replay com mesma operação');
    assert.equal(recuperada.precisaRepetir,false);
    assert.equal(recuperada.itens.length,1);
    assert.equal(recuperada.itens[0].revisao,1,'sem segunda conclusão');
    assert.equal(await p.evaluate(()=>window.auth.sair()),true);
    const revogada=await p.evaluate(q=>window.w.consultar(q),periodo);
    assert.equal(revogada.leitura,'indisponivel','workspace antigo revogado');
    await ctx.close();
    console.log('H2 SDK Chromium: login real, CRUD real, perda de resposta, recarga, replay entre sessões e revogação aprovados');
  }finally{
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
    // Todo stack é descartável. Nunca usa credenciais remotas nem apaga dados fora do runner.
  }
}
main().catch(e=>{console.error('Falha H2 SDK:',e.message);process.exitCode=1;});
