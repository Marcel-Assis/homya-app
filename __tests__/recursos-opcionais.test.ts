/* Os recursos do aparelho (microfone, câmera) ficam opcionais no manifesto do Android, para a Play não esconder o app
   de celulares que não os têm (o microfone da fala da Mya tirou aparelhos da lista em 10/12/2026). */
import app from '../app.json';

const { marcarOpcionais, RECURSOS } = require('../plugins/recursos-opcionais');

describe('recursos opcionais no Android', () => {
  test('o plugin está no app.json', () => {
    expect(app.expo.plugins).toContain('./plugins/recursos-opcionais.js');
  });

  test('microfone e câmera entram como não obrigatórios', () => {
    const m = marcarOpcionais({});
    for (const nome of ['android.hardware.microphone', 'android.hardware.camera', 'android.hardware.camera.autofocus']) {
      expect(m['uses-feature']).toContainEqual({ $: { 'android:name': nome, 'android:required': 'false' } });
    }
    expect(m['uses-feature']).toHaveLength(RECURSOS.length);
  });

  test('um recurso já declarado como obrigatório vira opcional, sem repetir', () => {
    const m = marcarOpcionais({ 'uses-feature': [{ $: { 'android:name': 'android.hardware.microphone', 'android:required': 'true' } }] });
    const mic = m['uses-feature'].filter((f: { $: Record<string, string> }) => f.$['android:name'] === 'android.hardware.microphone');
    expect(mic).toEqual([{ $: { 'android:name': 'android.hardware.microphone', 'android:required': 'false' } }]);
  });
});
