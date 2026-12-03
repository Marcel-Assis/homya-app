// Teste de artefato real com origens interceptadas; nunca usa conta/segredo H2.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const path=require('node:path');
const root=path.resolve('dist-lab');
const privada='https://lab.homya.app',publica='https://homya.app';

// Prova do painel candidato sem rede, sessão ou dados reais. O build é
// feito no mesmo processo/Chromium do teste existente, sem novo workflow.
async function provarOrganizacao(browser){
  const {build}=require('esbuild');
  const fixture=`
    import { criarPainelOrganizacaoH2 } from './apps/homya-lab/organizacao';
    const dia='2026-12-02',periodo={inicio:dia,fim:dia,fuso:'UTC'};
    const tarefa={ref:'e1',tipo:'tarefa',pai:null,revisao:0,dados:{titulo:'<img src=x onerror=alert(1)>',dia,hora:null,estado:'aberta',duracaoMin:null,prioridade:null,prazo:null,avisoMin:null}};
    const passo={ref:'e2',tipo:'passo',pai:'e1',revisao:0,dados:{titulo:'Ler',posicao:1,concluido:false}};
    let g=1,vista='agenda',operacao='nenhuma',pendencia='nenhuma',confirmacoes=0;
    const ws={
      snapshot(){return {vista,periodo,geracao:g,ocupado:false,pendencia,operacao,proposta:null,leitura:{estado:'completo',vista,itens:vista==='tarefas'?[tarefa,passo]:[]}};},
      async consultar(v){vista=v;g++;operacao='nenhuma';},
      prepararDominio(acao,ref,revisao,dados,geracao){if(geracao!==g||ref!=='e1'||revisao!==0)return {estado:'invalido'};return {estado:'revisar',geracao:++g,acao,dados};},
      async confirmar(geracao){if(geracao===g){confirmacoes++;operacao='confirmado';g++;}},
      cancelar(){g++;},async recuperar(){pendencia='nenhuma';operacao='confirmado';},
      prepararSerie(){return {estado:'invalido'};},prepararOcorrencia(){return {estado:'invalido'};},async registros(){return null;}
    };
    const painel=criarPainelOrganizacaoH2(ws,periodo,()=>true);
    document.body.append(painel.elemento);painel.render();
    Object.defineProperty(window,'confirmacoesH2',{get:()=>confirmacoes});
  `;
  const js=await build({stdin:{contents:fixture,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'browser',format:'iife',write:false});
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
    const p=await ctx.newPage();await p.setContent('<!doctype html><html><body></body></html>');
    await p.addScriptTag({content:js.outputFiles[0].text});
    await p.getByRole('button',{name:'Tarefas',exact:true}).click();
    await p.getByRole('heading',{name:'<img src=x onerror=alert(1)>'}).waitFor();
    assert.equal(await p.locator('img').count(),0,'texto pessoal nunca interpretado como HTML');
    await p.getByRole('button',{name:'Marcar feito',exact:true}).click();
    await p.getByRole('button',{name:'Confirmar alteração',exact:true}).waitFor();
    assert.equal(await p.evaluate(()=>window.confirmacoesH2),0,'revisar não escreve');
    await p.getByRole('button',{name:'Cancelar',exact:true}).click();
    assert.equal(await p.evaluate(()=>window.confirmacoesH2),0,'cancelar não escreve');
    await p.getByRole('button',{name:'Marcar feito',exact:true}).click();
    await p.getByRole('button',{name:'Confirmar alteração',exact:true}).click();
    await p.getByText('Alteração confirmada.',{exact:true}).waitFor();
    assert.equal(await p.evaluate(()=>window.confirmacoesH2),1,'confirmação única');
  }finally{await ctx.close();}
}

async function main(){
  assert.throws(()=>execFileSync(process.execPath,['scripts/build-lab.js'],{stdio:'pipe',env:{...process.env,EXPO_PUBLIC_HOMYA_H2_HABILITADO:'true',EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL:'sb_secret_fixture_not_a_real_credential'}}), 'build ativo rejeita chave secreta');
  const browser=await chromium.launch({headless:true});
  try{
    for(const ativo of [false,true]){
      execFileSync(process.execPath,['scripts/build-lab.js'],{stdio:'inherit',env:{...process.env,EXPO_PUBLIC_HOMYA_H2_HABILITADO:String(ativo),EXPO_PUBLIC_HOMYA_H2_ORGANIZACAO:'false',EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL:'sb_publishable_fixture'}});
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
    await provarOrganizacao(browser);
    console.log('Lab artefato real: fechado por padrão, host privado exato, sem rede antes do login, sem armazenamento H1');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
