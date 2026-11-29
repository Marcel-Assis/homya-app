/* Teste real, origem descartável e duas abas no mesmo contexto Chromium.
 * Transpila os dois módulos de produção, sem mock de IndexedDB nem dependência nova.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { chromium } = require('playwright');
const origem = 'http://homya-lab-storage.test';
function modulo(nome) {
  const arquivo = path.join(__dirname, '../src/homya2/dados', nome+'.ts');
  const js = ts.transpileModule(fs.readFileSync(arquivo, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  return '(function(){const exports={};'+js+';return exports;})()';
}
const carregar = 'window.labStorage='+modulo('indexeddb')+';window.labRepo='+modulo('armazenamento')+';';
async function preparar(p) {
  await p.goto(origem);
  await p.addScriptTag({ content: carregar });
  await p.evaluate(async () => {
    const adaptador = await window.labStorage.abrirIndexedDbLab();
    if (!adaptador) throw Error('IndexedDB indisponível');
    const codec = { versao: 1, validar: v => typeof v?.n === 'number' && Number.isFinite(v.n) ? { n:v.n } : null };
    window.adaptador = adaptador;
    window.repositorio = window.labRepo.abrirRepositorioLocal(adaptador, 'lab-a', 'planos', codec);
    window.outro = window.labRepo.abrirRepositorioLocal(adaptador, 'lab-b', 'planos', codec);
  });
}
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    await ctx.route(origem+'/**', r => r.fulfill({ contentType: 'text/html', body: '<html><body>Fixture sintética</body></html>' }));
    const a = await ctx.newPage(), b = await ctx.newPage();
    await Promise.all([preparar(a), preparar(b)]);
    const resultados = await Promise.all([a.evaluate(()=>window.repositorio.salvar('p',null,{n:1})),b.evaluate(()=>window.repositorio.salvar('p',null,{n:2}))]);
    assert.deepEqual(resultados.map(r=>r.estado).sort(), ['conflito','gravado']);
    const original = await a.evaluate(()=>window.repositorio.ler('p'));
    assert.equal(original.estado,'encontrado');
    assert.equal(original.revisao,1);
    assert.deepEqual(await b.evaluate(()=>window.outro.ler('p')), {estado:'ausente'});
    assert.deepEqual(await b.evaluate(()=>window.repositorio.salvar('p',1,{n:0})), {estado:'gravado',revisao:2});
    // Reabrir a página e a conexão: o dado não depende da memória da montagem.
    await a.evaluate(()=>window.adaptador.fechar());
    await preparar(a);
    assert.deepEqual(await a.evaluate(()=>window.repositorio.ler('p')), {estado:'encontrado',revisao:2,dados:{n:0}});
    assert.deepEqual(await a.evaluate(()=>window.repositorio.remover('p',2)), {estado:'gravado',revisao:3});
    assert.deepEqual(await b.evaluate(()=>window.repositorio.ler('p')), {estado:'removido',revisao:3});
    assert.deepEqual(await b.evaluate(()=>window.repositorio.salvar('p',null,{n:7})), {estado:'conflito'});
    assert.deepEqual(await a.evaluate(()=>{window.adaptador.fechar();return window.repositorio.ler('p');}), {estado:'indisponivel'});
    // Upgrade em outra aba fecha a conexão antiga; não apaga os registros.
    await a.evaluate(()=>new Promise((ok,fail)=>{
      const req=indexedDB.open(window.labStorage.BANCO_LAB_WEB,2);
      req.onsuccess=()=>{req.result.close();ok(true);};
      req.onerror=()=>fail(Error('upgrade falhou'));
      req.onblocked=()=>fail(Error('upgrade bloqueado'));
    }));
    assert.deepEqual(await b.evaluate(()=>window.repositorio.ler('p')), {estado:'indisponivel'});
    assert.equal(await a.evaluate(()=>window.labStorage.abrirIndexedDbLab()),null);
    console.log('Homya Lab IndexedDB: concorrência em duas abas, reabertura, isolamento, tombstone e mudança de versão aprovados.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
