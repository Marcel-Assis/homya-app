/* Lê um arquivo TypeScript/JavaScript pelo AST do compilador e devolve o que o índice guarda:
   importações (com o caminho resolvido), símbolos de topo (e as funções internas dos componentes),
   faixas de linhas, complexidade aproximada, tabelas e funções do banco que cada símbolo toca e
   os nomes importados que ele usa (base dos "chamadores"). Nada é executado. */
const ts = require('typescript');
const path = require('path');
const { existe } = require('./base');

const EXTS = ['.ts', '.tsx', '.js', '.jsx', '.web.ts', '.web.tsx'];

/* '@/x' → src/x; './x' relativo ao arquivo; acerta a extensão e o index. Pacotes de fora ficam como estão. */
function resolver(de, spec) {
  let base;
  if (spec.startsWith('@/assets/')) base = 'assets/' + spec.slice(9);
  else if (spec.startsWith('@/')) base = 'src/' + spec.slice(2);
  else if (spec.startsWith('.')) base = path.posix.normalize(path.posix.join(path.posix.dirname(de), spec));
  else return { externo: spec };
  if (existe(base) && /\.[a-z]+$/.test(base)) return { arquivo: base };
  for (const e of EXTS) if (existe(base + e)) return { arquivo: base + e };
  for (const e of EXTS) if (existe(base + '/index' + e)) return { arquivo: base + '/index' + e };
  return { naoAchado: base };
}

const ehPascal = n => /^[A-Z][A-Za-z0-9]*$/.test(n);
const ehHook = n => /^use[A-Z0-9]/.test(n);

function tipoDe(nome, init, arquivo) {
  if (!init) return 'constante';
  let n = init;
  while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression?.(n))) n = n.expression;
  const ehFuncao = ts.isArrowFunction(n) || ts.isFunctionExpression(n);
  const ehEmbrulho = ts.isCallExpression(n) && /(memo|forwardRef|porItem)$/.test(n.expression.getText());
  if (ehHook(nome) && ehFuncao) return 'hook';
  if ((ehFuncao || ehEmbrulho) && ehPascal(nome) && /\.(t|j)sx$/.test(arquivo)) return 'componente';
  if (ehFuncao) return 'funcao';
  return 'constante';
}

const DECISOES = new Set([
  ts.SyntaxKind.IfStatement,
  ts.SyntaxKind.ConditionalExpression,
  ts.SyntaxKind.CaseClause,
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.CatchClause,
]);

/* Percorre um corpo e junta: complexidade (decisões + && || ??), nomes usados, tabelas, RPCs e funções de borda. */
function examinar(no, nomesConhecidos) {
  const r = { cx: 1, usa: new Set(), tabelas: new Map(), rpcs: new Set(), borda: new Set(), arquivos: new Set() };
  const arg0 = c => (c.arguments[0] && ts.isStringLiteralLike(c.arguments[0]) ? c.arguments[0].text : null);
  const andar = n => {
    if (DECISOES.has(n.kind)) r.cx++;
    if (ts.isBinaryExpression(n) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(n.operatorToken.kind)) r.cx++;
    if (ts.isIdentifier(n) && nomesConhecidos.has(n.text)) {
      const p = n.parent;
      const ehDeclaracao = p && (ts.isVariableDeclaration(p) || ts.isFunctionDeclaration(p) || ts.isImportSpecifier(p) || ts.isParameter(p)) && p.name === n;
      const ehPropriedade = p && ts.isPropertyAccessExpression(p) && p.name === n;
      if (!ehDeclaracao && !ehPropriedade) r.usa.add(n.text);
    }
    if (ts.isCallExpression(n)) {
      const callee = n.expression;
      const nome = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
      const a = arg0(n);
      if (a) {
        if (nome === 'gravarLinha') {
          const op = n.arguments[2];
          let k = 'grava';
          if (op && ts.isObjectLiteralExpression(op)) {
            const chaves = op.properties.map(p => (p.name && ts.isIdentifier(p.name) ? p.name.text : p.name?.getText?.() || '')).filter(Boolean);
            k = chaves.includes('del') ? 'exclui' : chaves.includes('patch') ? 'altera' : chaves.includes('ins') ? 'insere' : 'grava';
          }
          const s = r.tabelas.get(a) || new Set();
          s.add(k);
          r.tabelas.set(a, s);
        } else if (nome === 'chamarFuncao' || (nome === 'rpc' && ts.isPropertyAccessExpression(callee))) r.rpcs.add(a);
        else if (nome === 'from' && ts.isPropertyAccessExpression(callee) && /storage$/.test(callee.expression.getText())) r.arquivos.add(a);
        else if (nome === 'from' && ts.isPropertyAccessExpression(callee) && /^[a-z_]+$/.test(a)) {
          const s = r.tabelas.get(a) || new Set();
          s.add('le');
          r.tabelas.set(a, s);
        } else if (nome === 'invoke' && ts.isPropertyAccessExpression(callee)) r.borda.add(a);
      }
    }
    ts.forEachChild(n, andar);
  };
  andar(no);
  return r;
}

