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
const args=process.argv.slice(2);
const mi=args.indexOf('--modulo');
const modulo=mi>=0?args[mi+1]:null;
const filtro=args.filter((a,i)=>!a.startsWith('--') && (mi<0 || i!==mi+1)).join(' ').toLowerCase();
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
const suites=lista.map(file=>{
  const caminho=rel(file), arquivos=[...(inverso.get(caminho)||[])].sort();
  const funcs=b.funcs.filter(f=>(f.testes||[]).includes(caminho));
  const modulos=[...new Set([...arquivos.map(a=>b.ix.codeMap[a]?.modulo),...funcs.map(f=>f.modulo)].filter(Boolean))].sort();
  return { arquivo:caminho, modulos, funcionalidades:funcs.map(f=>({id:f.id,nome:f.nome})), fontes:arquivos, casos:nomes(file), quandoUsar: (arquivos.length||funcs.length)?'Quando mudar uma fonte ligada ou o contrato de um módulo listado; confirmar dependências indiretas com impact.':'Revisar o código e contratos; sem ligação estática, nunca presumir dispensável.' };
}).sort((a,b)=>a.arquivo.localeCompare(b.arquivo));
const selecao=suites.filter(s=>(!modulo||s.modulos.includes(modulo))&&(!filtro||JSON.stringify(s).toLowerCase().includes(filtro)));
if(args.includes('--executar')){
  if(!modulo) throw Error('Use --modulo ID --executar');
  if(!selecao.length) throw Error('Sem suítes mapeadas; consultar impact e executar regressão se necessário');
  const x=spawnSync(process.execPath,[jest,'--runTestsByPath',...selecao.map(s=>s.arquivo)],{cwd:RAIZ,stdio:'inherit'});
  process.exitCode=x.status??1;
}else console.log(JSON.stringify({ totalSuites:suites.length, selecionadas:selecao.length, aviso:'Títulos estáticos podem incluir describe e expressões dinâmicas, não representam contagem de testes executados. Fontes são vínculos estáticos, não cobertura semântica.', suites:selecao },null,2));
