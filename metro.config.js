/* a web baixa só o que o app usa (sem isto, o lucide inteiro e outras sobras iam junto: cerca de 2 MB a mais).
   Vale só na compilação para publicar (expo export); no desenvolvimento nada muda. */
process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH ??= '1';
process.env.EXPO_UNSTABLE_TREE_SHAKING ??= '1';

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './src/global.css' });
