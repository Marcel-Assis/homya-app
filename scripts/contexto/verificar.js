#!/usr/bin/env node
/* npm run verificar [-- arquivos…] [--tudo] [--max N]
   Uma chamada só para conferir uma mudança antes de enviar, com a saída mais curta possível (pedido do Gus, 24/11: economizar
   tokens das IAs). Verde = uma linha por passo. Vermelho = só os erros, até --max linhas por passo (padrão 12), com o total.
   Passos: tipos (tsc), lint dos arquivos mudados, testes relacionados aos arquivos mudados (jest --findRelatedTests) e, se mudou
   catálogo, documentação ou código, os erros do docs:check. Sem argumentos, os arquivos mudados vêm do git (contra origin/main e
   o que ainda não foi enviado). --tudo roda o lint e os testes inteiros (o CI faz isso uma vez por PR; aqui é raro). */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const RAIZ = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const tudo = args.includes('--tudo');
const iMax = args.indexOf('--max');
const MAX = iMax >= 0 ? Number(args[iMax + 1]) || 12 : 12;
const soArquivos = args.filter((a, i) => !a.startsWith('--') && !(iMax >= 0 && i === iMax + 1));

const roda = (cmd, a, opts = {}) => {
  const t = Date.now();
  const r = spawnSync(cmd, a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return { ok: r.status === 0, saida: `${r.stdout || ''}${r.stderr || ''}`, s: Math.round((Date.now() - t) / 100) / 10 };
};
const git = a => roda('git', a).saida.split('\n').map(x => x.trim()).filter(Boolean);

function mudados() {
  if (soArquivos.length) return soArquivos;
  const base = git(['merge-base', 'HEAD', 'origin/main'])[0];
  const l = new Set([...(base ? git(['diff', '--name-only', base]) : []), ...git(['diff', '--name-only']), ...git(['ls-files', '--others', '--exclude-standard'])]);
  return [...l].filter(p => fs.existsSync(path.join(RAIZ, p)));
}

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

const arqs = mudados();
const codigo = arqs.filter(p => /\.(tsx?|jsx?)$/.test(p) && /^(src|__tests__)\//.test(p));
/* as ferramentas de scripts/contexto são testadas por processo filho (sem import), então o teste delas entra pelo nome */
const paraTestes = [...codigo, ...(arqs.some(p => /^scripts\/contexto\//.test(p)) && !codigo.includes('__tests__/contexto.test.ts') ? ['__tests__/contexto.test.ts'] : [])];
const bin = n => path.join(RAIZ, 'node_modules/.bin', n);

/* 1. tipos: o projeto inteiro (um erro de tipo aparece longe de onde se mexeu), com cache incremental */
{
  const r = roda(bin('tsc'), ['--noEmit', '--pretty', 'false', '--incremental', '--tsBuildInfoFile', path.join(os.tmpdir(), 'homya-tsc.tsbuildinfo')]);
  const erros = r.saida.split('\n').filter(l => /error TS\d+/.test(l)).map(l => l.replace(/\s+/g, ' ').slice(0, 220));
  passo('tipos', r.ok, r.s, erros);
}

/* 2. lint: só os arquivos de código mudados (ou tudo com --tudo); a saída em JSON vira "arquivo:linha regra" */
if (tudo || codigo.length) {
  const r = roda(bin('eslint'), ['-f', 'json', ...(tudo ? ['src', '__tests__'] : codigo)]);
  let erros = [];
  try {
    for (const f of JSON.parse(r.saida.slice(r.saida.indexOf('['))))
      for (const m of f.messages) erros.push(`${path.relative(RAIZ, f.filePath)}:${m.line} ${m.ruleId || ''} ${m.message}`.slice(0, 220));
  } catch {
    erros = r.ok ? [] : r.saida.split('\n').filter(Boolean).slice(0, MAX);
  }
  passo(`lint (${tudo ? 'tudo' : `${codigo.length} arquivo(s)`})`, r.ok && !erros.length, r.s, erros);
} else linhas.push('· lint: nenhum arquivo de código mudou');

/* 3. testes: só os relacionados aos arquivos mudados; da falha, o nome do teste e as primeiras linhas da mensagem */
if (tudo || paraTestes.length) {
  const out = path.join(os.tmpdir(), `homya-jest-${process.pid}.json`);
  const r = roda(bin('jest'), [...(tudo ? [] : ['--findRelatedTests', ...paraTestes]), '--silent', '--json', '--outputFile', out, '--passWithNoTests']);
  const erros = [];
  let n = '?';
  try {
    const j = JSON.parse(fs.readFileSync(out, 'utf8'));
    n = `${j.numPassedTests}/${j.numTotalTests}`;
    for (const s of j.testResults)
      for (const t of s.assertionResults.filter(x => x.status === 'failed'))
        erros.push(`${path.relative(RAIZ, s.name)} › ${t.fullName}: ${String(t.failureMessages[0] || '').replace(/\u001b\[\d+m/g, '').split('\n').filter(l => l.trim() && !/^\s+at |Error name:/.test(l)).slice(0, 3).join(' | ').slice(0, 300)}`);
    for (const s of j.testResults.filter(x => x.status === 'failed' && !x.assertionResults.some(a => a.status === 'failed')))
      erros.push(`${path.relative(RAIZ, s.name)}: ${String(s.message || '').replace(/\u001b\[\d+m/g, '').split('\n').filter(Boolean).slice(0, 2).join(' | ').slice(0, 240)}`);
    fs.rmSync(out, { force: true });
  } catch {
    if (!r.ok) erros.push(...r.saida.split('\n').filter(Boolean).slice(-MAX));
  }
  passo(`testes relacionados (${n})`, r.ok && !erros.length, r.s, erros);
} else linhas.push('· testes: nenhum arquivo de código mudou');

/* 4. documentação: os erros do docs:check (os avisos só contados), quando mudou código, catálogo ou documento */
if (arqs.some(p => /^(src|docs|scripts\/contexto|__tests__)\//.test(p) || /\.md$/.test(p))) {
  const r = roda(process.execPath, [path.join(RAIZ, 'scripts/contexto/checar-docs.js'), '--json']);
  let erros = [];
  try {
    const j = JSON.parse(r.saida.slice(r.saida.indexOf('{')));
    erros = j.erros.map(e => `[${e.tipo}] ${e.onde}: ${e.msg}`.slice(0, 240));
  } catch {
    erros = r.ok ? [] : r.saida.split('\n').filter(Boolean).slice(0, MAX);
  }
  passo('docs:check', !erros.length, r.s, erros);
}

console.log(`${arqs.length} arquivo(s) mudado(s)\n${linhas.join('\n')}`);
process.exitCode = falhou ? 1 : 0;
