/* Build web temporário real, servidor e Auth simulados. Nenhum tráfego externo nem chave de produção. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const RAIZ=path.resolve(__dirname,'../dist');
const HOST='https://homya.app', SUPA='https://btxhdniugpyfmhtspiqj.supabase.co';
const UID='00000000-0000-4000-8000-000000000001', TOKEN='fixture.session.token';
const tipos={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon','.txt':'text/plain'};
const sessao={access_token:TOKEN,refresh_token:'fixture-refresh',token_type:'bearer',expires_in:3600,expires_at:4102444800,user:{id:UID,email:'teste@example.invalid',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-01-01'}};
const json=(route,status,obj)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':HOST,'access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, OPTIONS, PATCH, DELETE'},body:JSON.stringify(obj)});
async function caso(nav,nome,status,body,{semSessao=false}={}){
  const ctx=await nav.newContext({serviceWorkers:'block',locale:'pt-BR'});
  let autorizacoes=0,antes=0,depois=0,autorizada=false;
  const erros=[];
  if(!semSessao)await ctx.addInitScript(({sessao,uid})=>{
    // Apenas na origem simulada. Cópia sentinela não pode ser mostrada a conta recusada.
    if(location.origin!=='https://homya.app')return;
    localStorage.setItem('sb-btxhdniugpyfmhtspiqj-auth-token',JSON.stringify(sessao));
    localStorage.setItem('homya-casas-'+uid,JSON.stringify([{id:'fixture-casa',name:'CASA_SENTINELA',invite_code:null,display_name:'Pessoa teste',avatar:null,member_count:1,active:true}]));
    localStorage.setItem('homya-casa-'+uid,JSON.stringify('fixture-casa'));
  },{sessao,uid:UID});
  await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin===HOST){
      if(u.pathname==='/__homya/h1/autorizar'){
        autorizacoes++;
        assert.equal(req.method(),'POST');
        assert.equal(req.headers().authorization,'Bearer '+TOKEN);
        // Mantém verificação pendente e observa chamadas prematuras.
        await new Promise(r=>setTimeout(r,300));
        autorizada=status===200&&body?.permitido===true&&body?.uid===UID;
        return json(route,status,body);
      }
      const f=path.resolve(RAIZ,'.'+decodeURIComponent(u.pathname));
      if(!f.startsWith(RAIZ+path.sep)&&f!==RAIZ)return route.abort();
      const real=fs.existsSync(f)&&fs.statSync(f).isFile()?f:path.join(RAIZ,'index.html');
      return route.fulfill({status:200,contentType:tipos[path.extname(real)]||'application/octet-stream',body:fs.readFileSync(real)});
    }
    if(u.origin===SUPA){
      if(req.method()==='OPTIONS')return json(route,200,{});
      if(u.pathname.startsWith('/auth/v1/'))return json(route,200,sessao.user);
      if(!autorizada)antes++;else depois++;
      if(u.pathname.endsWith('/my_households'))return json(route,200,[{id:'fixture-casa',name:'CASA_SENTINELA',display_name:'Pessoa teste',member_count:1,active:true}]);
      return json(route,200,[]);
    }
    return route.abort();
  });
  try{
    const p=await ctx.newPage();
    p.on('pageerror',e=>erros.push(e.message));
    await p.goto(HOST+'/entrar');
    if(semSessao){
      await p.getByText('Acesso temporário para contas existentes autorizadas.').waitFor({timeout:25000});
      assert.equal(autorizacoes,0);
      assert.equal(await p.getByText('Criar cadastro',{exact:true}).count(),0);
    }else if(status===200&&body.uid===UID){
      await p.waitForFunction(()=>!document.getElementById('abertura'),null,{timeout:25000});
      await p.waitForFunction(()=>document.body.innerText.length>0,null,{timeout:15000});
      const limite=Date.now()+15000;
      while(depois===0&&Date.now()<limite)await new Promise(r=>setTimeout(r,100));
      assert.ok(depois>0,'não carregou dados após autorização');
      assert.doesNotMatch(await p.locator('body').innerText(),/Acesso temporariamente restrito|Não foi possível verificar o acesso/);
    }else{
      const texto=status===503?'Não foi possível verificar o acesso':'Acesso temporariamente restrito';
      await p.getByText(texto,{exact:true}).waitFor({timeout:25000});
      assert.equal(depois,0);
      assert.doesNotMatch(await p.locator('body').innerText(),/CASA_SENTINELA/);
    }
    assert.equal(antes,0,'requisição de dados antes de autorização');
    assert.equal(erros.length,0,erros.join('\n'));
    if(!semSessao)assert.ok(autorizacoes>=1,'não consultou autorização');
    console.log('OK:',nome);
  }finally{await ctx.close();}
}
(async()=>{
  assert.equal(fs.readFileSync(path.join(RAIZ,'__homya_h1_login_v1.txt'),'utf8'),'homya-h1-login-v1');
  const nav=await chromium.launch();
  try{
    await caso(nav,'sem sessão: login, sem cadastro e sem dados',403,{}, {semSessao:true});
    await caso(nav,'conta recusada',403,{permitido:false});
    await caso(nav,'identidade divergente',200,{permitido:true,uid:'outra-conta'});
    await caso(nav,'serviço indisponível',503,{permitido:false});
    await caso(nav,'conta autorizada',200,{permitido:true,uid:UID});
  }finally{await nav.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