function analisarArquivo(arquivo, texto) {
  const tipoScript = /\.tsx$/.test(arquivo) ? ts.ScriptKind.TSX : /\.jsx?$/.test(arquivo) ? ts.ScriptKind.JSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, tipoScript);
  const linha = pos => sf.getLineAndCharacterOfPosition(pos).line + 1;

  const imports = [];
  const nomesImportados = new Map(); // nome local → { de, nome original }
  const exportados = new Set();
  let padrao = null;

  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)) {
      const spec = st.moduleSpecifier.text;
      const res = resolver(arquivo, spec);
      const soTipo = !!st.importClause?.isTypeOnly;
      const nomes = [];
      const c = st.importClause;
      if (c?.name) {
        nomes.push('default');
        if (res.arquivo) nomesImportados.set(c.name.text, { de: res.arquivo, nome: 'default' });
      }
      if (c?.namedBindings && ts.isNamedImports(c.namedBindings))
        for (const e of c.namedBindings.elements) {
          const original = (e.propertyName || e.name).text;
          nomes.push(original);
          if (res.arquivo && !(soTipo || e.isTypeOnly)) nomesImportados.set(e.name.text, { de: res.arquivo, nome: original });
        }
      if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings)) nomes.push('*');
      imports.push({ ...res, spec, nomes, soTipo });
    } else if (ts.isExportDeclaration(st)) {
      if (st.exportClause && ts.isNamedExports(st.exportClause)) for (const e of st.exportClause.elements) exportados.add((e.propertyName || e.name).text);
      if (st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier)) {
        const res = resolver(arquivo, st.moduleSpecifier.text);
        imports.push({ ...res, spec: st.moduleSpecifier.text, nomes: st.exportClause && ts.isNamedExports(st.exportClause) ? st.exportClause.elements.map(e => (e.propertyName || e.name).text) : ['*'], soTipo: !!st.isTypeOnly, reexporta: true });
      }
    } else if (ts.isExportAssignment(st)) {
      padrao = ts.isIdentifier(st.expression) ? st.expression.text : 'default';
    }
  }

  const temExport = n => !!ts.getModifiers?.(n)?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
  const temDefault = n => !!ts.getModifiers?.(n)?.some(m => m.kind === ts.SyntaxKind.DefaultKeyword);

  const simbolos = [];
  /* o comentário logo acima do símbolo (a primeira frase): é o "o que faz" escrito por quem programou */
  const comentario = no => {
    const rs = ts.getLeadingCommentRanges(texto, no.getFullStart()) || [];
    const c = rs.length ? texto.slice(rs[rs.length - 1].pos, rs[rs.length - 1].end) : '';
    const t = c.replace(/^\/\*+|\*+\/$|^\/\/+/g, '').replace(/\n\s*\*?\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return t ? t.slice(0, 200) : null;
  };
  const add = (nome, tipo, no, exp, corpo) => simbolos.push({ nome, tipo, de: linha(no.getStart(sf)), ate: linha(no.getEnd()), exp: !!exp, corpo, doc: comentario(no) });

  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st)) {
      const nome = st.name ? st.name.text : 'default';
      const tipo = ehHook(nome) ? 'hook' : ehPascal(nome) && /\.(t|j)sx$/.test(arquivo) ? 'componente' : 'funcao';
      add(nome, tipo, st, temExport(st), st);
      if (temDefault(st)) padrao = nome;
    } else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue;
        add(d.name.text, tipoDe(d.name.text, d.initializer, arquivo), st.declarationList.declarations.length === 1 ? st : d, temExport(st), d.initializer || d);
      }
    } else if (ts.isClassDeclaration(st) && st.name) add(st.name.text, 'classe', st, temExport(st), st);
    else if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st)) add(st.name.text, 'tipo', st, temExport(st), null);
    else if (ts.isEnumDeclaration(st)) add(st.name.text, 'enum', st, temExport(st), st);
  }
  for (const s of simbolos) if (exportados.has(s.nome) || s.nome === padrao) s.exp = true;

  /* funções internas de componentes e hooks grandes (const x = () => … no corpo), para achar o pedaço certo */
  const internas = [];
  for (const s of simbolos) {
    if (!s.corpo || !['componente', 'hook', 'funcao'].includes(s.tipo) || (s.ate - s.de < 40 && s.tipo !== 'hook')) continue; // hook: sempre (os membros são as gravações)
    let fn = s.corpo;
    if (ts.isVariableDeclaration?.(fn)) fn = fn.initializer;
    while (fn && ts.isCallExpression(fn) && fn.arguments[0]) fn = fn.arguments[0];
    const corpo = fn && fn.body && ts.isBlock(fn.body) ? fn.body : null;
    if (!corpo) continue;
    for (const st of corpo.statements) {
      if (ts.isVariableStatement(st))
        for (const d of st.declarationList.declarations) {
          if (!ts.isIdentifier(d.name) || !d.initializer) continue;
          /* const x = useCallback(() => …): o membro do hook (as gravações de useCompras, useDinheiro…) */
          const ini = d.initializer;
          if (ts.isCallExpression(ini) && ts.isIdentifier(ini.expression) && ini.expression.text === 'useCallback' && ini.arguments[0]) {
            internas.push({ nome: `${s.nome}.${d.name.text}`, tipo: 'interna', de: linha(st.getStart(sf)), ate: linha(st.getEnd()), exp: false, corpo: ini.arguments[0] });
            continue;
          }
          const t = tipoDe(d.name.text, d.initializer, arquivo);
          if (t === 'funcao' || t === 'componente' || t === 'hook') internas.push({ nome: `${s.nome}.${d.name.text}`, tipo: 'interna', de: linha(st.getStart(sf)), ate: linha(st.getEnd()), exp: false, corpo: d.initializer });
        }
      else if (ts.isFunctionDeclaration(st) && st.name) internas.push({ nome: `${s.nome}.${st.name.text}`, tipo: 'interna', de: linha(st.getStart(sf)), ate: linha(st.getEnd()), exp: false, corpo: st });
    }
  }

  const locais = new Set(simbolos.map(s => s.nome));
  const conhecidos = new Set([...nomesImportados.keys(), ...locais]);
  const saida = [];
  for (const s of [...simbolos, ...internas]) {
    const o = { nome: s.nome, tipo: s.tipo, de: s.de, ate: s.ate };
    if (s.exp) o.exp = true;
    if (s.doc) o.doc = s.doc;
    if (s.corpo) {
      const ex = examinar(s.corpo, conhecidos);
      if (ex.cx > 1) o.cx = ex.cx;
      const usa = [...ex.usa].filter(n => n !== s.nome && n !== s.nome.split('.')[0]);
      const ext = usa.filter(n => nomesImportados.has(n)).map(n => `${nomesImportados.get(n).de}#${nomesImportados.get(n).nome}`);
      const loc = usa.filter(n => !nomesImportados.has(n) && locais.has(n));
      if (ext.length) o.usa = ext.sort();
      if (loc.length) o.usaLocal = loc.sort();
      if (ex.tabelas.size) o.tabelas = Object.fromEntries([...ex.tabelas].sort().map(([t, k]) => [t, [...k].sort()]));
      if (ex.rpcs.size) o.rpcs = [...ex.rpcs].sort();
      if (ex.borda.size) o.borda = [...ex.borda].sort();
      if (ex.arquivos.size) o.storage = [...ex.arquivos].sort();
    }
    saida.push(o);
  }

  /* textos da interface: props de título/rótulo e texto solto no JSX (o que a pessoa lê na tela), com a linha */
  const textos = [];
  if (/\.(t|j)sx$/.test(arquivo) && arquivo.startsWith('src/')) {
    const PROPS = /^(titulo|tituloBarra|rotulo|nome|label|texto|frase|placeholder|accessibilityLabel|acao|vazio|detalhe|sub|title)$/;
    const andar = n => {
      if (ts.isJsxAttribute(n) && n.initializer && PROPS.test(n.name.getText())) {
        const v = ts.isStringLiteral(n.initializer) ? n.initializer.text : n.initializer.expression && ts.isStringLiteralLike(n.initializer.expression) ? n.initializer.expression.text : null;
        if (v && /[A-Za-zÀ-ú]{3}/.test(v)) textos.push([linha(n.getStart(sf)), v]);
      } else if (ts.isJsxText(n)) {
        const v = n.text.replace(/\s+/g, ' ').trim();
        if (v.length > 2 && /[A-Za-zÀ-ú]{3}/.test(v)) textos.push([linha(n.getStart(sf)), v]);
      }
      ts.forEachChild(n, andar);
    };
    andar(sf);
  }

  /* nomes de testes (describe/test/it) para o mapa de testes */
  const testes = [];
  if (/(__tests__|\.test\.)/.test(arquivo)) {
    const andar = n => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['describe', 'test', 'it'].includes(n.expression.text) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0]))
        testes.push({ t: n.expression.text, nome: n.arguments[0].text, l: linha(n.getStart(sf)) });
      ts.forEachChild(n, andar);
    };
    andar(sf);
  }

  /* comentário de abertura (a primeira frase), que costuma dizer o que o arquivo faz */
  const m = texto.match(/^\s*\/\*([\s\S]*?)\*\//);
  const resumo = m ? m[1].replace(/\s+/g, ' ').trim().split(/(?<=[.:])\s/)[0].slice(0, 220) : null;

  return { linhas: texto.split('\n').length, bytes: Buffer.byteLength(texto), imports, simbolos: saida, padrao, testes, resumo, textos };
}

module.exports = { analisarArquivo, resolver };
