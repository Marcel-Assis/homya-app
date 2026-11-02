/* Depois do expo export da web (npm run build:web, o comando do Workers Builds): manda os source maps ao Sentry, para o erro
   mostrar a linha do código de verdade em vez do arquivo compactado, e tira os .map da pasta dist (o código fonte não vai
   para o site). Sem o SENTRY_AUTH_TOKEN (variável secreta do build no Cloudflare), só tira os .map. Se o envio falhar, o
   deploy segue: a pilha chega compactada, como antes. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const DIST = path.join(__dirname, '..', 'dist');
const cli = path.join(__dirname, '..', 'node_modules', '.bin', 'sentry-cli');

if (process.env.SENTRY_AUTH_TOKEN) {
  try {
    const org = ['--org', 'homya', '--project', 'homya-app'];
    execFileSync(cli, ['sourcemaps', 'inject', DIST], { stdio: 'inherit' });
    execFileSync(cli, ['sourcemaps', 'upload', ...org, DIST], { stdio: 'inherit' });
  } catch (e) {
    console.warn('Sentry: os source maps não foram enviados:', e.message);
  }
} else {
  console.log('Sentry: sem SENTRY_AUTH_TOKEN, os source maps não vão (a pilha chega compactada).');
}

let tirados = 0;
const tirar = dir => {
  for (const nome of fs.readdirSync(dir)) {
    const p = path.join(dir, nome);
    if (fs.statSync(p).isDirectory()) tirar(p);
    else if (nome.endsWith('.map')) {
      fs.unlinkSync(p);
      tirados++;
    }
  }
};
tirar(DIST);
console.log(`Sentry: ${tirados} arquivos .map tirados da dist.`);
