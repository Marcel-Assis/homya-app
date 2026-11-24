/* Monta os índices do código a partir do AST (sem executar o app) e dos catálogos semânticos:
   CODE-MAP (arquivos e símbolos), DEPENDENCIES (quem importa quem, módulos, ciclos), TEST-MAP,
   ROUTES, DB-MAP (tabelas e funções do banco e quem as usa) e FEATURE-MAP (funcionalidades ↔ código).
   A saída é determinística (sem data nem hora), para o CI poder conferir se está em dia. */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const B = require('./base');
const { analisarArquivo } = require('./analisar');

const CODIGO = /\.(ts|tsx|js|jsx|cjs|mjs)$/;
const PASTAS_CODIGO = /^(src|__tests__|testes-web|scripts|plugins)\//;
const ehTeste = p => /^__tests__\//.test(p) && !/^__tests__\/apoio\//.test(p);

function rotaDe(p) {
  if (!p.startsWith('src/app/')) return null;
  let r = p.slice('src/app'.length).replace(/\.(tsx?|jsx?)$/, '');
  const layout = /\/_layout$/.test(r);
  r = r.replace(/\/\([^/]+\)/g, '').replace(/\/index$/, '').replace(/\/_layout$/, '');
  return { rota: r || '/', layout };
}

/* Tabelas, colunas e funções do banco a partir dos tipos gerados (src/dados/banco.tipos.ts). */
function bancoDosTipos() {
  const p = 'src/dados/banco.tipos.ts';
  if (!B.existe(p)) return { tabelas: {}, funcoes: {} };
  const sf = ts.createSourceFile(p, B.lerTexto(p), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const membros = n => (n && ts.isTypeLiteralNode(n) ? n.members.filter(ts.isPropertySignature) : []);
  const prop = (n, nome) => membros(n).find(m => m.name.getText() === nome)?.type;
  let publico = null;
  sf.forEachChild(n => {
    if (ts.isTypeAliasDeclaration(n) && n.name.text === 'Database') publico = prop(n.type, 'public');
  });
  const tabelas = {};
  for (const t of membros(prop(publico, 'Tables'))) {
    const row = prop(t.type, 'Row');
    tabelas[t.name.getText()] = { colunas: membros(row).map(m => m.name.getText()) };
  }
  for (const t of membros(prop(publico, 'Views'))) tabelas[t.name.getText()] = { visao: true, colunas: membros(prop(t.type, 'Row')).map(m => m.name.getText()) };
  const funcoes = {};
  for (const f of membros(prop(publico, 'Functions'))) {
    let tipo = f.type;
    const args = tipo && ts.isUnionTypeNode(tipo) ? tipo.types.flatMap(u => membros(prop(u, 'Args')).map(m => m.name.getText())) : membros(prop(tipo, 'Args')).map(m => m.name.getText());
    funcoes[f.name.getText()] = { args: [...new Set(args)] };
  }
  return { tabelas, funcoes };
}

/* Tarjan: componentes fortemente conexos com mais de um arquivo = ciclos de importação. */
function ciclos(grafo) {
  let i = 0;
  const idx = new Map(), low = new Map(), pilha = [], naPilha = new Set(), out = [];
  const visitar = v => {
    idx.set(v, i);
    low.set(v, i);
    i++;
    pilha.push(v);
    naPilha.add(v);
    for (const w of grafo[v] || []) {
      if (!idx.has(w)) {
        visitar(w);
        low.set(v, Math.min(low.get(v), low.get(w)));
      } else if (naPilha.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) {
      const c = [];
      let w;
      do {
        w = pilha.pop();
        naPilha.delete(w);
        c.push(w);
      } while (w !== v);
      if (c.length > 1) out.push(c.sort());
    }
  };
  for (const v of Object.keys(grafo).sort()) if (!idx.has(v)) visitar(v);
  return out.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
}

function lerCatalogo(pasta, chave) {
  const itens = [];
  for (const f of B.arquivosYaml(pasta)) {
    let doc;
    try {
      doc = B.lerYaml(f);
    } catch (e) {
      itens.push({ __erro: `${f}: ${e.message.split('\n')[0]}` });
      continue;
    }
    /* campos do topo do arquivo (modulo, verificado_em) valem para cada item que não os repete */
    const topo = {};
    for (const k of ['modulo', 'verificado_em']) if (doc && doc[k] !== undefined) topo[k] = doc[k];
    for (const it of (doc && doc[chave]) || []) itens.push({ ...topo, ...it, __arquivo: f });
  }
  return itens;
}

function montar() {
  const mods = B.modulos();
  const todos = B.arquivosDoRepo().filter(p => CODIGO.test(p) && PASTAS_CODIGO.test(p) && !/\.d\.ts$/.test(p));
  const analise = {};
  for (const p of todos.sort()) analise[p] = analisarArquivo(p, B.lerTexto(p));

  /* CODE-MAP */
  const codeMap = {};
  for (const [p, a] of Object.entries(analise)) {
    const r = rotaDe(p);
    codeMap[p] = { modulo: B.moduloDe(p, mods), linhas: a.linhas, bytes: a.bytes, ...(a.resumo ? { resumo: a.resumo } : {}), ...(r ? { rota: r.rota, layout: r.layout || undefined } : {}), ...(a.padrao ? { padrao: a.padrao } : {}), simbolos: a.simbolos };
  }

  /* DEPENDENCIES */
  const dep = {};
  const grafo = {};
  for (const [p, a] of Object.entries(analise)) {
    const internos = a.imports.filter(i => i.arquivo);
    dep[p] = {
      importa: [...new Set(internos.map(i => i.arquivo))].sort(),
      soTipos: [...new Set(internos.filter(i => i.soTipo).map(i => i.arquivo))].sort(),
      externos: [...new Set(a.imports.filter(i => i.externo).map(i => i.externo.split('/').slice(0, i.externo.startsWith('@') ? 2 : 1).join('/')))].sort(),
      naoAchados: a.imports.filter(i => i.naoAchado).map(i => i.spec),
      /* arquivos que este reexporta (o barril index.ts): o impacto por símbolo precisa seguir por aqui */
      reexporta: [...new Set(internos.filter(i => i.reexporta).map(i => i.arquivo))].sort(),
      importadoPor: [],
    };
    grafo[p] = [...new Set(internos.filter(i => !i.soTipo && !/^__tests__/.test(p)).map(i => i.arquivo))];
  }
  for (const [p, d] of Object.entries(dep)) for (const q of d.importa) if (dep[q]) dep[q].importadoPor.push(p);
  for (const d of Object.values(dep)) d.importadoPor.sort();
  for (const d of Object.values(dep)) for (const k of ['soTipos', 'externos', 'naoAchados', 'reexporta']) if (!d[k].length) delete d[k];
  const modGrafo = {};
  for (const [p, d] of Object.entries(dep)) {
    const m = codeMap[p].modulo || '?';
    if (m === 'testes') continue;
    for (const q of d.importa) {
      const n = codeMap[q]?.modulo || '?';
      if (n === m) continue;
      modGrafo[m] = modGrafo[m] || {};
      modGrafo[m][n] = (modGrafo[m][n] || 0) + 1;
    }
  }
  const ciclosArquivos = ciclos(Object.fromEntries(Object.entries(grafo).filter(([p]) => p.startsWith('src/'))));
  const ciclosModulos = ciclos(Object.fromEntries(Object.entries(modGrafo).map(([m, ds]) => [m, Object.keys(ds)])));

  /* chamadores: quem usa cada símbolo exportado (pelo nome importado) */
  const chamadores = {};
  for (const [p, c] of Object.entries(codeMap))
    for (const s of c.simbolos)
      for (const u of s.usa || []) {
        chamadores[u] = chamadores[u] || [];
        chamadores[u].push(`${p}#${s.nome}`);
      }
  for (const k of Object.keys(chamadores)) chamadores[k] = [...new Set(chamadores[k])].sort();

  /* TEST-MAP: o que cada teste importa (direto) e, ao contrário, os testes de cada arquivo */
  const testes = {};
  const porArquivo = {};
  for (const [p, a] of Object.entries(analise)) {
    if (!ehTeste(p)) continue;
    const cobre = [...new Set(a.imports.filter(i => i.arquivo && i.arquivo.startsWith('src/')).map(i => i.arquivo))].sort();
    const simbolos = [...new Set(a.imports.filter(i => i.arquivo && i.arquivo.startsWith('src/')).flatMap(i => i.nomes.map(n => `${i.arquivo}#${n}`)))].sort();
    testes[p] = { cobre, simbolos, casos: a.testes.filter(t => t.t !== 'describe').length, grupos: a.testes.filter(t => t.t === 'describe').map(t => t.nome) };
    for (const q of cobre) (porArquivo[q] = porArquivo[q] || []).push(p);
  }
  for (const k of Object.keys(porArquivo)) porArquivo[k].sort();

  /* ROUTES */
  const rotas = {};
  for (const [p, c] of Object.entries(codeMap)) if (c.rota !== undefined) rotas[p] = { rota: c.rota, layout: !!c.layout, modulo: c.modulo, componente: c.padrao || null, importa: dep[p].importa.filter(q => q.startsWith('src/components') || q.startsWith('src/app')) };

  /* DB-MAP */
  const banco = bancoDosTipos();
  const usoTabela = {}, usoFuncao = {}, usoBorda = {}, usoStorage = {};
  for (const [p, c] of Object.entries(codeMap)) {
    if (!p.startsWith('src/')) continue;
    for (const s of c.simbolos) {
      for (const [t, ops] of Object.entries(s.tabelas || {})) (usoTabela[t] = usoTabela[t] || []).push(`${p}#${s.nome} (${ops.join(',')})`);
      for (const f of s.rpcs || []) (usoFuncao[f] = usoFuncao[f] || []).push(`${p}#${s.nome}`);
      for (const f of s.borda || []) (usoBorda[f] = usoBorda[f] || []).push(`${p}#${s.nome}`);
      for (const f of s.storage || []) (usoStorage[f] = usoStorage[f] || []).push(`${p}#${s.nome}`);
    }
  }
  const dbMap = { fonte: 'src/dados/banco.tipos.ts (tipos gerados) + chamadas gravarLinha/chamarFuncao/.from/.rpc/.invoke/storage.from no código', tabelas: {}, funcoes: {}, bordaEdge: {}, storage: {} };
  for (const f of Object.keys(usoStorage).sort()) dbMap.storage[f] = { usadoPor: [...new Set(usoStorage[f])].sort() };
  for (const t of [...new Set([...Object.keys(banco.tabelas), ...Object.keys(usoTabela)])].sort())
    dbMap.tabelas[t] = { ...(banco.tabelas[t] || { foraDosTipos: true }), usadoPor: (usoTabela[t] || []).sort() };
  for (const f of [...new Set([...Object.keys(banco.funcoes), ...Object.keys(usoFuncao)])].sort())
    dbMap.funcoes[f] = { ...(banco.funcoes[f] || { foraDosTipos: true }), usadoPor: (usoFuncao[f] || []).sort() };
  for (const f of Object.keys(usoBorda).sort()) dbMap.bordaEdge[f] = { usadoPor: usoBorda[f].sort() };

  /* FEATURE-MAP: os catálogos semânticos ligados ao código */
  const funcs = lerCatalogo(path.join(B.PASTA_CATALOGOS, 'funcionalidades'), 'funcionalidades');
  const featureMap = {};
  for (const f of funcs) {
    if (f.__erro || !f.id) continue;
    const arquivos = [...new Set([...(f.arquivos || []), ...(f.simbolos || []).map(s => s.split('#')[0])])].sort();
    const tst = [...new Set([...(f.testes || []), ...arquivos.flatMap(a => porArquivo[a] || [])])].sort();
    featureMap[f.id] = { nome: f.nome, modulo: f.modulo, catalogo: f.__arquivo, arquivos, simbolos: (f.simbolos || []).slice().sort(), testes: tst, integracoes: [...(f.integracoes || [])], problemas: f.problemas || [] };
  }
  /* integração ↔ funcionalidade: a lista explícita da funcionalidade, ou um símbolo em comum */
  for (const it of lerCatalogo(B.PASTA_CATALOGOS, 'integracoes')) {
    const seus = new Set(it.simbolos || []);
    for (const fm of Object.values(featureMap)) if (!fm.integracoes.includes(it.id) && fm.simbolos.some(s => seus.has(s))) fm.integracoes.push(it.id);
  }
  for (const fm of Object.values(featureMap)) fm.integracoes.sort();

  const textos = {};
  for (const [p, a] of Object.entries(analise)) if (a.textos && a.textos.length) textos[p] = a.textos;
  return { textos, codeMap, dep: { arquivos: dep, modulos: modGrafo, ciclos: { arquivos: ciclosArquivos, modulos: ciclosModulos } }, chamadores, testMap: { testes, porArquivo }, rotas, dbMap, featureMap };
}

/* JSON com uma entrada de topo por linha: diffs legíveis e conflitos fáceis de refazer (npm run index). */
function escrever(nome, obj) {
  const linhas = Object.entries(obj).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  const txt = `{\n${linhas.join(',\n')}\n}\n`;
  fs.mkdirSync(B.PASTA_INDICE, { recursive: true });
  fs.writeFileSync(path.join(B.PASTA_INDICE, nome), txt);
  return txt;
}

const NOMES = ['CODE-MAP.json', 'DEPENDENCIES.json', 'CALLERS.json', 'TEST-MAP.json', 'ROUTES.json', 'DB-MAP.json', 'FEATURE-MAP.json', 'UI-TEXT.json'];
function conteudos(ix) {
  return {
    'CODE-MAP.json': ix.codeMap,
    'DEPENDENCIES.json': { modulos: ix.dep.modulos, ciclos: ix.dep.ciclos, arquivos: ix.dep.arquivos },
    'CALLERS.json': ix.chamadores,
    'TEST-MAP.json': { porArquivo: ix.testMap.porArquivo, testes: ix.testMap.testes },
    'ROUTES.json': ix.rotas,
    'DB-MAP.json': { fonte: ix.dbMap.fonte, tabelas: ix.dbMap.tabelas, funcoes: ix.dbMap.funcoes, bordaEdge: ix.dbMap.bordaEdge, storage: ix.dbMap.storage },
    'UI-TEXT.json': ix.textos,
    'FEATURE-MAP.json': ix.featureMap,
  };
}

/* Carrega o índice salvo; se faltar (ou o código mudou depois dele), monta em memória. */
let cache = null;
function carregar({ fresco = false } = {}) {
  if (cache) return cache;
  const salvos = NOMES.every(n => fs.existsSync(path.join(B.PASTA_INDICE, n)));
  if (!fresco && salvos) {
    const ler = n => JSON.parse(fs.readFileSync(path.join(B.PASTA_INDICE, n), 'utf8'));
    const d = ler('DEPENDENCIES.json');
    const t = ler('TEST-MAP.json');
    cache = { codeMap: ler('CODE-MAP.json'), dep: { modulos: d.modulos, ciclos: d.ciclos, arquivos: d.arquivos }, chamadores: ler('CALLERS.json'), testMap: t, rotas: ler('ROUTES.json'), dbMap: ler('DB-MAP.json'), featureMap: ler('FEATURE-MAP.json'), textos: ler('UI-TEXT.json'), salvo: true };
  } else cache = { ...montar(), salvo: false };
  return cache;
}

module.exports = { montar, escrever, conteudos, carregar, NOMES, lerCatalogo, rotaDe };
