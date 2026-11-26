#!/usr/bin/env node
/* Catálogo consultável das suítes Jest reais; títulos são evidência estática, não certificado de cobertura. */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');
const { base } = require('./lib/consulta');
const RAIZ = path.resolve(__dirname, '../..');
const rel = p => path.relative(RAIZ,p).split(path.sep).join('/');
const jest = path.join(RAIZ, 'node_modules/jest/bin/jest.js');
const executar = args => spawnSync(process.execPath,[jest,...args],{cwd:RAIZ,encoding:'utf8',maxBuffer:32*1024*1024});
function nomes(file) {
  const sf = ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  const itens = [];
  function visitar(n) {
    if (ts.isCallExpression(n)) {
      let e = n.expression;
      // Reconhece describe/test/it, inclusive modificadores .skip/.only/.each.
      if (ts.isCallExpression(e)) e = e.expression;
      const chamada = e.getText(sf);
      if (/^(describe|it|test)(\.(skip|only|todo|each|concurrent|failing))*$/.test(chamada)) {
        const a = n.arguments[0];
        if (a) {
          const literal = ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a);
          itens.push({ tipo: chamada, titulo: literal ? a.text : a.getText(sf), dinamico: !literal, linha: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1 });
        }
      }
    }
    ts.forEachChild(n,visitar);
  }
  visitar(sf);
  return itens;
}

/* A revisão manual é uma fonte única: não duplicar as descrições em JSON versionado.
   Hash Git blob calculado dos bytes locais, inclusive trabalho não commitado. */
