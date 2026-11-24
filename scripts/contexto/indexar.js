#!/usr/bin/env node
/* npm run index: refaz docs/index/*.json a partir do código e dos catálogos. --conferir só compara (CI). */
const fs = require('fs');
const path = require('path');
const B = require('./lib/base');
const { montar, conteudos, escrever, NOMES } = require('./lib/indice');

const conferir = process.argv.includes('--conferir');
const t0 = Date.now();
const ix = montar();
const c = conteudos(ix);
let diferentes = [];
for (const n of NOMES) {
  const linhas = Object.entries(c[n]).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  const txt = `{\n${linhas.join(',\n')}\n}\n`;
  const p = path.join(B.PASTA_INDICE, n);
  const antes = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  if (antes !== txt) diferentes.push(n);
  if (!conferir) escrever(n, c[n]);
}
const arqs = Object.keys(ix.codeMap).length;
const simb = Object.values(ix.codeMap).reduce((s, a) => s + a.simbolos.length, 0);
if (conferir) {
  if (diferentes.length) {
    console.log(`Índice desatualizado: ${diferentes.join(', ')}. Rode: npm run index`);
    process.exit(1);
  }
  console.log(`Índice em dia (${arqs} arquivos, ${simb} símbolos).`);
} else console.log(`Índice gerado em ${Date.now() - t0} ms: ${arqs} arquivos, ${simb} símbolos, ${Object.keys(ix.rotas).length} rotas, ${Object.keys(ix.dbMap.tabelas).length} tabelas, ${Object.keys(ix.dbMap.funcoes).length} funções do banco${diferentes.length ? ` (mudaram: ${diferentes.join(', ')})` : ' (sem mudança)'}.`);
