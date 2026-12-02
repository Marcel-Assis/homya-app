#!/usr/bin/env node
/* npm run verificar [-- arquivos…] [--tudo] [--max N]
   Uma chamada só para conferir uma mudança antes de enviar, com a saída mais curta possível (pedido do Gus, 24/11: economizar
   tokens das IAs). Verde = uma linha por passo. Vermelho = só os erros, até --max linhas por passo (padrão 12), com o total.
   Passos: tipos (tsc), lint dos arquivos mudados, testes relacionados aos arquivos mudados (jest --findRelatedTests) e, se mudou
   catálogo, documentação ou código, os erros do docs:check. Sem argumentos, os arquivos mudados vêm do git (contra origin/main e
   o que ainda não foi enviado). --tudo roda o lint e os testes inteiros (o CI faz isso uma vez por PR; aqui é raro).
   Falha ao iniciar, saída vazia ou ilegível nunca vira verde (lib/verificacao.js, testada em __tests__/contexto.test.ts).
   Seleção vazia recorre à suíte inteira; documento puro dispensa TypeScript. Não substitui o CI final. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const V = require('./lib/verificacao');

const RAIZ = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
let tudo = args.includes('--tudo');
const P = require('./plano-ci');
const iMax = args.indexOf('--max');
const MAX = iMax >= 0 ? Number(args[iMax + 1]) || 12 : 12;
const soArquivos = args.filter((a, i) => !a.startsWith('--') && !(iMax >= 0 && i === iMax + 1));

const roda = (cmd, a, opts = {}) => {
  const t = Date.now();
  const r = spawnSync(cmd, a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return {
    ok: !r.error && r.status === 0, status: r.status, erro: r.error && r.error.message,
    saida: `${r.stdout || ''}${r.stderr || ''}`, s: Math.round((Date.now() - t) / 100) / 10,
  };
};
const git = a => {
  const r = roda('git', a);
  return { ok: r.ok, linhas: r.saida.split('\n').map(x => x.trim()).filter(Boolean) };
};

let falhou = false;
const linhas = [];
const passo = (nome, ok, s, detalhe = [], total = detalhe.length) => {
  linhas.push(`${ok ? '✓' : '✗'} ${nome} (${s} s)${ok ? '' : `: ${total} problema(s)`}`);
  if (!ok) {
    falhou = true;
    detalhe.slice(0, MAX).forEach(d => linhas.push(`  ${d}`));
    if (total > MAX) linhas.push(`  … +${total - MAX} (use --max ${total})`);
  }
};

let plano;
try {
  const alteracoes = soArquivos.length
    ? soArquivos.map(p => ({ path: p, status: fs.existsSync(path.join(RAIZ, p)) ? 'M' : 'D' }))
    : P.coletar(process.env.HOMYA_CI_BASE || 'origin/main', process.env.HOMYA_CI !== '1');
  plano = P.classificar(alteracoes, { tudo });
} catch (e) {
  plano = P.classificar([], { incerto: true });
  plano.motivo += ': ' + e.message;
}
console.log('Plano: ' + plano.modo + ' — ' + plano.motivo);
if (plano.modo === 'nenhum') process.exit(0);
tudo = plano.modo === 'completo';
const arqs = plano.arquivos.filter(p => fs.existsSync(path.join(RAIZ, p)));
const codigo = arqs.filter(p => /\.(tsx?|jsx?)$/.test(p) && /^(src|__tests__)\//.test(p));
/* as ferramentas de scripts/contexto são testadas por processo filho (sem import), então o teste delas entra pelo nome */
const paraTestes = [...codigo, ...(arqs.some(p => /^scripts\/contexto\//.test(p)) && !codigo.includes('__tests__/contexto.test.ts') ? ['__tests__/contexto.test.ts'] : [])];
const bin = n => path.join(RAIZ, 'node_modules/.bin', n);

/* Descobrir por arquivo antes de unir seleções: uma alteração sem testes não pode
   ser mascarada por outra que tem testes. Complementos só adicionam suítes. */
let selecao = [];
if (plano.modo === 'seletivo') {
  try {
    if (!paraTestes.length || paraTestes.length > 4) throw Error('zero ou mais de quatro sementes; regressão conservadora');
    for (const arquivo of paraTestes) {
      const r = spawnSync(bin('jest'), ['--findRelatedTests', arquivo, '--listTests', '--json', '--runInBand', '--passWithNoTests'], {cwd: RAIZ, encoding:'utf8', maxBuffer:32*1024*1024});
      if (r.error || r.status !== 0) throw Error('descoberta Jest falhou: '+arquivo);
      const achados = JSON.parse(r.stdout);
      if (!Array.isArray(achados) || !achados.length) throw Error('sem testes relacionados: '+arquivo);
      selecao.push(...achados);
    }
    selecao.push(...plano.complementos.testes.map(a=>path.join(RAIZ,a)));
    selecao = [...new Set(selecao)].sort();
    if (selecao.some(a=>typeof a !== 'string' || !path.isAbsolute(a) || !path.relative(RAIZ,a).split(path.sep).join('/').startsWith('__tests__/') || !fs.existsSync(a))) throw Error('suíte descoberta ou complementar inválida');
    console.log('Seleção: '+selecao.length+' suíte(s); grupos complementares: '+(plano.complementos.grupos.join(', ')||'nenhum'));
  } catch(e) {
    tudo=true;
    selecao=[];
    console.log('Fallback para regressão completa: '+e.message);
  }
}

/* Estudo isolado: mesma suíte nativa do CI; sem npm/Expo para alterações só do protótipo. */
if (plano.prototipo || tudo) {
  const pasta = 'prototipos/homya-2/primeira-fatia/';
  for (const argumentos of [['--check',pasta+'interface.mjs'],['--test',pasta+'modelo.test.mjs']]) {
    const r = roda(process.execPath, argumentos);
    passo('protótipo: '+argumentos[0], r.ok, r.s, r.ok ? [] : [r.erro || r.saida || 'Falha sem saída']);
  }
}
if (plano.modo === 'prototipo' && !plano.docs) {
  console.log(linhas.join('\n')); process.exit(falhou ? 1 : 0);
}
/* Sincronizar antes de Jest e docs:check, inclusive em execução local. */
if (plano.docs || tudo || paraTestes.includes('__tests__/contexto.test.ts')) {
  for (const script of ['indexar.js', 'gerar-docs.js']) {
    const r = roda(process.execPath, [path.join(RAIZ, 'scripts/contexto', script)]);
    passo(script, r.ok, r.s, r.ok ? [] : [r.erro || r.saida || 'Falha sem saída']);
    if (!r.ok) { console.error(linhas.join('\n')); process.exit(1); }
  }
}

/* 1. tipos: o projeto inteiro, exceto alterações exclusivamente documentais */
if (plano.modo !== 'documental' && plano.modo !== 'prototipo') {
  const r = roda(bin('tsc'), ['--noEmit', '--pretty', 'false', '--incremental', '--tsBuildInfoFile', path.join(os.tmpdir(), 'homya-tsc.tsbuildinfo')]);
  const v = V.lerTipos(r);
  passo('tipos', v.ok, r.s, v.erros);
}

/* 2. lint: só os arquivos de código mudados (ou tudo com --tudo); a saída em JSON vira "arquivo:linha regra" */
if (tudo || codigo.length) {
  const r = roda(bin('eslint'), ['-f', 'json', ...(tudo ? ['src', '__tests__'] : codigo)]);
  const v = V.lerLint(r, RAIZ);
  passo(`lint (${tudo ? 'tudo' : `${codigo.length} arquivo(s)`})`, v.ok, r.s, v.erros);
} else linhas.push('· lint: nenhum arquivo de código mudou');

/* 3. testes: só os relacionados aos arquivos mudados; da falha, o nome do teste e as primeiras linhas da mensagem */
if (tudo || paraTestes.length) {
  const out = path.join(os.tmpdir(), `homya-jest-${process.pid}.json`);
  fs.rmSync(out, { force: true });
  const r = roda(bin('jest'), [...(tudo ? ['--ci'] : ['--ci', '--runTestsByPath', ...selecao]), '--silent', '--json', '--outputFile', out]);
  let j = null;
  try {
    j = JSON.parse(fs.readFileSync(out, 'utf8'));
  } catch {
    j = null;
  }
  fs.rmSync(out, { force: true });
  const v = V.lerJest(r, j, RAIZ);
  if (v.nenhum && v.ok && !tudo) {
    linhas.push('· seleção sem testes: fallback para toda a suíte');
    const rr = roda(bin('jest'), ['--ci', '--silent', '--json', '--outputFile', out]);
    let jj = null;
    try { jj = JSON.parse(fs.readFileSync(out, 'utf8')); } catch {}
    fs.rmSync(out, { force: true });
    const vv = V.lerJest(rr, jj, RAIZ);
    passo('regressão fallback (' + vv.n + ')', vv.ok && !vv.nenhum, rr.s, vv.nenhum ? ['suíte vazia'] : vv.erros);
  } else passo('testes (' + v.n + ')', v.ok && !v.nenhum, r.s, v.nenhum ? ['suíte vazia'] : v.erros);
} else linhas.push('· testes: nenhum arquivo de código mudou');

/* 4. documentação: os erros do docs:check (os avisos só contados), quando mudou código, catálogo ou documento */
if (plano.docs) {
  const r = roda(process.execPath, [path.join(RAIZ, 'scripts/contexto/checar-docs.js'), '--json']);
  const v = V.lerDocs(r);
  passo('docs:check', v.ok, r.s, v.erros);
}

console.log(`${tudo ? 'tudo' : `${arqs.length} arquivo(s) mudado(s)`}\n${linhas.join('\n')}`);
process.exitCode = falhou ? 1 : 0;
