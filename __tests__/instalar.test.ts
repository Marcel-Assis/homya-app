import { casoDeInstalar, plataformaDe, START_DO_ICONE } from '@/dados/regras/instalar';
import manifest from '../public/manifest.json';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const base = { web: true, instalado: false, iconeNovo: false, dispensado: {}, agora: Date.UTC(2026, 10, 1) };

describe('instalar na tela inicial', () => {
  it('reconhece iPhone, iPad, Android e o computador', () => {
    expect(plataformaDe(IPHONE)).toBe('iphone');
    expect(plataformaDe(MAC, 5)).toBe('iphone');
    expect(plataformaDe(MAC, 0)).toBe('outro');
    expect(plataformaDe(ANDROID)).toBe('android');
  });

  it('o ícone novo abre com a marca: o manifest e a regra combinam', () => {
    expect(manifest.start_url).toBe(START_DO_ICONE);
    expect(manifest.id).toBe('/'); // o mesmo id do PWA antigo: no Android o ícone instalado vira o novo
  });

  it('ícone antigo só no iPhone aberto pela tela inicial sem a marca', () => {
    expect(casoDeInstalar({ ...base, plataforma: 'iphone', instalado: true })).toBe('icone-antigo');
    expect(casoDeInstalar({ ...base, plataforma: 'iphone', instalado: true, iconeNovo: true })).toBeNull();
    expect(casoDeInstalar({ ...base, plataforma: 'android', instalado: true })).toBeNull();
  });

  it('convida a instalar só no navegador do celular', () => {
    expect(casoDeInstalar({ ...base, plataforma: 'iphone' })).toBe('instalar');
    expect(casoDeInstalar({ ...base, plataforma: 'android' })).toBe('instalar');
    expect(casoDeInstalar({ ...base, plataforma: 'outro' })).toBeNull();
    expect(casoDeInstalar({ ...base, plataforma: 'iphone', web: false })).toBeNull();
  });

  it('"Agora não" esconde por um tempo e o aviso volta', () => {
    const dia = 864e5;
    expect(casoDeInstalar({ ...base, plataforma: 'android', dispensado: { instalar: base.agora - 10 * dia } })).toBeNull();
    expect(casoDeInstalar({ ...base, plataforma: 'android', dispensado: { instalar: base.agora - 31 * dia } })).toBe('instalar');
    expect(casoDeInstalar({ ...base, plataforma: 'iphone', instalado: true, dispensado: { 'icone-antigo': base.agora - 3 * dia } })).toBeNull();
    expect(casoDeInstalar({ ...base, plataforma: 'iphone', instalado: true, dispensado: { 'icone-antigo': base.agora - 8 * dia } })).toBe('icone-antigo');
  });
});
