// Confere (ou grava) src/dados/banco.tipos.ts a partir do banco LOCAL (supabase db start), e não mais de produção.
// Uso: node scripts/banco/tipos.js            → falha se o arquivo não bate com o banco local
//      node scripts/banco/tipos.js --gravar   → grava o arquivo gerado (depois de uma migração nova)
// A comparação ignora espaços, parênteses e comentários: geradores de versões diferentes só mudam a formatação.
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ARQUIVO = path.join(__dirname, '..', '..', 'src', 'dados', 'banco.tipos.ts');
const CLI = process.env.SUPABASE_CLI || 'npx -y supabase@2.58.5';
const CABECALHO = `/* Tipos do banco (Supabase homya-app), gerados. Não edite à mão: depois de cada migração, gere de novo
   do banco local (npm run banco:subir; npm run banco:tipos -- --gravar). supabase/README.md */
`;

function semFormatacao(ts) {
  return ts
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/__InternalSupabase:\s*\{[^}]*\}/, '')
    .replace(/[\s();,]/g, '');
}

const gerado = execSync(`${CLI} gen types typescript --local --schema public`, {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
  maxBuffer: 32 * 1024 * 1024,
});
const atual = fs.readFileSync(ARQUIVO, 'utf8');

if (process.argv.includes('--gravar')) {
  // mantém a versão do PostgREST que o cliente usa (o gerador local não a conhece)
  const interno = atual.match(/ {2}\/\/ Allows[\s\S]*?__InternalSupabase:\s*\{[^}]*\}\n/);
  const corpo = interno ? gerado.replace('export type Database = {\n', `export type Database = {\n${interno[0]}`) : gerado;
  fs.writeFileSync(ARQUIVO, CABECALHO + corpo);
  console.log(`gravado ${path.relative(process.cwd(), ARQUIVO)}`);
} else if (semFormatacao(gerado) !== semFormatacao(atual)) {
  console.error('banco.tipos.ts NÃO bate com o banco local. Depois da migração: npm run banco:tipos -- --gravar');
  // Mostra a diferença real no CI, sem alterar o arquivo versionado nem relaxar o gate.
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'homya-tipos-'));
  try {
    const arquivoGerado = path.join(tmp, 'banco.tipos.ts');
    const interno = atual.match(/ {2}\/\/ Allows[\s\S]*?__InternalSupabase:\s*\{[^}]*\}\n/);
    fs.writeFileSync(arquivoGerado, CABECALHO + (interno ? gerado.replace('export type Database = {\n', `export type Database = {\n${interno[0]}`) : gerado));
    const diff = require('node:child_process').spawnSync('git', ['diff', '--no-index', '--', ARQUIVO, arquivoGerado], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    if (diff.stdout) console.log(diff.stdout);
    if (diff.stderr) console.error(diff.stderr);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  process.exit(1);
} else {
  console.log('banco.tipos.ts bate com o banco local');
}
