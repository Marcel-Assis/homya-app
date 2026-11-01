/* a web baixa só o que o app usa (sem isto, o lucide inteiro e outras sobras iam junto: cerca de 2 MB a mais).
   Só no expo export da web (o Workers Builds): o build das lojas e o desenvolvimento seguem como antes. */
if (process.argv.includes('export') && process.argv.join(' ').includes('--platform web')) {
  process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH ??= '1';
  process.env.EXPO_UNSTABLE_TREE_SHAKING ??= '1';
}

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './src/global.css' });
