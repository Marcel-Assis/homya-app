#!/usr/bin/env node
/* npm run verificar [-- arquivos…] [--tudo] [--max N]
   Uma chamada só para conferir uma mudança antes de enviar, com a saída mais curta possível (pedido do Gus, 24/11: economizar
   tokens das IAs). Verde = uma linha por passo. Vermelho = só os erros, até --max linhas por passo (padrão 12), com o total.
   Passos: tipos (tsc), lint dos arquivos mudados, testes relacionados aos arquivos mudados (jest --findRelatedTests) e, se mudou
   catálogo, documentação ou código, os erros do docs:check. Sem argumentos, os arquivos mudados vêm do git (contra origin/main e
   o que ainda não foi enviado). --tudo roda o lint e os testes inteiros (o CI faz isso uma vez por PR; aqui é raro).
   Falha ao iniciar, saída vazia ou ilegível nunca vira verde (lib/verificacao.js, testada em __tests__/contexto.test.ts).
   "nenhum teste relacionado" é dito à parte: não é cobertura. Não substitui o CI Testes no SHA final antes do merge. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const V = require('./lib/verificacao');

const RAIZ = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const tudo = args.includes('--tudo');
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

let arqs = soArquivos;
if (!soArquivos.length && !tudo) {
  const m = V.arquivosMudados(git);
  if (m.erro) {
    console.log(`✗ arquivos mudados: ${m.erro}`);
    process.exit(1);
  }
  arqs = m.arquivos;
}
arqs = arqs.filter(p => fs.existsSync(path.join(RAIZ, p)));
const codigo = arqs.filter(p => /\.(tsx?|jsx?)$/.test(p) && /^(src|__tests__)\//.test(p));
/* as ferramentas de scripts/contexto são testadas por processo filho (sem import), então o teste delas entra pelo nome */
const paraTestes = [...codigo, ...(arqs.some(p => /^scripts\/contexto\//.test(p)) && !codigo.includes('__tests__/contexto.test.ts') ? ['__tests__/contexto.test.ts'] : [])];
const bin = n => path.join(RAIZ, 'node_modules/.bin', n);

/* 1. tipos: o projeto inteiro (um erro de tipo aparece longe de onde se mexeu), com cache incremental */
{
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
  const r = roda(bin('jest'), [...(tudo ? [] : ['--findRelatedTests', ...paraTestes]), '--silent', '--json', '--outputFile', out, '--passWithNoTests']);
  let j = null;
  try {
    j = JSON.parse(fs.readFileSync(out, 'utf8'));
  } catch {
    j = null;
  }
  fs.rmSync(out, { force: true });
  const v = V.lerJest(r, j, RAIZ);
  if (v.nenhum && v.ok) linhas.push(`· testes: nenhum teste relacionado aos ${paraTestes.length} arquivo(s) (não é cobertura; o CI roda a suíte)`);
  else passo(`testes relacionados (${v.n})`, v.ok, r.s, v.erros);
} else linhas.push('· testes: nenhum arquivo de código mudou');

/* 4. documentação: os erros do docs:check (os avisos só contados), quando mudou código, catálogo ou documento */
if (tudo || arqs.some(p => /^(src|docs|scripts\/contexto|__tests__)\//.test(p) || /\.md$/.test(p))) {
  const r = roda(process.execPath, [path.join(RAIZ, 'scripts/contexto/checar-docs.js'), '--json']);
  const v = V.lerDocs(r);
  passo('docs:check', v.ok, r.s, v.erros);
}

console.log(`${tudo ? 'tudo' : `${arqs.length} arquivo(s) mudado(s)`}\n${linhas.join('\n')}`);
process.exitCode = falhou ? 1 : 0;
