// Teste de artefato real com origens interceptadas; nunca usa conta/segredo H2.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const path=require('node:path');
const root=path.resolve('dist-lab');
const privada='https://lab.homya.app',publica='https://homya.app';
async function main(){
  assert.throws(()=>execFileSync(process.execPath,['scripts/build-lab.js'],{stdio:'pipe',env:{...process.env,EXPO_PUBLIC_HOMYA_H2_HABILITADO:'true',EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL:'sb_secret_fixture_not_a_real_credential'}}), 'build ativo rejeita chave secreta');
  const browser=await chromium.launch({headless:true});
  try{
    for(const ativo of [false,true]){
      execFileSync(process.execPath,['scripts/build-lab.js'],{stdio:'inherit',env:{...process.env,EXPO_PUBLIC_HOMYA_H2_HABILITADO:String(ativo),EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL:'sb_publishable_fixture'}});
      assert.deepEqual(fs.readdirSync(root).sort(),['_headers','index.html','lab.css','lab.js']);
      const ctx=await browser.newContext({serviceWorkers:'block'});
      const requests=[];
      await ctx.route('**/*',async route=>{
        const u=new URL(route.request().url());requests.push(u.origin+u.pathname);
        if(![privada,publica].includes(u.origin)){await route.abort();return;}
        const arquivos={'/':['index.html','text/html'],'/lab.css':['lab.css','text/css'],'/lab.js':['lab.js','application/javascript']};
        const f=arquivos[u.pathname];
        if(!f){await route.fulfill({status:404,body:''});return;}
        await route.fulfill({status:200,contentType:f[1],body:fs.readFileSync(path.join(root,f[0])),
          headers:{'content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src https://tfqhesvkpmleiligoekr.supabase.co; worker-src 'none'; form-action 'none'"}});
      });
      const p=await ctx.newPage();
      for(const origem of [publica,privada]){
        await p.goto(origem+'/');
        const permitido=ativo&&origem===privada;
        if(permitido)await p.getByRole('button',{name:'Entrar no Lab'}).waitFor();
        else await p.getByText('Homya Lab indisponível.',{exact:true}).waitFor();
        assert.equal(await p.locator('input[type=password]').count(),permitido?1:0);
        assert.equal(await p.evaluate(()=>localStorage.length),0);
      }
      assert.ok(requests.every(s=>[publica,privada].some(o=>[o+'/',o+'/lab.css',o+'/lab.js',o+'/favicon.ico'].includes(s))),'nenhuma rede H1/H2 antes de login');
      await ctx.close();
    }
    console.log('Lab artefato real: fechado por padrão, host privado exato, sem rede antes do login, sem armazenamento H1');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
