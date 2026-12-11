/* A Play esconde o app dos aparelhos que não têm um recurso que o app "exige". Quem decide o que é exigido é o manifesto:
   cada permissão traz um recurso implícito obrigatório (RECORD_AUDIO => microfone; CAMERA => câmera e foco automático).
   O microfone entrou com a fala da Mya (expo-speech-recognition, 10/12/2026) e, com ele, vários celulares ficaram incompatíveis
   no Play Console. Nenhum desses recursos é essencial no Homya: sem microfone, a pessoa digita; sem câmera, digita o produto.
   Por isso declaramos cada um como opcional (android:required="false"), o que mantém a permissão e o uso onde o aparelho tem. */
const { withAndroidManifest } = require('expo/config-plugins');

const RECURSOS = [
  'android.hardware.microphone',
  'android.hardware.camera',
  'android.hardware.camera.any',
  'android.hardware.camera.autofocus',
  'android.hardware.camera.flash',
  'android.hardware.camera.front',
];

function marcarOpcionais(manifesto) {
  const lista = (manifesto['uses-feature'] = manifesto['uses-feature'] ?? []);
  for (const nome of RECURSOS) {
    const ja = lista.find(f => f.$?.['android:name'] === nome);
    if (ja) ja.$['android:required'] = 'false';
    else lista.push({ $: { 'android:name': nome, 'android:required': 'false' } });
  }
  return manifesto;
}

module.exports = function recursosOpcionais(config) {
  return withAndroidManifest(config, c => {
    marcarOpcionais(c.modResults.manifest);
    return c;
  });
};
module.exports.marcarOpcionais = marcarOpcionais;
module.exports.RECURSOS = RECURSOS;
