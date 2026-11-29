/* Fluxo de domínio real em Chromium, sem mock de IndexedDB.
 * Carrega exclusivamente módulos TS relativos, sem rede, dados reais ou UI paralela.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const {chromium}=require('playwright');
const raiz=path.resolve(__dirname,'../src'), origem='http://homya-lab-recuperacao.test';
const modulos=new Map();
function coletar(id) {
  if(modulos.has(id))return;
  const arquivo=path.resolve(raiz,id);
  if(!arquivo.startsWith(raiz+path.sep))throw Error('Módulo fora de src');
  const fonte=fs.readFileSync(arquivo,'utf8');
  const js=ts.transpileModule(fonte,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const deps={};
  modulos.set(id,{js,deps});
  for(const m of js.matchAll(/require\(["']([^"']+)["']\)/g)){
    if(!m[1].startsWith('.'))throw Error('Dependência externa inesperada: '+m[1]);
    const destino=path.posix.normalize(path.posix.join(path.posix.dirname(id),m[1]+'.ts'));
    deps[m[1]]=destino;coletar(destino);
  }
}
const entradas={
  storage:'homya2/dados/indexeddb.ts', backup:'homya2/dados/backupPlano.ts',
  sessao:'homya2/lab/sessaoPlanoDemo.ts', demo:'homya2/lab/planoDemonstracao.ts',
  plano:'homya2/plugins/planoPessoal.ts',
};
for(const id of Object.values(entradas))coletar(id);
const bundle='(()=>{const fontes={'+[...modulos].map(([id,m])=>JSON.stringify(id)+':{deps:'+JSON.stringify(m.deps)+',fn:function(require,exports,module){'+m.js+'\n}}').join(',')+'};const cache={};function ler(id){if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;const f=fontes[id];f.fn(n=>ler(f.deps[n]),m.exports,m);return m.exports;}window.lab={};for(const [k,id] of Object.entries('+JSON.stringify(entradas)+'))window.lab[k]=ler(id);})();';
async function contexto(browser){
  const c=await browser.newContext();
  await c.route('**/*',r=>r.request().url().startsWith(origem+'/')?r.fulfill({contentType:'text/html',body:'<html><body>Fixture sintética</body></html>'}):r.abort());
  return c;
}
async function abrir(p){
  await p.goto(origem);await p.addScriptTag({content:bundle});
  await p.evaluate(async()=>{
    const a=await window.lab.storage.abrirIndexedDbLab();
    if(!a)throw Error('IndexedDB indisponível');
    window.adaptador=a;
    window.sessao=window.lab.sessao.criarSessaoPlanoDemo(a,e=>{window.estado=e;});
    await window.sessao.carregar();
  });
}
const estado=p=>p.evaluate(()=>window.estado);
(async()=>{
  const browser=await chromium.launch();
  try{
    const c=await contexto(browser),a=await c.newPage(),b=await c.newPage();
    await abrir(a);await abrir(b);
    assert.deepEqual(await estado(a),{estado:'pronto',plano:null,revisao:null});
    await a.evaluate(()=>window.sessao.alterar(null,()=>window.lab.demo.criarPlanoDemonstracao('2026-11-29')));
    await b.evaluate(()=>window.sessao.alterar(null,()=>window.lab.demo.criarPlanoDemonstracao('2026-11-29')));
    assert.deepEqual(await estado(b),{estado:'conflito'});
    await a.evaluate(async()=>{
      const dia='2026-11-29',agora=new Date(dia+'T15:00:00Z'),dono='lab-demonstracao';
      await window.sessao.alterar(1,p=>window.lab.plano.mudarEstadoPlanoLab(p,{dono,revisao:0,acao:'ativar',confirmado:true}));
      await window.sessao.alterar(2,p=>window.lab.plano.marcarAtividadePlanoLab(p,{dono,revisao:1,atividade:'ler',dia,feita:true},agora));
      await window.sessao.alterar(3,p=>window.lab.plano.registrarIndicadorPlanoLab(p,{dono,revisao:1,indicador:'paginas',periodo:dia,valor:0},agora));
    });
    const antes=await estado(a);
    assert.equal(antes.estado,'pronto');assert.equal(antes.revisao,4);
    assert.equal(antes.plano.marcacoes[0].feita,true);assert.equal(antes.plano.registros[0].valor,0);
    await a.evaluate(()=>{window.sessao.fechar();window.adaptador.fechar();});
    await abrir(a);
    assert.deepEqual(await estado(a),antes);
    await b.evaluate(()=>window.sessao.carregar());
    assert.deepEqual(await estado(b),antes);
    const json=await a.evaluate(()=>window.lab.backup.exportarBackupPlanoLab(window.estado.plano,'lab-demonstracao','plano-demo',true));
    assert.ok(json);
    await c.close();
    // Contexto novo tem armazenamento vazio. Importação explícita não sobrescreve.
    const novo=await contexto(browser),p=await novo.newPage();await abrir(p);
    assert.equal((await estado(p)).plano,null);
    const restaurar=()=>p.evaluate(json=>window.lab.backup.restaurarBackupPlanoLab(window.adaptador,json,'lab-demonstracao','plano-demo',true),json);
    assert.deepEqual(await restaurar(),{estado:'gravado',revisao:1});
    assert.deepEqual(await restaurar(),{estado:'conflito'});
    await p.evaluate(()=>window.sessao.carregar());
    const restaurado=await estado(p);
    assert.equal(restaurado.plano.instalacao.estado,'pausado');
    assert.deepEqual(restaurado.plano.registros,antes.plano.registros);
    assert.deepEqual(restaurado.plano.marcacoes,antes.plano.marcacoes);
    await novo.close();
    console.log('Homya Lab recuperação: instalação, CAS, registros, reload e restauração em IndexedDB real aprovados.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
