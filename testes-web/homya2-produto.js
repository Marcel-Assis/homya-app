/* Smoke visual da rota real /lab, sem bypass no código do app.
 * Auth fictício somente no Playwright. Todo tráfego externo é bloqueado.
 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),montar=require('./dados');
const dist=path.resolve(process.env.HOMYA_DIST||'dist');
const prints=process.env.HOMYA_LAB_PRINTS;
const tipos={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2','.svg':'image/svg+xml'};
async function servidor(){
  const srv=http.createServer((q,r)=>{
    let f=path.resolve(dist,'.'+decodeURIComponent(new URL(q.url,'http://localhost').pathname));
    if(!f.startsWith(dist+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(dist,'index.html');
    r.setHeader('content-type',tipos[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f));
  });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));return srv;
}
(async()=>{
  const srv=await servidor(),base='http://127.0.0.1:'+srv.address().port;
  const browser=await chromium.launch();
  try{
    for(const [tema,largura] of [['claro',375],['escuro',344]]){
      const ctx=await browser.newContext({viewport:{width:largura,height:812},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
      let autorizar=false,consultas=0;
      const uid='00000000-0000-4000-8000-000000000001';
      await ctx.route('**/*',async route=>{
        const req=route.request(),u=new URL(req.url());
        if(u.origin===base)return route.continue();
        if(u.hostname==='btxhdniugpyfmhtspiqj.supabase.co' && u.pathname==='/auth/v1/user'){
          const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'*'};
          if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
          if(req.method()==='GET'){
            consultas++;
            return route.fulfill({status:200,headers,json:{id:uid,aud:'authenticated',role:'authenticated',email:'lab@example.invalid',app_metadata:{homya_lab:autorizar},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}});
          }
        }
        return route.abort();
      });
      const p=await ctx.newPage();p.setDefaultTimeout(15000);
      const erros=[];p.on('pageerror',e=>erros.push(e.message));
      await p.goto(base);
      await p.evaluate(montar,{paleta:'aurora',fake:'livre',casa:true,carrinho:false,dinheiro:'1',habitos:false,hojex:''});
      // A sessão fictícia local não autoriza por si só.
      const negada=p.waitForResponse(r=>r.url().includes('/auth/v1/user')&&r.request().method()==='GET');
      await p.goto(base+'/lab');
      await negada;
      await p.getByText('Acesso experimental indisponível.',{exact:true}).waitFor();
      await p.waitForFunction(()=>document.body.innerText.includes('Acesso experimental indisponível.'));
      assert.equal(await p.getByText('Seu dia',{exact:true}).count(),0);
      autorizar=true;
      await p.getByRole('button',{name:'Tentar novamente'}).click();
      await p.getByText('Seu dia',{exact:true}).waitFor();
      assert.ok(consultas>0,'consulta remota fictícia deve ocorrer');
      if(tema==='escuro'){
        await p.getByRole('tab',{name:'Ajustes'}).click();
        await p.getByRole('button',{name:'Tema escuro'}).click();
        await p.getByRole('tab',{name:'Hoje'}).click();
      }
      const print=async nome=>{
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth<=1),'rolagem horizontal');
        if(prints){fs.mkdirSync(prints,{recursive:true});await p.screenshot({path:path.join(prints,tema+'-'+nome+'.png')});}
      };
      await print('01-hoje-vazio');
      await p.getByRole('tab',{name:'Ferramentas'}).click();
      await p.getByRole('button',{name:'Instalar demonstração'}).click();
      await p.getByRole('button',{name:'Ativar plano'}).click();
      await print('02-confirmacao');
      await p.getByRole('button',{name:'Confirmar'}).click();
      await p.getByRole('tab',{name:'Hoje'}).click();
      const item=p.getByRole('checkbox',{name:'Ler uma página'});
      await item.and(p.locator('[aria-checked="false"]')).waitFor();
      await item.click();
      await item.and(p.locator('[aria-checked="true"]')).waitFor();
      assert.equal(await item.getAttribute('aria-checked'),'true');
      await p.getByText(/1 de 2 concluídas/).waitFor();
      await p.getByRole('button',{name:'Registrar zero'}).click();
      await p.getByText('0 páginas',{exact:true}).waitFor();
      await print('03-hoje-ativo');
      await p.getByRole('tab',{name:'Ferramentas'}).click();
      await print('04-ferramentas');
      await p.getByRole('button',{name:'Pausar plano'}).click();
      await p.getByRole('button',{name:'Confirmar'}).click();
      await p.getByRole('tab',{name:'Hoje'}).click();
      await p.getByText('O plano está pausado. Seus registros continuam na ferramenta.',{exact:true}).waitFor();
      assert.equal(await item.count(),0);
      await print('05-pausado');
      await p.getByRole('button',{name:'Sair do ambiente experimental'}).click();
      await p.waitForURL(url=>url.pathname!=='/lab');
      assert.deepEqual(erros,[]);
      await ctx.close();
    }
    console.log('Homya Lab produto: rota real negada/autorizada por Auth fictício, fluxo Hoje/Ferramentas, temas e saída aprovados.');
  }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
