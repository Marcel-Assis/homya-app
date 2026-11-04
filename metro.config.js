/* a web baixa só o que o app usa (sem isto, o lucide inteiro e outras sobras iam junto: cerca de 2 MB a mais).
   Só no expo export da web (o Workers Builds): o build das lojas e o desenvolvimento seguem como antes. */
if (process.argv.includes('export') && process.argv.join(' ').includes('--platform web')) {
  process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH ??= '1';
  process.env.EXPO_UNSTABLE_TREE_SHAKING ??= '1';
}

/* o Metro lê os arquivos todos de uma vez (o lucide tem ~1.600 ícones, um arquivo cada) e, com o limite de arquivos abertos
   do build do Cloudflare (04/11), quebrava com "EMFILE: too many open files". Aqui a leitura passa por uma fila de até 256
   arquivos abertos ao mesmo tempo; o resultado é o mesmo, só não abre tudo junto. */
{
  const fsp = require('node:fs').promises;
  const LIMITE = 256;
  let abertos = 0;
  const fila = [];
  const vez = () => (abertos < LIMITE ? (abertos++, Promise.resolve()) : new Promise(ok => fila.push(ok)));
  const solta = () => {
    const prox = fila.shift();
    if (prox) prox();
    else abertos--;
  };
  const readFile = fsp.readFile.bind(fsp);
  fsp.readFile = (...a) => vez().then(() => readFile(...a).finally(solta));
}

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './src/global.css' });