const crypto = require('node:crypto');
function hashBlob(bytes) {
  return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
function lerRevisao(texto, documento) {
  const itens=[];
  for (const bloco of texto.split(/^## /m).slice(1)) {
    const h=bloco.split('\n')[0];
    if (!/^\d+\./.test(h)) continue;
    const m=h.match(/^\d+\.\s+(\S+\.test\.[tj]sx?)\s+—.*?(\d+)\s+caso/);
    const fonte=bloco.match(/\[Fonte\]\(\.\.\/\.\.\/\.\.\/(__tests__\/[^)]+)\)[^\n]*?\x60([a-f0-9]{40})\x60/);
    const uso=bloco.match(/^(?:\*\*)?Quando usar:(?:\*\*)?[ \t]*(.+)$/m);
    const lim=bloco.match(/^(?:\*\*)?Limites(?: críticos)?:(?:\*\*)?[ \t]*(.+)$/m);
    if (!m || !fonte || !uso || !lim || fonte[1]!=='__tests__/'+m[1] || lim.index<=uso.index)
      throw Error('Revisão semântica inválida: '+documento+' / '+h);
    const assercoes=bloco.slice(uso.index+uso[0].length,lim.index).trim();
    if (!assercoes || Number(m[2])<1) throw Error('Revisão vazia: '+documento+' / '+h);
    itens.push({arquivo:fonte[1], blob:fonte[2], casosDescritos:Number(m[2]), documento, quandoUsar:uso[1].trim(), assercoes, limites:bloco.slice(lim.index+lim[0].length).trim() ? lim[1].trim()+'\n'+bloco.slice(lim.index+lim[0].length).trim() : lim[1].trim()});
  }
  return itens;
}
function indexarRevisao() {
  const pasta=path.join(RAIZ,'docs/product/testes');
  const mapa=new Map();
  for (const nome of fs.readdirSync(pasta).filter(n=>/^\d{2}-.*\.md$/.test(n)).sort()) {
    const arq=path.join(pasta,nome);
    const itens=lerRevisao(fs.readFileSync(arq,'utf8'),rel(arq));
    if (!itens.length) throw Error('Lote sem revisão: '+nome);
    for (const item of itens) {
      if (mapa.has(item.arquivo)) throw Error('Suíte duplicada na revisão: '+item.arquivo);
      mapa.set(item.arquivo,item);
    }
  }
  return mapa;
}
function estadoRevisao(item, bytes) {
  if (!item) return {estado:'ausente'};
  const atual=hashBlob(bytes);
  return {...item, estado: atual===item.blob?'atual':'desatualizada', blobAtual:atual};
}

const args=process.argv.slice(2);
if (args.includes('--autoteste')) {
  const assert=require('node:assert/strict');
  const fixture=Buffer.from('');
  const hash='e69de29bb2d1d6434b8b29ae775ad8c2e48c5391';
  assert.equal(hashBlob(fixture),hash);
  const doc=['# Exemplo','## 1. a.test.ts — exemplo (2 casos)',
    '[Fonte](../../../__tests__/a.test.ts) · blob '+String.fromCharCode(96)+hash+String.fromCharCode(96)+'.',
    '', '**Quando usar:** contrato X.', '', '**Asserções:** 1. A. 2. B.', '', '**Limites:** Não prova Y.',
    '## Síntese','Ignorada.'].join('\n');
  const [item]=lerRevisao(doc,'exemplo.md');
  assert.equal(lerRevisao(doc,'exemplo.md').length,1);
  assert.equal(item.arquivo,'__tests__/a.test.ts');
  assert.equal(item.casosDescritos,2);
  assert.equal(item.quandoUsar,'contrato X.');
  assert.equal(item.limites,'Não prova Y.');
  assert.equal(estadoRevisao(item,fixture).estado,'atual');
  assert.equal(estadoRevisao(item,Buffer.from('alterado')).estado,'desatualizada');
  assert.equal(estadoRevisao(null,fixture).estado,'ausente');
  assert.throws(()=>lerRevisao(doc.replace('a.test.ts)','b.test.ts)'),'exemplo.md'),/inválida/);
  assert.throws(()=>lerRevisao(doc.replace('**Limites:**','sem limites'),'exemplo.md'),/inválida/);
  assert.equal(lerRevisao(doc.replace('**Limites:**','Limites críticos:'),'exemplo.md')[0].limites,'Não prova Y.');
  const mapa=indexarRevisao();
  assert.ok(mapa.size>0,'nenhum documento semântico');
  console.log('Catálogo semântico: parser, hash, revisão desatualizada, casos negativos e '+mapa.size+' registros reais conferidos.');
  process.exit(0);
}
const mi=args.indexOf('--modulo');
const modulo=mi>=0?args[mi+1]:null;
const ri=args.indexOf('--relatorio');
if (ri>=0 && (!args[ri+1] || args[ri+1].startsWith('--'))) throw Error('Informe o JSON do Jest após --relatorio');
const filtro=args.filter((a,i)=>!a.startsWith('--') && (mi<0 || i!==mi+1) && (ri<0 || i!==ri+1)).join(' ').toLowerCase();
const r=executar(['--listTests','--json','--runInBand']);
if(r.status!==0 || r.error) throw Error(r.error?.message || r.stderr || 'Jest não listou suítes');
const lista=JSON.parse(r.stdout);
if(!Array.isArray(lista) || !lista.length) throw Error('lista de suítes vazia ou inválida');
const b=base();
if(mi>=0 && !b.mods.some(m=>m.id===modulo)) throw Error('Módulo desconhecido: '+modulo);
const inverso=new Map();
for(const [arq,testes] of Object.entries(b.ix.testMap.porArquivo)) for(const teste of testes) {
  if(!inverso.has(teste)) inverso.set(teste,new Set());
  inverso.get(teste).add(arq);
}
const revisoes=indexarRevisao();
const suites=lista.map(file=>{
  const caminho=rel(file), arquivos=[...(inverso.get(caminho)||[])].sort();
  const funcs=b.funcs.filter(f=>(f.testes||[]).includes(caminho));
  const modulos=[...new Set([...arquivos.map(a=>b.ix.codeMap[a]?.modulo),...funcs.map(f=>f.modulo)].filter(Boolean))].sort();
  return { arquivo:caminho, modulos, funcionalidades:funcs.map(f=>({id:f.id,nome:f.nome})), fontes:arquivos, casos:nomes(file), revisao:estadoRevisao(revisoes.get(caminho),fs.readFileSync(file)), quandoUsar: (arquivos.length||funcs.length)?'Quando mudar uma fonte ligada ou o contrato de um módulo listado; confirmar dependências indiretas com impact.':'Revisar o código e contratos; sem ligação estática, nunca presumir dispensável.' };
}).sort((a,b)=>a.arquivo.localeCompare(b.arquivo));
const orfas=[...revisoes.keys()].filter(a=>!suites.some(s=>s.arquivo===a)).sort();
const resumoRevisao={atuais:suites.filter(s=>s.revisao.estado==='atual').length, ausentes:suites.filter(s=>s.revisao.estado==='ausente').map(s=>s.arquivo), desatualizadas:suites.filter(s=>s.revisao.estado==='desatualizada').map(s=>s.arquivo), orfas, casosDescritos:[...revisoes.values()].reduce((n,s)=>n+s.casosDescritos,0)};
if (ri>=0) {
  const j=JSON.parse(fs.readFileSync(args[ri+1],'utf8'));
  if (!Array.isArray(j.testResults) || !j.testResults.length) throw Error('Relatório Jest vazio ou inválido');
  const resultados=new Map();
  for (const t of j.testResults) {
    if (typeof t.name!=='string' || !Array.isArray(t.assertionResults)) throw Error('Suíte inválida no relatório Jest');
    const a=rel(path.resolve(RAIZ,t.name));
    if (resultados.has(a)) throw Error('Suíte repetida no relatório: '+a);
    const estados={};
    for (const c of t.assertionResults) estados[c.status]=(estados[c.status]||0)+1;
    resultados.set(a,{total:t.assertionResults.length, estados, status:t.status});
  }
  resumoRevisao.relatorio={suiteCompleta:suites.every(s=>resultados.has(s.arquivo))&&resultados.size===suites.length, divergencias:[], ausentes:suites.filter(s=>!resultados.has(s.arquivo)).map(s=>s.arquivo), extras:[...resultados.keys()].filter(a=>!suites.some(s=>s.arquivo===a))};
  for (const s of suites) {
    if (!resultados.has(s.arquivo)) continue;
    s.relatorio=resultados.get(s.arquivo);
    if (s.revisao.casosDescritos!==s.relatorio.total) resumoRevisao.relatorio.divergencias.push({arquivo:s.arquivo,descritos:s.revisao.casosDescritos??null,reportados:s.relatorio.total});
  }
}
if (args.includes('--conferir-revisao') && (resumoRevisao.ausentes.length || resumoRevisao.desatualizadas.length || orfas.length || (ri>=0 && (!resumoRevisao.relatorio.suiteCompleta || resumoRevisao.relatorio.divergencias.length)))) {
  console.error(JSON.stringify(resumoRevisao,null,2));
  process.exit(1);
}
const selecao=suites.filter(s=>(!modulo||s.modulos.includes(modulo))&&(!filtro||JSON.stringify(s).toLowerCase().includes(filtro)));
if(args.includes('--executar')){
  if(!modulo) throw Error('Use --modulo ID --executar');
  if(!selecao.length) throw Error('Sem suítes mapeadas; consultar impact e executar regressão se necessário');
  const x=spawnSync(process.execPath,[jest,'--runTestsByPath',...selecao.map(s=>s.arquivo)],{cwd:RAIZ,stdio:'inherit'});
  process.exitCode=x.status??1;
}else console.log(JSON.stringify({ totalSuites:suites.length, selecionadas:selecao.length, revisao:resumoRevisao, aviso:'Títulos estáticos podem incluir describe e expressões dinâmicas, não representam contagem de testes executados. Fontes são vínculos estáticos, não cobertura semântica. Revisões desatualizadas ou ausentes não são evidência vigente. Relatório opcional compara contagens, não certifica aprovação nem cobertura.', suites:selecao },null,2));
