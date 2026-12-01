/* Estudo H2 isolado: módulos reais servidos por HTTP loopback, sem Expo, Auth ou rede externa.
 * Reutiliza a instalação Playwright do workflow Testes. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const raiz = path.resolve(__dirname,'../prototipos/homya-2/primeira-fatia');
const arquivos = new Map([
  ['/','index.html'], ['/estilo.css','estilo.css'],
  ['/modelo.mjs','modelo.mjs'], ['/interface.mjs','interface.mjs'],
]);
const tipos = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.mjs':'text/javascript' };

async function servidor() {
  const srv = http.createServer((req,res)=>{
    const arquivo = arquivos.get(req.url);
    if (!arquivo) { res.writeHead(404);res.end();return; }
    res.setHeader('content-type',tipos[path.extname(arquivo)]);
    res.end(fs.readFileSync(path.join(raiz,arquivo)));
  });
  await new Promise((resolve,reject)=>{srv.once('error',reject);srv.listen(0,'127.0.0.1',resolve);});
  return {srv,base:'http://127.0.0.1:'+srv.address().port};
}
async function focado(locator) {
  await locator.waitFor({state:'visible'});
  assert.equal(await locator.evaluate(el=>document.activeElement===el),true,'foco não restaurado');
}
async function cenario(nav,base,width,height,tema) {
  const ctx=await nav.newContext({viewport:{width,height},colorScheme:tema,locale:'pt-BR',serviceWorkers:'block'});
  const externos=[],erros=[];
  try {
    await ctx.route('**/*',r=>{
      if(new URL(r.request().url()).origin===base)return r.continue();
      externos.push(r.request().url());return r.abort();
    });
    const p=await ctx.newPage();
    p.on('pageerror',e=>erros.push(e.message));
    await p.goto(base);
    await p.getByText('Consulta agendada',{exact:true}).first().waitFor();
    assert.equal(await p.locator('#titulo').textContent(),'Hoje');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(await p.locator('button').evaluateAll(bs=>bs.filter(b=>{
      const r=b.getBoundingClientRect();return r.width>0&&(r.width<44||r.height<44);
    }).map(b=>b.textContent)),[],'alvo menor que 44 px');
    const concluir=p.getByRole('button',{name:'Concluir Separar material de estudo',exact:true});
    await concluir.focus();await p.keyboard.press('Space');
    const reabrir=p.getByRole('button',{name:'Reabrir Separar material de estudo',exact:true});
    await focado(reabrir);
    await p.getByText('2 de 3 tarefas do dia concluídas').waitFor();
    await p.keyboard.press('Space');await focado(concluir);
    await p.locator('#novo').click();await p.locator('#nome').fill('   ');
    await p.getByRole('button',{name:'Salvar',exact:true}).click();
    await p.locator('#erro-editor').waitFor();
    assert.ok(await p.locator('#erro-editor').textContent());
    await p.keyboard.press('Escape');
    await p.getByRole('dialog').waitFor({state:'hidden'});await focado(p.locator('#novo'));
    await p.locator('#novo').click();await p.locator('#nome').fill('Tarefa de teste');
    await p.locator('#quando').fill('2026-12-16');await p.getByRole('button',{name:'Salvar',exact:true}).click();
    await p.locator('.linha').filter({hasText:'Tarefa de teste'}).waitFor();
    await p.locator('#semana').click();
    assert.equal(await p.locator('#titulo').textContent(),'Semana');
    await p.getByText('Flexível · Tarefa de teste',{exact:true}).waitFor();
    await p.getByText('Nada planejado',{exact:true}).first().waitFor();
    await p.locator('#voltar-hoje').click();
    await p.locator('#seguinte').click();await p.getByText('Dia livre. Você pode criar uma tarefa.').waitFor();
    await p.locator('#anterior').click();
    const mover=p.locator('.linha').filter({hasText:'Separar material de estudo'}).getByRole('button',{name:'Mover'});
    await mover.click();await p.getByRole('button',{name:'Cancelar'}).click();await focado(mover);
    await mover.click();await p.locator('#quando').fill('2026-12-18');await p.getByRole('button',{name:'Salvar'}).click();
    await p.locator('.linha').filter({hasText:'Separar material de estudo'}).waitFor();
    await p.locator('#voltar-hoje').click();
    assert.equal(await p.locator('.linha').filter({hasText:'Separar material de estudo'}).count(),0);
    assert.deepEqual(erros,[]);assert.deepEqual(externos,[]);
    console.log('H2 estudo: '+width+'px / '+tema+' OK');
  } finally {await ctx.close();}
}
async function executar(){
  const {srv,base}=await servidor();
  let nav;
  try {
    nav=await chromium.launch({headless:true});
    for(const [width,height] of [[320,740],[390,844],[1280,900]])
      for(const tema of ['light','dark'])await cenario(nav,base,width,height,tema);
    console.log('H2 estudo: 6/6 cenários');
  } finally {
    if(nav)await nav.close();
    await new Promise(resolve=>srv.close(resolve));
  }
}
executar().catch(e=>{console.error(e);process.exitCode=1;});
